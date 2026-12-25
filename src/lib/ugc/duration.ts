/** Shared output lengths. Provider clip limits remain in the model registry. */
export const DEFAULT_VIDEO_DURATION = 10;
export const MAX_VIDEO_DURATION = 60;
export const VIDEO_DURATION_OPTIONS = [10, 15, 20, 30, 40, 60] as const;
/** Billing capacity stays reserved while an accepted provider job is reconciled. */
export const VIDEO_BILLING_HOLD_MS = 7 * 24 * 60 * 60_000;

export function outputDurations(native: readonly number[]): number[] {
  return [...new Set([...native, ...VIDEO_DURATION_OPTIONS])].sort((a, b) => a - b);
}

export type VideoSegment = { start: number; seconds: number; renderSeconds: number };

/**
 * Balanced clips, with any unavoidable provider padding trimmed during assembly.
 * `cutAt` (beat boundaries, in seconds) moves each join onto the nearest
 * boundary that still fits the model, so a hard cut hides it and no line is
 * split between two clips.
 */
export function planVideoSegments(
  seconds: number,
  native: readonly number[],
  cutAt: readonly number[] = [],
): VideoSegment[] {
  if (!Number.isInteger(seconds) || seconds < 4 || seconds > MAX_VIDEO_DURATION || !native.length)
    throw new Error("Choose a video length between 4 and 60 seconds.");
  if (native.includes(seconds)) return [{ start: 0, seconds, renderSeconds: seconds }];
  const allowed = [...native].sort((a, b) => a - b);
  const min = allowed[0];
  const max = allowed[allowed.length - 1];
  const count = Math.ceil(seconds / max);
  const cuts = [...new Set(cutAt.map((c) => Math.round(c)))]
    .filter((c) => c > 0 && c < seconds)
    .sort((a, b) => a - b);
  const segments: VideoSegment[] = [];
  let start = 0;
  for (let i = 0; i < count; i++) {
    const left = count - i;
    let length = Math.ceil((seconds - start) / left);
    if (left > 1 && cuts.length) {
      // The nearest beat boundary that keeps this clip and the rest renderable.
      const fits = cuts.filter((c) => {
        const own = c - start;
        const rest = seconds - c;
        return own >= min && own <= max && rest >= min * (left - 1) && rest <= max * (left - 1);
      });
      const target = start + length;
      const best = fits.sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
      // Further than 3 s only when neither side then needs paid padding.
      const free =
        best !== undefined &&
        allowed.includes(best - start) &&
        (left > 2 || allowed.includes(seconds - best));
      if (best !== undefined && (free || Math.abs(best - target) <= 3)) length = best - start;
    }
    segments.push({
      start,
      seconds: length,
      renderSeconds: allowed.find((d) => d >= length) ?? max,
    });
    start += length;
  }
  return segments;
}

/** Conservative Studio quote, shared by the Generate button and its billing hold. */
export function studioVideoUnits(seconds = DEFAULT_VIDEO_DURATION): number {
  return Math.ceil(seconds / DEFAULT_VIDEO_DURATION) * 200;
}

/** A beat reaching this little (seconds) past a join belongs whole to its other clip. */
const SLIVER_SECONDS = 0.5;

/** The sentence that ends a format video. Only the clip that ends the video keeps it. */
export const PAYOFF_LINE = "The last beat lands the payoff and the video ends there.";

const tenth = (n: number) => Math.round(n * 10) / 10;

/**
 * Which word of a line a join falls on. It moves to the nearest line boundary
 * (the line's start, its end, or a sentence end) when that shifts no more than
 * a quarter of the words; a longer line has to be shared. Both clips at a join
 * ask the same question, so no word is lost or said twice.
 */
function wordAtCut(words: readonly string[], share: number): number {
  const raw = Math.round(share * words.length);
  const stops = [0, words.length];
  words.forEach((word, i) => {
    if (/[.!?…؟۔।。！？]['’”)]*$/.test(word)) stops.push(i + 1);
  });
  const nearest = stops.reduce((a, b) => (Math.abs(b - raw) < Math.abs(a - raw) ? b : a));
  return Math.abs(nearest - raw) <= words.length / 4 ? nearest : raw;
}

/** Keep only the part of a timed UGC beat sheet belonging to this clip. */
export function segmentVideoPrompt(prompt: string, segment: VideoSegment, total: number): string {
  const end = segment.start + segment.seconds;
  const hasPayoff = prompt.split("\n").includes(PAYOFF_LINE);
  const scoped = prompt
    .split("\n")
    .flatMap((line) => {
      if (
        segment.start > 0 &&
        (line.startsWith("The hook must land") || line.startsWith("The first 1.5 seconds"))
      )
        return [];
      if (end < total && line === PAYOFF_LINE) return [];
      const beat = /^\[([\d.]+)[–-]([\d.]+)s\](.*)$/.exec(line);
      if (!beat) return [line];
      const from = Number(beat[1]);
      const to = Number(beat[2]);
      if (from >= end || to <= segment.start) return [];
      // Joins sit on whole seconds and beats don't, so a beat can poke a
      // fraction of a second over one: it goes whole to the clip holding most of it.
      const before = tenth(segment.start - from);
      const after = tenth(to - end);
      if (before > 0) {
        const here = tenth(to - segment.start);
        if (here <= SLIVER_SECONDS && here <= before) return [];
      }
      if (after > 0) {
        const here = tenth(end - from);
        if (here <= SLIVER_SECONDS && here < after) return [];
      }
      const continued = before > SLIVER_SECONDS;
      const carriesOn = after > SLIVER_SECONDS;
      if (!continued && !carriesOn)
        return [
          `[${tenth(Math.max(0, from - segment.start))}–${tenth(Math.min(segment.seconds, to - segment.start))}s]${beat[3]}`,
        ];
      // A beat that really spans the join shares its words, between sentences where it can.
      // Any speaker ("The creator says", "THE HOST says", "Voiceover:").
      const content = beat[3].replace(
        /((?:[\w' ]+ says)|Voiceover): "([^"]*)"/,
        (_, who: string, dialogue: string) => {
          const words = dialogue.split(/\s+/);
          const span = Math.max(0.1, to - from);
          const a = continued ? wordAtCut(words, (segment.start - from) / span) : 0;
          const b = carriesOn ? wordAtCut(words, (end - from) / span) : words.length;
          return b > a ? `${who}: "${words.slice(a, b).join(" ")}"` : " No speech in this beat.";
        },
      );
      return [
        `[${tenth(Math.max(0, from - segment.start))}–${tenth(Math.min(segment.seconds, to - segment.start))}s]${continued ? " Already under way from the clip before, not started again:" : ""}${content}`,
      ];
    })
    .join("\n");
  const ending =
    end === total
      ? hasPayoff
        ? "Finish on the last beat."
        : "Finish with the call to action."
      : hasPayoff
        ? "Do not conclude yet."
        : "Do not conclude or deliver the final call to action yet.";
  return `Create ONLY seconds ${segment.start}–${end} of a ${total}-second video. This clip is ${segment.renderSeconds} seconds. Keep the same creator, clothing, voice, product, lighting and location across the video. ${segment.start === 0 ? "Open with the hook." : "Continue the story; do not repeat the introduction or hook."} ${ending} Fit this section's speech inside the first ${segment.seconds} seconds, then hold naturally.\n\n${scoped}`;
}
