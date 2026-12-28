// A Studio video's storyboard: one record of who and what is on screen (the
// bible), then the clips in order, each with its shots, the frame it opens
// on and the frame it ends on. Pure and browser-safe.
//
// The model writes the storyboard; code decides whether it is usable
// (`storyboardIssues`), fits it to the clips the model will really make
// (`fitStoryboard`), and turns each clip into the exact render prompt
// (`clipPrompt`). Every clip carries the whole bible, so the person, product
// and place stay the same from the first clip to the last.

import { z } from "zod";
import { videoKind, type PeopleRule, type VideoKindId } from "./kinds";
import type { ClipPlan } from "./lengths";
import {
  clipWords,
  normalText,
  unknownNumbersIn,
  VOICE_WORDS_PER_SECOND,
  voiceWordBudget,
  wholeWord,
  wordUnits,
} from "./text";

/** The people line every prompt carries, from the decided rule. */
export function peopleDirection(people: PeopleRule): string {
  switch (people) {
    case "none":
      return "No people at all: no faces, bodies or hands. The product and its world are the only subjects.";
    case "hands":
      return "No faces: hands at most, so leave `bible.cast` empty.";
    case "cast":
      return "Put every person in `bible.cast` with an id and a complete look (face, hair, age, build, clothes); a shot lists the ids of the people in it. One to two people at most. Always fictional.";
    case "source":
      return "People are only those already in the picture; describe them in `bible.cast` so they stay the same. Add nobody.";
    default:
      return "People are optional; if any appear, describe each in `bible.cast` and keep them faceless or identical.";
  }
}

const text = (max: number) =>
  z
    .string()
    .default("")
    .transform((value) => clipWords(value.replace(/\s+/g, " ").trim(), max));

const ShotSchema = z.object({
  start: z.coerce.number().default(0),
  end: z.coerce.number().default(0),
  camera: text(160),
  action: text(400),
  cast: z.array(z.string().max(24)).max(4).default([]),
});

const ClipSchema = z.object({
  opensOn: text(300),
  shots: z.array(ShotSchema).min(1).max(6),
  endsOn: text(300),
  sound: text(200),
  onScreen: text(60),
  /**
   * Words a voiceover speaks in this clip, only when a voice was asked for.
   * Long enough for any clip: the word check asks for a shorter line, a cut never decides.
   */
  voiceover: text(600),
});

/** What the storyboard call returns (validated, then fitted and checked by code). */
export const StoryboardSchema = z.object({
  logline: text(240),
  bible: z.object({
    cast: z
      .array(z.object({ id: z.string().max(24), look: text(300) }))
      .max(3)
      .default([]),
    product: text(300),
    setting: text(300),
    lighting: text(200),
    palette: text(160),
    camera: text(200),
  }),
  clips: z.array(ClipSchema).min(1).max(4),
  /** Offer: the exact words for the code-drawn end card. */
  endCard: z.object({ headline: text(60), detail: text(80) }).optional(),
});

export type VideoStoryboard = z.infer<typeof StoryboardSchema>;
export type StoryboardShot = VideoStoryboard["clips"][number]["shots"][number];

/** What a video job keeps about its plan (job output `videoPlan`). */
export type VideoPlanOutput = {
  kind: VideoKindId;
  model: string;
  clipSeconds: number[];
  storyboard: VideoStoryboard;
  /** Who may be on screen, as decided before the storyboard was written. */
  people?: PeopleRule;
  /** A voiceover was planned (its words are on the clips). */
  voice?: boolean;
  /** The opening it was planned on (hooks.ts), so the next video opens differently. */
  hook?: string;
  /** The checks after rendering, once they ran. */
  check?: { passed: boolean; redone: number; notes: string[] };
};

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Fit the model's shots into the clips that will be made: every shot sits
 * inside its own clip, in order, edge to edge, with the clip's last shot
 * running to its end. A storyboard with the wrong number of clips is not
 * fitted (that is an issue for the model to repair).
 */
export function fitStoryboard(sb: VideoStoryboard, plan: ClipPlan): VideoStoryboard {
  if (sb.clips.length !== plan.length) return sb;
  return {
    ...sb,
    clips: sb.clips.map((clip, i) => {
      const seconds = plan[i].seconds;
      const shots = [...clip.shots].sort((a, b) => a.start - b.start);
      // Times may be written for the whole video or for this clip; either
      // way they are scaled to this clip. Missing times share it evenly.
      const base = Math.max(0, Math.min(...shots.map((shot) => shot.start)));
      const declared = Math.max(...shots.map((shot) => shot.end), 0) - base;
      const scale = declared > 0 ? seconds / declared : 0;
      let at = 0;
      const fitted = shots.map((shot, s) => {
        const wanted = scale
          ? round((shot.end - base) * scale)
          : round(((s + 1) * seconds) / shots.length);
        const end =
          s === shots.length - 1 ? seconds : Math.min(seconds, Math.max(at + 0.8, wanted));
        const out = { ...shot, start: round(at), end: round(end) };
        at = end;
        return out;
      });
      return { ...clip, shots: fitted.filter((shot) => shot.end > shot.start) };
    }),
  };
}

export type StoryboardCheckContext = {
  kind: VideoKindId;
  plan: ClipPlan;
  /** Everything the brand has said (brief, Brand DNA, product facts): numbers must come from here. */
  knownFacts: string;
  /** Competitor names that must never appear. */
  competitors?: readonly string[];
  /** The video starts from a finished post picture. */
  fromPicture?: boolean;
  /** Who may be on screen (`peoplePolicy`); absent: the kind's own rule. */
  people?: PeopleRule;
};

/** Spoken or read words in any script (CJK and Thai counted by characters, text.ts). */
const words = (value: string) => wordUnits(value);
/** Comparable text in any script: letters of every alphabet, digits as 0-9 (text.ts). */
const normal = normalText;

/** Numbers in a line that the brand never gave (٠-٩ and ۰-۹ read as 0-9). */
function unknownNumbers(line: string, known: string): string[] {
  return unknownNumbersIn(line, known);
}

/**
 * Claims a video must never make unless the brand said so: the kind a viewer
 * would take as fact and a regulator would ask about. English first, then
 * the same claims in Spanish, French, Portuguese, Arabic and Urdu. Whole
 * words in any script (a letter of any alphabet ends a word, not only a-z).
 */
const CLAIMS = new RegExp(
  [
    "#\\s?1(?![\\p{N}])",
    wholeWord(
      [
        "number one|no\\.? ?1|award[- ]winning|clinically|proven|guarantee\\p{L}*|certified|organic|vegan|cruelty[- ]free|sugar[- ]free|gluten[- ]free|dermatologist\\p{L}*|patented|free shipping|best[- ]selling|bestsell\\p{L}*",
        // Spanish and Portuguese.
        "n[uú]mero uno|garantizad[oa]s?|garantid[oa]s?|certificad[oa]s?|org[aá]nic[oa]s?|org[aâ]nic[oa]s?|cl[ií]nicamente|comprobad[oa]|comprovad[oa]|patentad[oa]|env[ií]o gratis|frete gr[aá]tis|m[aá]s vendid[oa]|mais vendid[oa]|sin az[uú]car|sem a[cç][uú]car|sin gluten|sem gl[uú]ten",
        // French.
        "num[ée]ro un|garanti[es]*|certifi[ée]e?s?|biologique|cliniquement|prouv[ée]e?s?|brevet[ée]e?|livraison gratuite|sans sucre|sans gluten|meilleure? vente",
      ].join("|"),
    ).source,
    // Arabic and Urdu: prefixes join the word, so matched inside the text.
    "رقم (?:1|١)(?![\\p{N}])|الأول عالميا|مضمون|مضمونة|معتمد|معتمدة|عضوي|عضوية|مثبت علميا|مجرب سريريا|حائز على جائزة|توصيل مجاني|شحن مجاني|خالي من السكر|خالي من الغلوتين|الأكثر مبيعا|نمبر ون|گارنٹی|تصدیق شدہ|نامیاتی|مفت ڈیلیوری|سب سے زیادہ بکنے",
  ].join("|"),
  "giu",
);

/** Claims in a line that the brand never made. */
export function unknownClaims(line: string, known: string): string[] {
  const facts = normal(known);
  return [...new Set((line.match(CLAIMS) ?? []).map((m) => m.toLowerCase().trim()))].filter(
    (claim) => !facts.includes(normal(claim)),
  );
}

/** Words written into the footage itself (a sign that says, a quoted line on a screen). */
const READABLE =
  /("[^"]{3,}\s[^"]{2,}"|\b(sign|screen|banner|poster|chalkboard|board|caption|text|headline|title|neon)\b[^.]{0,30}\b(reads?|says|saying|spells?|with the words)\b)/i;

/**
 * Why a storyboard can't be made yet, in words the model can fix. Empty when
 * it is ready. Code decides; the model only writes.
 */
export function storyboardIssues(sb: VideoStoryboard, ctx: StoryboardCheckContext): string[] {
  const kind = videoKind(ctx.kind);
  const issues: string[] = [];
  if (sb.clips.length !== ctx.plan.length)
    issues.push(
      `Write exactly ${ctx.plan.length} clip(s) of ${ctx.plan.map((c) => c.seconds).join(" + ")} seconds; you wrote ${sb.clips.length}.`,
    );
  if (!sb.logline) issues.push("Give the video a one-line story (logline).");
  if (!sb.bible.setting) issues.push("Describe the one setting every clip happens in.");
  if (!sb.bible.lighting) issues.push("Describe the light that stays the same in every clip.");
  const castIds = new Set(sb.bible.cast.map((member) => member.id));
  const people = ctx.people ?? kind.people;
  if (people === "cast" && !ctx.fromPicture && castIds.size === 0)
    issues.push(
      "A short story needs its cast in the bible: who they are and exactly how they look.",
    );
  if (people === "none" && castIds.size > 0)
    issues.push("This video shows no people at all: remove the cast, hands and faces.");
  else if (people === "hands" && castIds.size > 0)
    issues.push(
      `A ${kind.label.toLowerCase()} shows no faces: remove the cast and use hands only.`,
    );
  if (people === "none" && sb.clips.some((clip) => clip.shots.some((shot) => shot.cast.length)))
    issues.push("Nobody asked for people: keep every shot on the product, with no hands or faces.");
  for (const member of sb.bible.cast)
    if (words(member.look) < 6)
      issues.push(
        `Describe ${member.id}'s look fully (face, hair, age, clothes) so it can be kept.`,
      );

  const hookFirst = kind.id !== "living-picture" && kind.id !== "mood-broll";
  const firstShot = sb.clips[0]?.shots[0];
  // The hook starts on frame one (fitStoryboard starts every clip at 0); a
  // long first shot is a slow open, not a hook.
  if (hookFirst && firstShot && firstShot.end - firstShot.start > 4)
    issues.push(
      "The first shot is the hook: keep it to 4 seconds or less, with the action from frame one.",
    );
  const opening = firstShot ? normal(firstShot.action).slice(0, 48) : "";

  sb.clips.forEach((clip, i) => {
    const n = i + 1;
    if (words(clip.endsOn) < 3) issues.push(`Clip ${n} needs the exact frame it ends on.`);
    if (i > 0 && words(clip.opensOn) < 3)
      issues.push(`Clip ${n} must open on the frame clip ${i} ended on.`);
    if (i > 0 && opening && normal(clip.shots[0]?.action ?? "").startsWith(opening))
      issues.push(`Clip ${n} repeats the opening; continue the story instead.`);
    for (const shot of clip.shots) {
      if (!shot.action) issues.push(`Every shot in clip ${n} needs an action.`);
      for (const id of shot.cast)
        if (!castIds.has(id)) issues.push(`Clip ${n} uses "${id}", who is not in the cast.`);
    }
    if (clip.voiceover) {
      // About 2.5 spoken words a second, with room to breathe.
      const most = Math.floor((ctx.plan[i]?.seconds ?? 8) * VOICE_WORDS_PER_SECOND);
      if (words(clip.voiceover) > most)
        issues.push(`Clip ${n}'s voiceover must be ${most} words or fewer to be said in time.`);
      for (const number of unknownNumbers(clip.voiceover, ctx.knownFacts))
        issues.push(`Clip ${n}'s voiceover says "${number}", which the brand never said.`);
    }
    for (const line of [clip.opensOn, clip.endsOn, ...clip.shots.map((shot) => shot.action)])
      if (READABLE.test(line)) {
        issues.push(
          `Clip ${n} writes words into the footage; video models misspell them. Keep readable words out of the shots (only the product's own label) and put the line in \`onScreen\`.`,
        );
        break;
      }
    if (kind.words === "hook" && i > 0 && clip.onScreen)
      issues.push("The hook line is held over the whole video: put it on clip 1 only.");
    if (kind.words === "hook" && i === 0) {
      if (words(clip.onScreen) < 3)
        issues.push("Clip 1 needs the hook line in `onScreen`: 3 to 12 words people stop to read.");
      else if (words(clip.onScreen) > 12) issues.push("The hook line must be 12 words or fewer.");
    }
    if (clip.onScreen) {
      if (kind.id === "offer-teaser")
        issues.push("An offer video keeps words off the footage; put them on the end card.");
      else if (kind.words !== "hook" && words(clip.onScreen) > 6)
        issues.push(`Clip ${n}'s on-screen words must be 6 words or fewer.`);
      for (const number of unknownNumbers(clip.onScreen, ctx.knownFacts))
        issues.push(`Clip ${n} shows "${number}", which the brand never said.`);
    }
    for (const claim of unknownClaims(`${clip.onScreen} ${clip.voiceover}`, ctx.knownFacts))
      issues.push(`Clip ${n} claims "${claim}", which the brand never said. Remove it.`);
  });

  // One voice reads every line in one take: all of them must fit the video, or
  // the last line (usually the call to action) could not be said.
  const spoken = sb.clips.reduce((sum, clip) => sum + words(clip.voiceover), 0);
  const room = voiceWordBudget(ctx.plan.reduce((sum, clip) => sum + clip.seconds, 0));
  if (spoken > room)
    issues.push(
      `The voiceover must be ${room} words or fewer in all; it is ${spoken}. Shorten it and keep its last line.`,
    );

  if (kind.ending === "end-card") {
    if (!sb.endCard?.headline) issues.push("An offer video needs the end card's exact headline.");
    for (const line of [sb.endCard?.headline ?? "", sb.endCard?.detail ?? ""])
      for (const number of unknownNumbers(line, ctx.knownFacts))
        issues.push(`The end card shows "${number}", which the brand never said.`);
    for (const claim of unknownClaims(
      `${sb.endCard?.headline ?? ""} ${sb.endCard?.detail ?? ""}`,
      ctx.knownFacts,
    ))
      issues.push(`The end card claims "${claim}", which the brand never said.`);
  }

  const all = normal(JSON.stringify(sb));
  for (const name of ctx.competitors ?? []) {
    const n = normal(name);
    if (
      n.length >= 3 &&
      wholeWord(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s"), "u").test(all)
    )
      issues.push(`Never name ${name}.`);
  }
  return [...new Set(issues)];
}

/** The storyboard as plain shot lines: the job's `concept`, captions and review read this. */
export function storyboardSummary(sb: VideoStoryboard, plan: ClipPlan): string {
  const lines = [sb.logline];
  sb.clips.forEach((clip, i) => {
    const offset = plan[i]?.start ?? 0;
    for (const shot of clip.shots)
      lines.push(
        `[${round(offset + shot.start)}–${round(offset + shot.end)}s] ${[shot.camera, shot.action].filter(Boolean).join(": ")}`,
      );
  });
  if (sb.endCard?.headline)
    lines.push(`End card: ${[sb.endCard.headline, sb.endCard.detail].filter(Boolean).join(" · ")}`);
  return lines.filter(Boolean).join("\n");
}

/** Never let a clip carry the marks of AI video. */
export const AI_VIDEO_TELLS =
  "Avoid the marks of AI video: faces, hands or products that change shape, extra or merging fingers, drifting or melting logos, garbled letters, objects that appear from nowhere, impossible camera moves, jump cuts inside a clip, simulated app screens, watermarks and stock-footage looks.";

export type ClipPromptOptions = {
  kind: VideoKindId;
  plan: ClipPlan;
  brandName: string;
  ratio: string;
  /** The clip starts from the last frame of the clip before (the first image). */
  chained: boolean;
  /** Clip 1 opens on the brand's finished post picture (the first image). */
  fromPicture?: boolean;
  /** The person asked for the logo; otherwise no corner badge is kept or added. */
  keepLogo?: boolean;
  /** A product photo is among the images. */
  productPhoto?: boolean;
  /** Clip 1 opens on the catalogue product's own photo (not a post). */
  opensOnProduct?: boolean;
  audio: boolean;
  /** Who may be on screen (`peoplePolicy`); absent: the kind's own rule. */
  people?: PeopleRule;
  /** A spoken voiceover line is wanted (the brief, script or reference has a voice). */
  voice?: boolean;
  /** The sound the brand's video look asks for (music feel, ambience). */
  soundLook?: string;
  /** Words are drawn on the finished video by code, so the model draws none. */
  wordsByCode?: boolean;
  /** Brand look, taste, platform and other blocks every clip carries. */
  extra?: readonly string[];
  /** The checker's reason, when this clip is being made again. */
  redoNote?: string;
};

/**
 * On-screen words a kind never shows are dropped by code instead of sending the
 * whole plan back: an offer's words are on its end card, a hook line is clip 1's.
 */
export function tidyOnScreen(sb: VideoStoryboard, kindId: VideoKindId): VideoStoryboard {
  const kind = videoKind(kindId);
  const drops = (index: number) =>
    kind.id === "offer-teaser" || (kind.words === "hook" && index > 0);
  return {
    ...sb,
    clips: sb.clips.map((clip, i) =>
      drops(i) && clip.onScreen ? { ...clip, onScreen: "" } : clip,
    ),
  };
}

/**
 * The clip's sound: the scene's own sound and the look's music feel, and a
 * spoken line only when a voice was asked for (its words come from the plan).
 */
function soundLine(
  clip: VideoStoryboard["clips"][number],
  index: number,
  opts: ClipPromptOptions,
): string {
  const { sound } = clip;
  const look = opts.soundLook ? ` The brand's sound: ${opts.soundLook}.` : "";
  const voice =
    opts.voice && clip.voiceover
      ? ` A calm off-screen voiceover says, exactly: "${clip.voiceover}". Nobody on screen speaks.`
      : " No narration.";
  const joined = index > 0 ? " Keep the sound continuous with the clip before." : "";
  return `SOUND: ${sound || "natural sound of the scene"}.${look}${voice} No music with lyrics.${joined}`;
}

/** The render prompt for one clip: the whole bible, then only this clip. */
export function clipPrompt(sb: VideoStoryboard, index: number, opts: ClipPromptOptions): string {
  const kind = videoKind(opts.kind);
  const clip = sb.clips[index];
  const seconds = opts.plan[index]?.seconds ?? 8;
  const total = opts.plan.reduce((sum, c) => sum + c.seconds, 0);
  const last = index === sb.clips.length - 1;
  const many = sb.clips.length > 1;
  const bible = [
    ...sb.bible.cast.map((member) => `- ${member.id}: ${member.look}`),
    sb.bible.product
      ? `- Product: ${sb.bible.product}${opts.productPhoto ? " (exactly as in the product photo)" : ""}`
      : "",
    sb.bible.setting ? `- Setting: ${sb.bible.setting}` : "",
    sb.bible.lighting ? `- Light: ${sb.bible.lighting}` : "",
    sb.bible.palette ? `- Colours: ${sb.bible.palette}` : "",
    sb.bible.camera ? `- Camera: ${sb.bible.camera}` : "",
  ].filter(Boolean);
  return [
    many
      ? `Clip ${index + 1} of ${sb.clips.length} from one ${total}-second ${kind.label.toLowerCase()} video for ${opts.brandName}. Make exactly ${seconds} seconds. Aspect ratio ${opts.ratio}.`
      : `A ${seconds}-second ${kind.label.toLowerCase()} video for ${opts.brandName}. Aspect ratio ${opts.ratio}.`,
    index > 0 && opts.chained
      ? "FIRST FRAME: the first image is the last frame of the clip before this one. Start on exactly that frame and carry straight on: the same people, product, place, light and camera position. Do not restart, re-introduce or repeat anything."
      : "",
    index === 0 && opts.fromPicture && opts.opensOnProduct
      ? "SOURCE PICTURE: the first image is the product's own photo, already at this video's shape. Open on exactly this picture as the first frame: the same product, shape, colours and printed label, untouched. Bring it to life from there; never redraw, re-letter or restyle the product. It fills the whole frame: no bars, borders or a picture inside a picture."
      : index === 0 && opts.fromPicture
        ? opts.keepLogo
          ? "SOURCE PICTURE: the first image is the brand's approved post, already at this video's shape. Open on exactly this picture as the first frame: the same composition, product, colours, people and any words or logo in it. Bring it to life; do not redesign it. Words and logos stay perfectly still."
          : "SOURCE PICTURE: the first image is the brand's approved post, already at this video's shape. Open on exactly this picture as the first frame: the same composition, product, colours, people and any words in it. Bring it to life; do not redesign it. Words and the product's label stay perfectly still. It fills the whole frame: never add bars, borders, a corner logo badge or a watermark."
        : "",
    `THE STORY: ${sb.logline}`,
    bible.length
      ? `KEEP IDENTICAL IN EVERY SHOT (the same in every clip of this video):\n${bible.join("\n")}`
      : "",
    index > 0 && sb.clips[index - 1]?.endsOn
      ? `The clip before ended on: ${sb.clips[index - 1].endsOn}`
      : "",
    [
      `THIS CLIP${many ? ` (${index + 1} of ${sb.clips.length})` : ""}:`,
      clip.opensOn ? `Opens on: ${clip.opensOn}` : "",
      ...clip.shots.map(
        (shot) =>
          `[${shot.start}–${shot.end}s] ${[shot.camera, shot.action].filter(Boolean).join(": ")}`,
      ),
      `Ends on: ${clip.endsOn}. The last half second is still, so ${last ? "the video ends cleanly" : "the next clip can continue from it"}.`,
    ]
      .filter(Boolean)
      .join("\n"),
    last && kind.ending === "hero-frame"
      ? "This is the end of the video: finish the action and settle on the final frame. Nothing is left mid-motion."
      : "",
    last && kind.ending === "end-card"
      ? "This is the end of the footage: settle on a calm frame with empty space. A card with the offer follows it."
      : "",
    !last ? "This clip is not the end: do not wrap up, fade out or show a final pose." : "",
    opts.audio ? soundLine(clip, index, opts) : "No sound needed.",
    clip.onScreen && !opts.wordsByCode
      ? `On-screen words, spelled exactly: "${clip.onScreen}". Large, high-contrast and away from the top and bottom edges. If they can't be spelled perfectly, show none.`
      : "No words, captions or logos drawn on screen.",
    `How this kind of video works:\n${kind.rules.map((rule) => `- ${rule}`).join("\n")}`,
    opts.people && opts.people !== kind.people
      ? `PEOPLE (this overrides any rule above): ${peopleDirection(opts.people).replace(/, so leave `bible.cast` empty/, "")}`
      : "",
    index === 0 && kind.id !== "living-picture"
      ? "The first second is the hook: open on motion already happening. No logo intro, no title card, no fade from black."
      : "",
    "Real physics, believable materials, motivated camera moves only.",
    AI_VIDEO_TELLS,
    opts.redoNote ? `FIX FROM THE LAST TRY: ${opts.redoNote}` : "",
    ...(opts.extra ?? []),
  ]
    .filter(Boolean)
    .join("\n\n");
}
