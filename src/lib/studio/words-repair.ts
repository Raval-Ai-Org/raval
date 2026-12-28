// When only a draft's WORDS are at fault (a headline too long, a cliché, a
// figure nobody gave), only the words go back to the writer. The picture idea
// that was fine is kept, and the answer is a tenth of the size of a new draft.
// Pure: which lines are sent, and how the corrected ones are put back.
import type { StudioType } from "./formats";
import type { StudioJobOutput } from "./jobs";
import { finalizeVariant } from "./prompts";

/** Formats whose lines can be corrected on their own. */
const REPAIRABLE: ReadonlySet<StudioType> = new Set(["image", "social", "carousel"]);

export function canRepairWords(type: StudioType, output: StudioJobOutput): boolean {
  // A meme's lines are its joke: a new one is a new idea.
  return REPAIRABLE.has(type) && !output.memeFormat && !output.memeLayout;
}

const withoutTags = (body: string) => body.replace(/(\s*#[\p{L}\p{N}_]+)+\s*$/u, "").trim();

/** Every line of the draft a person reads, by a stable name. */
export function draftLines(
  output: StudioJobOutput,
  scope: "all" | "caption" = "all",
): Record<string, string> {
  const lines: Record<string, string> = {};
  const add = (key: string, text: string | null | undefined) => {
    if (text?.trim()) lines[key] = text.trim();
  };
  if (scope === "all") {
    add("headline", output.onImageText);
    output.onImageLines?.forEach((line, i) => add(`line.${i}`, line));
    output.slides?.forEach((slide, i) => {
      add(`slide.${i}.label`, slide.kicker);
      add(`slide.${i}.heading`, slide.heading);
      add(`slide.${i}.body`, slide.body);
    });
  }
  output.variants?.forEach((v) => add(`caption.${v.platform}`, withoutTags(v.body)));
  return lines;
}

/** Put corrected lines back. A name that wasn't sent, or an empty answer, changes nothing. */
export function applyLines(
  output: StudioJobOutput,
  sent: Record<string, string>,
  answer: { name: string; text: string }[],
): StudioJobOutput {
  const next = new Map(
    answer
      .filter((line) => line.name in sent && line.text.trim())
      .map((line) => [line.name, line.text.trim()] as const),
  );
  if (!next.size) return output;
  const changed: StudioJobOutput = { ...output };
  if (next.has("headline")) changed.onImageText = next.get("headline");
  if (output.onImageLines)
    changed.onImageLines = output.onImageLines.map((line, i) => next.get(`line.${i}`) ?? line);
  if (output.slides)
    changed.slides = output.slides.map((slide, i) => {
      const heading = next.get(`slide.${i}.heading`) ?? slide.heading;
      return {
        ...slide,
        ...(next.has(`slide.${i}.label`) ? { kicker: next.get(`slide.${i}.label`) } : {}),
        heading,
        body: next.get(`slide.${i}.body`) ?? slide.body,
        ...(slide.emphasis && !heading.includes(slide.emphasis) ? { emphasis: undefined } : {}),
      };
    });
  if (output.variants)
    changed.variants = output.variants.map((v) => {
      const body = next.get(`caption.${v.platform}`);
      return body ? finalizeVariant(v.platform, { title: v.title, body, hashtags: v.hashtags }) : v;
    });
  return changed;
}
