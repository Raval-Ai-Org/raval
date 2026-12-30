// What a piece looks like while it is being made: its shape, how many pictures
// it has, and which of them are ready. Pure; read by the generation screen,
// the corner tiles, the Studio panel and chat.
import type { AspectRatio } from "@/lib/studio/aspect";
import { RATIOS } from "@/lib/studio/aspect";
import { STUDIO_FORMATS, type StudioType } from "@/lib/studio/formats";
import type { MediaOutput, StudioJob } from "@/lib/studio/jobs";

type Controls = {
  ratio?: AspectRatio;
  includeImage?: boolean;
  slideCount?: number;
  frameCount?: number;
  storyMode?: string;
};

export type MakingPicture = { key: string; url: string | null; kind: "image" | "video" };

/** Formats that are read, not looked at: made on a page, not in a frame. */
export function isTextPiece(type: StudioType, controls?: Controls): boolean {
  if (type === "article" || type === "script") return true;
  return type === "social" && !controls?.includeImage;
}

export function makingRatio(
  type: StudioType,
  controls?: Controls,
  media?: MediaOutput[],
): AspectRatio {
  if (isTextPiece(type, controls)) return "4:5";
  const made = media?.find((m) => m.ratio && RATIOS[m.ratio])?.ratio;
  return made ?? controls?.ratio ?? STUDIO_FORMATS[type]?.ratios[0] ?? "1:1";
}

/** Slides or frames in a set; 1 for everything else. */
export function makingCount(type: StudioType, controls?: Controls): number {
  if (type === "carousel") return Math.max(1, Math.min(20, controls?.slideCount ?? 6));
  if (type === "story" && controls?.storyMode !== "video")
    return Math.max(1, Math.min(10, controls?.frameCount ?? 1));
  return 1;
}

const position = (slot: string) => {
  const n = /^(?:slide|frame):(\d+)$/.exec(slot)?.[1];
  return n === undefined ? null : Number(n);
};

/** One entry per picture of the piece, in order, ready ones with their link. */
export function makingPictures(
  type: StudioType,
  controls?: Controls,
  media: MediaOutput[] = [],
): MakingPicture[] {
  const count = makingCount(type, controls);
  const ready = media.filter((m) => m.status === "ready" && m.url);
  if (count === 1) {
    const one = ready.find((m) => m.slot === "main") ?? ready[0];
    return [{ key: "main", url: one?.url ?? null, kind: one?.kind ?? "image" }];
  }
  return Array.from({ length: count }, (_, i) => {
    const hit = ready.find((m) => position(m.slot) === i);
    return { key: `p${i}`, url: hit?.url ?? null, kind: hit?.kind ?? "image" };
  });
}

/** The picture a small tile shows for a job: its first finished one. */
export function jobPicture(job: StudioJob): MakingPicture {
  const controls = job.input?.controls;
  const all = makingPictures(job.type, controls, job.output?.media);
  return all.find((p) => p.url) ?? all[0];
}
