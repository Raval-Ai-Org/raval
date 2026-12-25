// Brand check, half one: does this finished piece keep the brand's own rules?
// Pure string work on the words that were written: no model, no retry, and
// nothing here ever becomes a prompt line. A finding is saved as a warning on
// the job, so a person sees it in review and Autopilot's Full mode holds the
// piece. That is why every check is narrow: a false alarm holds a good post.
//
//   banned_word   a word on the brand's "never use" list
//   avoided_word  a word a team memory says to avoid
//   language      a caption not in the script the brand writes in
//   figure        a price or percentage drawn on the picture that nobody gave
//   link          a placeholder nobody filled in
import type { BrandLook } from "@/lib/brand-look/resolve";
import type { Memory } from "@/lib/memory/contracts";
import { avoidedWords } from "@/lib/memory/conformance";
import { isExpired } from "@/lib/memory/normalize";
import type { StudioJobOutput } from "@/lib/studio/jobs";
import { foldDigits } from "@/lib/studio/video/text";

export type BrandIssue = {
  code: "banned_word" | "avoided_word" | "language" | "figure" | "link";
  /** Plain words, shown to people as it is. */
  message: string;
  quote?: string;
};

export type PieceTexts = {
  /** What is posted or spoken as text: captions, ad text, script lines. */
  caption: string[];
  /** Words set on a picture, slide or Story frame. */
  drawn: string[];
  /** An article's own text, without its code samples. */
  article: string[];
};

const MAX_ISSUES = 6;

const filled = (values: readonly (string | null | undefined)[]): string[] =>
  values.map((v) => (typeof v === "string" ? v.trim() : "")).filter(Boolean);

/** Every word a reader sees, never art direction or internal notes. */
export function pieceTexts(output: StudioJobOutput): PieceTexts {
  const { script, article, adOnImage: ad } = output;
  return {
    caption: filled([
      ...(output.variants ?? []).map((v) => v.body),
      ...(output.ads ?? []).flatMap((a) => [a.primaryText, a.headline, a.description]),
      ...(script
        ? [script.hook, ...(script.beats ?? []).map((b) => b.voiceover), script.cta, script.caption]
        : []),
    ]),
    drawn: filled([
      output.onImageText,
      ...(output.onImageLines ?? []),
      ...(output.slides ?? []).flatMap((s) => [s.kicker, s.heading, s.body]),
      ...(output.story?.frames ?? []).flatMap((f) => [f.kicker, f.heading, f.body]),
      ...(ad ? [ad.headline, ad.support, ad.badge, ...(ad.points ?? []), ad.cta] : []),
    ]),
    article: article
      ? filled([
          article.title,
          article.dek,
          article.markdown.replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " "),
          ...(article.faq ?? []).flatMap((f) => [f.question, f.answer]),
        ])
      : [],
  };
}

/* ── words ── */

const LINKS = /https?:\/\/\S+|www\.\S+/gi;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const plainQuotes = (s: string) => s.normalize("NFC").replace(/[‘’]/g, "'");

/**
 * True when the text uses the word on its own. Combining marks count as part
 * of a word, so a Hindi or Arabic word is never found inside a longer one.
 */
export function usesWord(text: string, word: string): boolean {
  const w = plainQuotes(word).trim();
  if (!w) return false;
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escapeRe(w)}(?![\\p{L}\\p{M}\\p{N}])`, "iu").test(
    plainQuotes(text),
  );
}

/** The text without links and the brand's own names ("Best Buy" may ban "best"). */
function readable(text: string, names: readonly string[]): string {
  let out = plainQuotes(text).replace(LINKS, " ");
  for (const name of filled(names))
    out = out.replace(new RegExp(escapeRe(plainQuotes(name)), "giu"), " ");
  return out;
}

const NEGATIVE = /\b(never|don['’]?t|do not|avoid|stop|no more|not use|without|instead of|not)\b/i;
const POSITIVE = /\b(say|use|write|call|always|prefer|instead)\b/i;
const LIST_GLUE = /^["”»\s,/]*(?:and|or|nor)?[\s"“«]*$/i;

/**
 * The words a memory really says to avoid. `avoidedWords` returns every quoted
 * word of the rule, so `Don't say "clients", say "guests"` would flag the word
 * the team wants. Here each word is judged by what stands right before it.
 */
export function wordsToAvoid(memory: Memory): string[] {
  const out: string[] = [];
  let from = 0;
  let before = false;
  avoidedWords(memory).forEach((word, i) => {
    const at = memory.body.indexOf(word, from);
    if (at < 0) return;
    const lead = memory.body.slice(from, at);
    from = at + word.length;
    before = NEGATIVE.test(lead)
      ? true
      : i > 0 && LIST_GLUE.test(lead)
        ? before
        : // `"Cheap" is a word we never use`: the rule follows the word.
          i === 0 && !POSITIVE.test(lead);
    if (before) out.push(word);
  });
  return out;
}

/* ── language ── */

/**
 * Languages whose own script tells them apart. Latin-script languages are left
 * out (Spanish and English can't be told by letters), and so are Roman Urdu
 * and Punjabi, which is written in two scripts.
 */
const LANGUAGE_LETTERS: Record<string, RegExp> = {
  Arabic: /\p{Script=Arabic}/gu,
  Persian: /\p{Script=Arabic}/gu,
  Urdu: /\p{Script=Arabic}/gu,
  Hebrew: /\p{Script=Hebrew}/gu,
  Hindi: /\p{Script=Devanagari}/gu,
  Marathi: /\p{Script=Devanagari}/gu,
  Bengali: /\p{Script=Bengali}/gu,
  Tamil: /\p{Script=Tamil}/gu,
  Telugu: /\p{Script=Telugu}/gu,
  Thai: /\p{Script=Thai}/gu,
  Greek: /\p{Script=Greek}/gu,
  Russian: /\p{Script=Cyrillic}/gu,
  Ukrainian: /\p{Script=Cyrillic}/gu,
  Japanese: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu,
  Korean: /\p{Script=Hangul}/gu,
  "Chinese (Simplified)": /\p{Script=Han}/gu,
  "Chinese (Traditional)": /\p{Script=Han}/gu,
};

/** Fewer letters than this may be only product names. */
const MIN_LETTERS = 20;
/** Product names are often Latin, so only a text with almost none of its own letters counts. */
const MIN_SHARE = 0.1;

/** True when a text is clearly not written in this language's script. */
export function wrongScript(text: string, language: string | null | undefined): boolean {
  const own = LANGUAGE_LETTERS[(language ?? "").trim()];
  if (!own) return false;
  const words = text.replace(LINKS, " ").replace(/[#@][\p{L}\p{M}\p{N}_.]+/gu, " ");
  const letters = words.match(/\p{L}/gu)?.length ?? 0;
  if (letters < MIN_LETTERS) return false;
  return (words.match(own)?.length ?? 0) / letters < MIN_SHARE;
}

/* ── figures ── */

const NUMBER = String.raw`\d(?:[\d.,]*\d)?`;
const MONEY = String.raw`(?:[$€£¥₹₨₺₩₦₪]|(?<!\p{L})(?:USD|EUR|GBP|PKR|SAR|AED|INR|Rs)\.?)`;
/** Prices and percentages only: "3 ways", "Step 2", "1/6" and "2026" are not claims. */
const CLAIMS = new RegExp(
  `${MONEY}\\s?(${NUMBER})(\\s?[kKmM]\\b)?|(${NUMBER})\\s?(?:[%٪]|${MONEY}(?![\\p{L}\\d]))`,
  "gu",
);

/** One value for "1,200", "1.200" and "1200", and for "19.90" and "19,9". */
function valueOf(raw: string): number {
  const decimal = /^(.*?)[.,](\d{1,2})$/.exec(raw);
  const whole = (decimal ? decimal[1] : raw).replace(/[.,]/g, "");
  return Number(decimal ? `${whole || "0"}.${decimal[2]}` : whole);
}

function valuesIn(text: string): number[] {
  const out: number[] = [];
  for (const m of foldDigits(text).matchAll(new RegExp(`(${NUMBER})(\\s?[kKmM]\\b)?`, "g"))) {
    const n = valueOf(m[1]);
    out.push(n);
    if (m[2]) out.push(n * (/k/i.test(m[2]) ? 1_000 : 1_000_000));
  }
  return out;
}

const same = (a: number, b: number) => Math.abs(a - b) < 0.005;

/**
 * Prices and percentages in a line that no fact carries. A saving worked out
 * from two numbers of the brief ("was 50, now 40" → "20% off") is not unknown.
 */
export function unknownClaims(line: string, knownFacts: string, brief = ""): string[] {
  const known = valuesIn(`${knownFacts}\n${brief}`);
  if (/\bhalf\b/i.test(`${knownFacts}\n${brief}`)) known.push(50);
  const given = valuesIn(brief).slice(0, 12);
  for (const a of given)
    for (const b of given) if (a > b) known.push(a - b, Math.round(((a - b) / a) * 100));
  const out: string[] = [];
  for (const m of foldDigits(line).matchAll(CLAIMS)) {
    const scale = m[2] ? (/k/i.test(m[2]) ? 1_000 : 1_000_000) : 1;
    const n = valueOf(m[1] ?? m[3]) * scale;
    // "100% cotton" and "0% interest" are ways of speaking more often than figures.
    if (n === 0 || (n === 100 && /[%٪]/.test(m[0]))) continue;
    if (!known.some((k) => same(k, n))) out.push(m[0].trim());
  }
  return [...new Set(out)];
}

/* ── placeholders ── */

const PLACEHOLDER_HOST =
  /\b(?:www\.)?(?:example\.(?:com|org)|your-?(?:website|site|domain|brand|company)\.com)\b/i;
/** "[link]" or "{your website}", never a Markdown link "[Website](https://…)". */
const PLACEHOLDER_SLOT =
  /[[{]\s*(?:(?:insert|add|your|the)\s+){0,2}(?:link|url|website|phone number|brand name|company name)(?:\s+here)?\s*[\]}](?!\()/i;

/* ── the check ── */

export function checkPiece(args: {
  texts: PieceTexts;
  look?: Pick<BrandLook, "writing"> | null;
  memories: readonly Memory[];
  /** The person's own request. "" when Mellox wrote the brief itself. */
  brief: string;
  /** Everything a figure may come from: the brief, brand and product facts, the source piece. */
  knownFacts: string;
  /** Names that may hold a banned word: the brand's, the product's. */
  names?: readonly string[];
  now?: Date;
}): BrandIssue[] {
  const { texts, brief } = args;
  const writing = args.look?.writing;
  const issues: BrandIssue[] = [];
  const everything = [...texts.caption, ...texts.drawn, ...texts.article];
  const words = everything.map((t) => readable(t, args.names ?? [])).join("\n");
  // A word the person typed themselves is theirs to use.
  const slips = (word: string) => usesWord(words, word) && !usesWord(brief, word);

  const seen = new Set<string>();
  const flag = (code: "banned_word" | "avoided_word", word: string, message: string) => {
    const key = word.toLowerCase();
    if (seen.has(key) || !slips(word)) return;
    seen.add(key);
    issues.push({ code, message, quote: word });
  };
  for (const word of writing?.bannedWords ?? [])
    flag("banned_word", word, `Uses "${word}", which your brand avoids`);
  for (const memory of args.memories) {
    if (isExpired(memory.expiresAt, args.now ?? new Date())) continue;
    for (const word of wordsToAvoid(memory))
      flag("avoided_word", word, `Uses "${word}", which your team asked Mellox to avoid`);
  }

  // A person who writes the brief in another script may want the post in it too.
  const language = writing?.language;
  if (!wrongScript(brief, language)) {
    const wrong = [...texts.caption, ...texts.article].find((t) => wrongScript(t, language));
    if (wrong)
      issues.push({
        code: "language",
        message: `Some of the text isn't in ${language}, the language your brand writes in`,
        quote: wrong.slice(0, 80),
      });
  }

  for (const figure of [
    ...new Set(texts.drawn.flatMap((line) => unknownClaims(line, args.knownFacts, brief))),
  ].slice(0, 3))
    issues.push({
      code: "figure",
      message: `The picture says ${figure}, which isn't in your brief or brand facts`,
      quote: figure,
    });

  const placeholder =
    [...texts.caption, ...texts.drawn].map((t) => PLACEHOLDER_HOST.exec(t)?.[0]).find(Boolean) ??
    everything.map((t) => PLACEHOLDER_SLOT.exec(t)?.[0]).find(Boolean);
  if (placeholder && !brief.includes(placeholder))
    issues.push({
      code: "link",
      message: `Still has a placeholder: ${placeholder}`,
      quote: placeholder,
    });

  return issues.slice(0, MAX_ISSUES);
}

/**
 * The warnings for the job, "[]" when anything goes wrong: a broken check must
 * never stop a finished piece.
 */
export function brandWarnings(
  output: StudioJobOutput,
  args: Omit<Parameters<typeof checkPiece>[0], "texts">,
): string[] {
  try {
    return checkPiece({ ...args, texts: pieceTexts(output) }).map((issue) => issue.message);
  } catch (error) {
    console.warn("[studio] brand check skipped", error instanceof Error ? error.message : error);
    return [];
  }
}
