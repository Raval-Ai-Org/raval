// A free, conservative read of a finished carousel's story. Works in any
// script. It only reports what is plainly wrong: a missed problem costs less
// than a false alarm.

export type NarrativeSlide = { title?: string; body?: string };

/** Scripts written without spaces are compared two characters at a time. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

function tokens(text: string): string[] {
  const words =
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words.flatMap((word) => {
    if (!UNSPACED.test(word) || word.length < 3) return [word];
    return Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2));
  });
}

const textOf = (s: NarrativeSlide) => `${s.title ?? ""} ${s.body ?? ""}`.trim();

function sameThing(a: NarrativeSlide, b: NarrativeSlide): boolean {
  const left = tokens(textOf(a));
  const right = tokens(textOf(b));
  if (left.length < 3 || right.length < 3) return false;
  if (left.join(" ") === right.join(" ")) return true;
  // "Day 1 ..." and "Day 2 ..." are two different slides.
  const figures = (list: string[]) => list.filter((t) => /\p{N}/u.test(t)).join(",");
  if (figures(left) !== figures(right)) return false;
  const x = new Set(left);
  const y = new Set(right);
  if (x.size < 7 || y.size < 7) return false;
  let shared = 0;
  for (const t of x) if (y.has(t)) shared++;
  return shared / (x.size + y.size - shared) >= 0.85;
}

const STOCK_CLOSE =
  /^(thanks?( you)?( for (reading|swiping|watching))?|the end|that'?s (it|all)( folks)?|follow( us)?( for more( tips)?)?|like (and|&) (share|follow|save)( for more)?|stay tuned( for more)?)[\s.!]*$/i;

const QUESTION_END = /[?？؟]\s*$/u;

export function carouselNarrativeIssues(slides: NarrativeSlide[]): string[] {
  if (!Array.isArray(slides) || slides.length < 2) return [];
  const issues: string[] = [];
  const last = slides.length - 1;
  for (let i = 0; i < last; i++) {
    for (let j = i + 1; j < last; j++) {
      if (sameThing(slides[i], slides[j]))
        issues.push(`Slides ${i + 1} and ${j + 1} say the same thing.`);
    }
  }
  const first = slides[0];
  const close = slides[last];
  const said = [close.title, close.body].map((p) => (p ?? "").trim()).filter(Boolean);
  const closeWords = tokens(textOf(close)).join(" ");
  if (!closeWords) {
    issues.push("The last slide is empty, so slide 1 is never paid off.");
  } else if (closeWords === tokens(textOf(first)).join(" ")) {
    issues.push("The last slide only repeats slide 1.");
  } else if (said.every((p) => STOCK_CLOSE.test(p))) {
    issues.push("The last slide is a stock sign-off that doesn't pay off slide 1.");
  } else if (
    QUESTION_END.test((first.title ?? "").trim()) &&
    said.every((p) => QUESTION_END.test(p))
  ) {
    issues.push("Slide 1 asks a question and the last slide asks again without answering it.");
  }
  return issues;
}
