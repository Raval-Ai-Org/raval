// Checks a finished Studio AI video before anyone sees it. The file is
// measured by FFmpeg and its sampled frames are scored by a vision model
// (route `studio.video.qa`); src/lib/studio/video/checks.ts alone decides
// what fails. The model only scores what it sees.
import "server-only";
import sharp from "sharp";
import { runStructuredPrompt } from "@/lib/ai";
import {
  CONTACT_SHEET_FRAMES,
  contactSheetTimes,
  qaFrameTimes,
  technicalIssues,
  visualFailures,
  VideoJudgeSchema,
  type ClipFailure,
  type VideoProbe,
} from "@/lib/studio/video/checks";
import { videoKind, type VideoKindId } from "@/lib/studio/video/kinds";
import type { ClipPlan } from "@/lib/studio/video/lengths";
import type { VideoStoryboard } from "@/lib/studio/video/storyboard";
import { DISSOLVE_SECONDS } from "@/server/ugc/providers/assemble.server";
import { probeVideo, sampleFrames } from "./finish.server";

export type VideoCheckResult = {
  failures: ClipFailure[];
  /** File-level defects that must be repaired; never delivered as a warning. */
  technicalFailures: ClipFailure[];
  /** The frames the checker saw, kept for staff. */
  frames: { time: number; bytes: Buffer }[];
  probe: VideoProbe;
  /** The visual check could not run; only the file itself was checked. */
  visualUnavailable?: boolean;
};

const JUDGE_SYSTEM = [
  "You check short AI-made marketing videos before they are published. You are strict: a viewer notices any change in a face, a product or a place between shots, and any warped, melting or garbled detail.",
  "You see frames in order, each labelled with its clip and position, plus the storyboard the video was made from. When a reference picture comes first, it is the brand's post (or product photo) the video must stay true to.",
  "Score every clip from 0 to 10:",
  "- sameSubject: the people, product and place look the same as in the clip before and as the storyboard's bible describes (10 = identical; below 6 = a viewer would notice a different face, outfit, product shape, label or room).",
  "- clean: no warped hands or faces, extra fingers, melting objects, garbled or misspelled letters, drifting logos, or objects appearing from nowhere (10 = flawless).",
  "- followsPlan: the clip shows what its part of the storyboard describes.",
  "Also score `ending` (the last frame is a calm, finished moment, not mid-action or mid-blur) and, only when a reference picture is given, `sourceFaithful` (the first frame and the product, colours and words match the reference).",
  "Only when a PRODUCT PHOTO is given, also score `productMatch`: the product in every frame is this exact product (10 = same shape, proportions, colours, cap, label layout and logo; below 6 = a shopper would see a different or redesigned product). Judge the product only, not the scene.",
  "In `problem`, name what is wrong in at most 20 plain words, or leave it empty. Never praise; only report.",
  'Return JSON: {"clips": [{"clip": number, "sameSubject": number, "clean": number, "followsPlan": number, "problem": string}], "ending": number, "sourceFaithful"?: number, "productMatch"?: number, "summary": string}',
].join("\n");

const jpeg = (bytes: Buffer) => ({
  mediaType: "image/jpeg" as const,
  data: bytes.toString("base64"),
});

export async function checkStudioVideo(args: {
  dataUrl: string;
  kind: VideoKindId;
  plan: ClipPlan;
  storyboard: VideoStoryboard;
  audio: boolean;
  /** The post's picture or the product photo the video must stay true to. */
  reference?: Buffer | null;
  /** The catalogue product's own photo, so the product is judged against it (ADR-0047). */
  product?: Buffer | null;
  /** Judge one contact sheet per clip instead of three single frames (ADR-0047). */
  contactSheets?: boolean;
}): Promise<VideoCheckResult> {
  const kind = videoKind(args.kind);
  const dissolve = kind.join === "cut" ? DISSOLVE_SECONDS : 0;
  const probe = await probeVideo(args.dataUrl);
  const technicalFailures = technicalIssues(probe, args.plan, {
    audio: args.audio,
    dissolveSeconds: dissolve,
  });
  const failures = [...technicalFailures];
  // Frame times on the joined timeline (dissolves pull later clips earlier).
  const times = qaFrameTimes(args.plan).map((frame) => ({
    ...frame,
    time: Math.min(Math.max(0, probe.duration - 0.1), frame.time - dissolve * frame.clip),
  }));
  const bytes = await sampleFrames(
    args.dataUrl,
    times.map((frame) => frame.time),
  );
  const frames = times.map((frame, i) => ({ time: frame.time, bytes: bytes[i] }));
  // One contact sheet per clip (ADR-0047): eight frames through the clip in
  // one picture, in the same single call. A sheet that can't be made falls
  // back to the single frames.
  const sheets = args.contactSheets
    ? await contactSheets(args.dataUrl, args.plan, probe.duration, dissolve).catch(() => null)
    : null;
  const storyboard = args.storyboard.clips
    .map((clip, i) =>
      [
        `Clip ${i + 1}: opens on ${clip.opensOn || "(start)"}; ${clip.shots.map((shot) => shot.action).join("; ")}; ends on ${clip.endsOn}.`,
      ].join(" "),
    )
    .join("\n");
  const bible = [
    ...args.storyboard.bible.cast.map((member) => `${member.id}: ${member.look}`),
    args.storyboard.bible.product && `Product: ${args.storyboard.bible.product}`,
    args.storyboard.bible.setting && `Setting: ${args.storyboard.bible.setting}`,
    args.storyboard.bible.lighting && `Light: ${args.storyboard.bible.lighting}`,
  ]
    .filter(Boolean)
    .join("\n");
  const lead = (args.reference ? 1 : 0) + (args.product ? 1 : 0);
  try {
    const judge = await runStructuredPrompt({
      route: "studio.video.qa",
      system: JUDGE_SYSTEM,
      user: [
        `Kind of video: ${kind.label}. ${args.plan.length} clip(s).`,
        `Story: ${args.storyboard.logline}`,
        bible ? `Bible (must stay the same):\n${bible}` : "",
        `Storyboard:\n${storyboard}`,
        [
          args.reference ? "Image 1 is the reference picture." : "",
          args.product
            ? `Image ${args.reference ? 2 : 1} is the PRODUCT PHOTO: score productMatch against it.`
            : "",
          sheets
            ? `Then one contact sheet per clip: ${CONTACT_SHEET_FRAMES} frames in a 4 × 2 grid, read left to right, top row first, from the clip's start to its end. Judge drift and change across all of them.`
            : "The frames, in order:",
        ]
          .filter(Boolean)
          .join(" "),
        sheets
          ? sheets
              .map(
                (sheet, i) =>
                  `${i + 1 + lead}. clip ${sheet.clip + 1} contact sheet (${sheet.times[0].toFixed(1)}–${sheet.times[sheet.times.length - 1].toFixed(1)} s)`,
              )
              .join("\n")
          : times
              .map((frame, i) => `${i + 1 + lead}. ${frame.label} (${frame.time.toFixed(1)} s)`)
              .join("\n"),
      ]
        .filter(Boolean)
        .join("\n\n"),
      schema: VideoJudgeSchema,
      maxTokens: 1200,
      temperature: 0,
      images: [
        ...(args.reference ? [jpeg(args.reference)] : []),
        ...(args.product ? [jpeg(args.product)] : []),
        ...(sheets ? sheets.map((sheet) => jpeg(sheet.bytes)) : bytes.map(jpeg)),
      ],
    });
    failures.push(...visualFailures(judge, args.kind, args.plan));
    return { failures, technicalFailures, frames, probe };
  } catch (error) {
    // The file itself was still checked; a checker outage never loses a video.
    console.warn(
      "[studio] video check unavailable",
      error instanceof Error ? error.message : error,
    );
    return { failures, technicalFailures, frames, probe, visualUnavailable: true };
  }
}

/** Eight frames of each clip tiled into one picture (sharp), on the joined timeline. */
async function contactSheets(
  dataUrl: string,
  plan: ClipPlan,
  duration: number,
  dissolve: number,
): Promise<{ clip: number; times: number[]; bytes: Buffer }[]> {
  const sheets = contactSheetTimes(plan).map((sheet) => ({
    ...sheet,
    times: sheet.times.map((t) => Math.min(Math.max(0, duration - 0.1), t - dissolve * sheet.clip)),
  }));
  const all = await sampleFrames(
    dataUrl,
    sheets.flatMap((sheet) => sheet.times),
  );
  const cols = 4;
  const rows = Math.ceil(CONTACT_SHEET_FRAMES / cols);
  return Promise.all(
    sheets.map(async (sheet, s) => {
      const frames = all.slice(s * CONTACT_SHEET_FRAMES, (s + 1) * CONTACT_SHEET_FRAMES);
      const meta = await sharp(frames[0]).metadata();
      const w = 384;
      const h = Math.round((w * (meta.height ?? 9)) / (meta.width ?? 16));
      const tiles = await Promise.all(
        frames.map((frame) => sharp(frame).resize(w, h, { fit: "cover" }).jpeg().toBuffer()),
      );
      const bytes = await sharp({
        create: { width: w * cols, height: h * rows, channels: 3, background: "#000000" },
      })
        .composite(
          tiles.map((input, k) => ({ input, left: (k % cols) * w, top: Math.floor(k / cols) * h })),
        )
        .jpeg({ quality: 82 })
        .toBuffer();
      return { clip: sheet.clip, times: sheet.times, bytes };
    }),
  );
}
