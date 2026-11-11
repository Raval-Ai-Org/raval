// What the image review's answer means (ADR-0047). Pure: the reviewer reads
// the picture and scores it; this code decides. A word the model was asked
// to draw that it didn't (or misspelt) is a repair. Scores under the line on
// what matters for this piece are a repair. Everything else passes. The
// reviewer being unsure or unavailable is never a failure.

/** The rubric axes, 0–10 each. */
export const RUBRIC_AXES = [
  "product",
  "brand",
  "words",
  "composition",
  "light",
  "aiTells",
  "platform",
] as const;
export type RubricAxis = (typeof RUBRIC_AXES)[number];
export type Rubric = Partial<Record<RubricAxis, number>>;

/** A score under this on an axis that matters is a defect worth one repair. */
export const REPAIR_BELOW: Record<RubricAxis, number> = {
  product: 6,
  brand: 4,
  words: 6,
  composition: 5,
  light: 4,
  aiTells: 5,
  platform: 4,
};

const AXIS_ISSUE: Record<RubricAxis, string> = {
  product:
    "The product doesn't match the brand's own product photo; keep its shape, colours and label exactly.",
  brand: "The picture drifts from the brand's colours and look.",
  words: "The words on the picture are hard to read or wrongly set.",
  composition:
    "The composition is weak: one clear focal point, more space, nothing important at the edges.",
  light: "The light is flat or inconsistent; give it one clear, believable light source.",
  aiTells:
    "It looks machine-made (waxy skin, melted details, extra fingers, warped objects); make every detail physically real.",
  platform: "It won't read at phone size; simplify and enlarge the focal point.",
};

export type ImageVerdict = {
  decision: "pass" | "repair";
  /** Specific, fixable notes for the repair prompt and the person. */
  issues: string[];
};

export function imageVerdict(args: {
  /** The reviewer's own pass/warn and notes. */
  status: "pass" | "warn";
  issues: readonly string[];
  scores?: Rubric | null;
  /** Lines of text the reviewer read in the picture. */
  wordsSeen?: readonly string[] | null;
  /** Words the image model was asked to draw (not code-drawn ones). */
  expectedWords?: readonly string[];
  /** The piece features a real product, so its accuracy matters. */
  hasProduct?: boolean;
  /** Code draws the words, so the model's lettering isn't judged. */
  codeWords?: boolean;
}): ImageVerdict {
  const issues: string[] = [...args.issues];
  const scores = args.scores ?? {};
  for (const axis of RUBRIC_AXES) {
    const score = scores[axis];
    if (typeof score !== "number" || !Number.isFinite(score)) continue;
    if (axis === "product" && !args.hasProduct) continue;
    if (axis === "words" && (args.codeWords || !args.expectedWords?.length)) continue;
    if (score < REPAIR_BELOW[axis]) issues.push(AXIS_ISSUE[axis]);
  }
  if (!args.codeWords && args.expectedWords?.length && args.wordsSeen)
    issues.push(...wordIssues(args.expectedWords, args.wordsSeen));
  const unique = [...new Set(issues.map((i) => i.trim()).filter(Boolean))];
  return { decision: unique.length ? "repair" : "pass", issues: unique.slice(0, 5) };
}

/**
 * Each exact line must be readable in the picture, spelt as written. Word by
 * word: only a word of ten letters or more may be one letter off (a reading
 * slip); a shorter word must match exactly.
 */
export function wordIssues(expected: readonly string[], seen: readonly string[]): string[] {
  const read = norm(seen.join(" "));
  const issues: string[] = [];
  for (const line of expected) {
    const want = norm(line);
    if (!want) continue;
    if (read.includes(want)) continue;
    const best = closest(want, read);
    if (best.text && wordsMatch(want, best.text)) continue;
    issues.push(
      best.text
        ? `The words "${line}" are misspelt on the picture (it reads "${best.text}"); set them exactly as written.`
        : `The words "${line}" are missing from the picture; set them exactly as written.`,
    );
  }
  return issues;
}

/* ───────────── helpers ───────────── */

function wordsMatch(want: string, got: string): boolean {
  const a = want.split(" ");
  const b = got.split(" ");
  if (a.length !== b.length) return false;
  return a.every((w, i) => w === b[i] || (w.length >= 10 && levenshtein(w, b[i]) <= 1));
}

function norm(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'`"“”]/g, "")
    .replace(/[^\p{L}\p{N}%$€£]+/gu, " ")
    .trim();
}

/** The window of `haystack` (same word count) closest to `needle`. */
function closest(needle: string, haystack: string): { text: string; distance: number } {
  const words = haystack.split(" ").filter(Boolean);
  const n = needle.split(" ").length;
  let best = { text: "", distance: 1 };
  for (let size = Math.max(1, n - 1); size <= n + 1; size++)
    for (let i = 0; i + size <= words.length; i++) {
      const text = words.slice(i, i + size).join(" ");
      const distance = levenshtein(needle, text) / Math.max(needle.length, text.length);
      if (distance < best.distance) best = { text, distance };
    }
  // Nothing close at all is "missing", not "misspelt".
  return best.distance > 0.5 ? { text: "", distance: 1 } : best;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
