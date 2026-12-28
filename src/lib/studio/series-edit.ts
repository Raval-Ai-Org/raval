// Changing one slide of a carousel (or one Story frame) without redrawing the
// rest, and finishing a set that stopped halfway from what was already made.
// Pure and browser-safe: the edit chat, billing and the runner share it, so
// the price shown is always for the pictures that are really drawn.
import type { StudioType } from "./formats";
import type { CreateJobInput, MediaOutput, StudioJob } from "./jobs";

/** Refine target: make only what a failed job is missing, keep the rest. */
export const FINISH_TARGET = "unfinished";

type Request = Pick<CreateJobInput, "type"> &
  Partial<Pick<CreateJobInput, "parentJobId" | "refine">>;

const PREFIX: Partial<Record<StudioType, string>> = { carousel: "slide", story: "frame" };

/** The media slot of the one slide or frame this request changes, else null. */
export function seriesEditSlot(input: Request): string | null {
  const prefix = PREFIX[input.type];
  const target = input.refine?.target;
  if (!prefix || !input.parentJobId || !target) return null;
  return new RegExp(`^${prefix}:\\d{1,2}$`).test(target) ? target : null;
}

export function slotIndex(slot: string): number {
  return Number(slot.split(":")[1]);
}

export function isFinishRequest(input: Request): boolean {
  return Boolean(input.parentJobId && input.refine?.target === FINISH_TARGET);
}

const ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
];
const PIECE = "(?:slide|frame|page|card)";

/** The one slide a message names ("slide 3", "the last slide", "the cover"), from 0. */
export function namedSlide(text: string, count: number): number | null {
  const t = text.toLowerCase();
  // "Every slide" or "slides 2 and 4" is about the set.
  if (new RegExp(`\\b(?:all|every|each|whole|entire)\\b[^.]{0,20}\\b${PIECE}s?\\b`).test(t))
    return null;
  if (new RegExp(`\\b${PIECE}s\\b`).test(t)) return null;
  const found = new Set<number>();
  for (const m of t.matchAll(
    new RegExp(`\\b${PIECE}\\s*(?:no\\.?|number|#)?\\s*(\\d{1,2})\\b`, "g"),
  ))
    found.add(Number(m[1]) - 1);
  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)\\s+${PIECE}\\b`, "g")))
    found.add(Number(m[1]) - 1);
  ORDINALS.forEach((word, i) => {
    if (new RegExp(`\\b${word}\\s+${PIECE}\\b`).test(t)) found.add(i);
  });
  if (new RegExp(`\\b(?:last|final|closing)\\s+${PIECE}\\b`).test(t)) found.add(count - 1);
  if (/\bcover\b/.test(t)) found.add(0);
  if (found.size !== 1) return null;
  const [index] = found;
  return index >= 0 && index < count ? index : null;
}

/** Slides or frames that are finished pictures of their own (not drawn by code). */
export function seriesPictures(type: StudioType, media: MediaOutput[] | undefined): MediaOutput[] {
  const prefix = PREFIX[type];
  return prefix
    ? (media ?? []).filter((m) => m.slot.startsWith(`${prefix}:`) && m.status === "ready")
    : [];
}

/** Where a message goes when it names one slide of a finished set, else null. */
export function seriesTarget(
  text: string,
  type: StudioType,
  media: MediaOutput[] | undefined,
): string | null {
  const pictures = seriesPictures(type, media);
  const index = pictures.length ? namedSlide(text, pictures.length) : null;
  return index !== null && pictures.some((m) => m.slot === `${PREFIX[type]}:${index}`)
    ? `${PREFIX[type]}:${index}`
    : null;
}

const SLIDE_WORDS =
  /["“”«»]|\b(?:words?|wording|text|headline|heading|title|label|copy|line|sentence|says?|write|rewrite|rename|spelling|typo|grammar|translate|shorter|longer|price|date|number|instead of|replace\b.+\bwith)\b/i;

/** Whether a change to one slide touches its words, so they are written first. */
export function slideWordsAsked(instruction: string): boolean {
  return SLIDE_WORDS.test(instruction);
}

/** Pictures in the order they are shown: a redrawn slide goes back to its place. */
export function inSeriesOrder(media: MediaOutput[]): MediaOutput[] {
  const at = (m: MediaOutput) => (/^(?:slide|frame):\d+$/.test(m.slot) ? slotIndex(m.slot) : -1);
  return media
    .map((m, i) => ({ m, i }))
    .sort((a, b) => (at(a.m) < 0 || at(b.m) < 0 ? a.i - b.i : at(a.m) - at(b.m)))
    .map(({ m }) => m);
}

/**
 * A failed job whose words are done and only its pictures are missing. A
 * safety refusal is never sent again as it was, and a piece made around a
 * product or a person's photos is made afresh.
 */
export function canFinish(
  job: Pick<StudioJob, "type" | "status" | "error" | "output"> & {
    input?: Partial<Pick<CreateJobInput, "controls">> | null;
  },
): boolean {
  if (job.status !== "failed" || !job.error) return false;
  if (job.error.retryable === false || job.error.category === "safety") return false;
  const controls = job.input?.controls;
  if (!controls || controls.referenceAssetIds?.length || controls.productId) return false;
  const media = job.output?.media ?? [];
  if (!media.some((m) => m.status !== "ready")) return false;
  if (job.type === "carousel")
    return !!job.output?.slides?.length && media.every((m) => m.slot.startsWith("slide:"));
  if (job.type === "story")
    return job.output?.story?.mode === "frames" && !!job.output.story.frames.length;
  return job.type === "image" && !!job.output?.concept && !job.output.memeFormat;
}

/** Whether a person is asking for the same thing again: the settings they set are unchanged. */
export function sameRequest(
  job: { input?: Partial<Pick<CreateJobInput, "intent" | "controls">> | null },
  now: { brief: string; controls: Record<string, unknown> },
): boolean {
  if (job.input?.intent?.brief?.trim() !== now.brief.trim()) return false;
  const before = (job.input.controls ?? {}) as Record<string, unknown>;
  return Object.entries(now.controls).every(
    ([key, value]) =>
      value === undefined ||
      (Array.isArray(value) && !value.length && before[key] === undefined) ||
      JSON.stringify(value) === JSON.stringify(before[key]),
  );
}
