// Prompt assembly with priorities (ADR-0047). Pure and browser-safe.
//
// The image provider keeps the first 10,000 characters of a prompt, so
// whatever sits at the end is the first thing lost. Notes that change the
// picture (a person's revision, a review's repair, a "differ from the last
// one") must never be the part that is cut. Sections are kept in order;
// when the whole is too long, low sections are trimmed first, then high
// ones, and must-keep sections are never touched.

export type PromptPriority = "must" | "high" | "low";

export type PromptSection = {
  /** For tests and logs: which section this is. */
  id: string;
  text: string | null | undefined | false;
  priority: PromptPriority;
  /**
   * How it may shrink: "tail" keeps whole lines from the start (a long
   * builder prompt), "drop" removes it whole (a short optional note).
   */
  shrink?: "tail" | "drop";
};

/** A little under the provider's 10,000, so nothing is ever cut there. */
export const IMAGE_PROMPT_BUDGET = 9_500;

const JOIN = "\n\n";

export type AssembledPrompt = {
  prompt: string;
  /** Sections dropped or shortened to fit, in the order it happened. */
  trimmed: string[];
};

function keepLines(text: string, max: number): string {
  if (text.length <= max) return text;
  const lines = text.split("\n");
  const kept: string[] = [];
  let size = 0;
  for (const line of lines) {
    const next = size + line.length + (kept.length ? 1 : 0);
    if (next > max) break;
    kept.push(line);
    size = next;
  }
  return kept.join("\n");
}

export function assemblePrompt(
  sections: PromptSection[],
  budget: number = IMAGE_PROMPT_BUDGET,
): AssembledPrompt {
  const parts = sections
    .map((s) => ({ ...s, text: typeof s.text === "string" ? s.text.trim() : "" }))
    .filter((s) => s.text.length > 0);
  const trimmed: string[] = [];
  const total = () =>
    parts.reduce((n, p) => n + p.text.length, 0) + JOIN.length * Math.max(parts.length - 1, 0);

  for (const level of ["low", "high"] as const) {
    // The last section of a level goes first: later text matters least.
    for (let i = parts.length - 1; i >= 0 && total() > budget; i--) {
      const part = parts[i];
      if (part.priority !== level) continue;
      const over = total() - budget;
      if ((part.shrink ?? "drop") === "tail" && part.text.length - over > 200) {
        part.text = keepLines(part.text, part.text.length - over);
      } else {
        part.text = "";
      }
      trimmed.push(part.id);
    }
    for (let i = parts.length - 1; i >= 0; i--) if (!parts[i].text) parts.splice(i, 1);
  }
  return { prompt: parts.map((p) => p.text).join(JOIN), trimmed };
}

/** The heading every must-keep note sits under, at the very top. */
export const PRIORITY_HEADING = "PRIORITY — follow these notes over anything below:";

/**
 * A note that must reach the model (a repair, a revision, a version's "how to
 * differ") put in front of an existing prompt, with the existing prompt
 * shortened from its end to fit.
 */
export function leadWith(
  notes: (string | null | undefined | false)[],
  base: string,
  budget: number = IMAGE_PROMPT_BUDGET,
): string {
  const kept = notes.map((n) => (typeof n === "string" ? n.trim() : "")).filter(Boolean);
  if (!kept.length) return base;
  return assemblePrompt(
    [
      { id: "priority", text: [PRIORITY_HEADING, ...kept].join("\n"), priority: "must" },
      { id: "base", text: base, priority: "high", shrink: "tail" },
    ],
    budget,
  ).prompt;
}
