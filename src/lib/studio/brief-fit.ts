// brief-fit.ts — the free check that a written post still says what the
// person asked for (pure). A failure gets one rewrite on the stronger writer
// with these reasons (route `studio.plan.escalate`, ADR-0051), so a false alarm
// here costs money: a miss is only reported when the copy itself shows it.
import { contentWords, type BriefRead } from "./brief-read";
import { foldDigits } from "./video/text";

/** Most words a headline set in a picture may have (preflight and prompt share it). */
export const HEADLINE_MAX_WORDS = 8;

export type BriefFitInput = {
  read: BriefRead;
  /** The words set in the picture (headline). */
  headline?: string | null;
  /** Supporting lines set in the picture. */
  lines?: string[] | null;
  /** The picture's art direction. */
  visual?: string | null;
  /** Text the facts may also come from (Brand DNA, the product's facts). */
  knownFacts?: string;
};

function words(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

// ---------------------------------------------------------------- figures

/** A number with its separators, and a "k" written straight after it. */
const NUMBER = /\d+(?:[.,’']\d+)*(?:k(?![\p{L}\p{N}]))?/giu;

/** One number in one form: "1,000", "1.000", "1000", "1k" and "١٬٠٠٠" are all "1000". */
function plainNumber(raw: string): string {
  const thousand = /k$/i.test(raw);
  const groups = raw.replace(/k$/i, "").split(/[.,’']/);
  const last = groups[groups.length - 1];
  const whole = groups.length === 1 || (last.length === 3 && !/^0+$/.test(groups[0]));
  const integer = (whole ? groups : groups.slice(0, -1)).join("").replace(/^0+(?=\d)/, "");
  const decimals = whole ? "" : last.replace(/0+$/, "");
  const value = decimals ? `${integer}.${decimals}` : integer;
  return thousand ? String(Math.round(Number(value) * 1000)) : value;
}

export type Figure = {
  /** The number in one comparable form. */
  value: string;
  /** Where it starts and ends in the digit-folded text. */
  start: number;
  end: number;
};

/** Every number in a text, in any digit script, in one comparable form. */
export function figuresIn(text: string): Figure[] {
  return [...foldDigits(text).matchAll(NUMBER)].map((m) => ({
    value: plainNumber(m[0]),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** What a list counts ("5 mistakes"), in the languages brands write most. */
const LIST_NOUN =
  "ways?|tips?|mistakes?|reasons?|signs?|steps?|things?|ideas?|myths?|rules?|habits?|questions?|lessons?|tricks?|facts?" +
  "|errores|consejos|formas|maneras|razones|señales|pasos|trucos|mitos|preguntas" +
  "|fehler|tipps|gründe|wege|schritte|ideen|anzeichen|mythen|fragen|regeln" +
  "|erreurs|conseils|façons|raisons|étapes|astuces|idées" +
  "|أخطاء|نصائح|طرق|أسباب|خطوات|علامات|أفكار|أسئلة" +
  "|غلطیاں|طریقے|وجوہات|تجاویز|نشانیاں|باتیں";
/** Between the count and the noun, a word that makes it a claim ("5 years of tips"). */
const CLAIM_WORD =
  "of|off|and|for|left|more|stars?|years?|months?|weeks?|days?|hours?|minutes?|customers?|clients?|people|awards?";
const COUNTS_A_LIST = new RegExp(
  `^\\s+(?:(?!(?:${CLAIM_WORD})(?![\\p{L}]))[\\p{L}-]+\\s+){0,2}(?:${LIST_NOUN})(?![\\p{L}])`,
  "iu",
);
const LIST_LABEL =
  /(?:^|[^\p{L}])(?:step|tip|slide|part|mistake|reason|sign|myth|rule|idea|schritt|tipp|fehler|paso|consejo|étape|خطوة|الخطوة|نصيحة|مرحلہ|قدم)\s+$/iu;
/** "1. Too often" and "2) ...", but not the German date "5. Dezember". */
const MARKER_AFTER =
  /^[.)]\s+(?!(?:januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)(?![\p{L}]))\S/iu;
const LIST_MAX = 20;

/** A small bare number that only counts or numbers the list itself, never a fact. */
function numbersTheList(line: string, figure: Figure): boolean {
  if (!/^\d{1,2}$/.test(figure.value) || Number(figure.value) > LIST_MAX) return false;
  const before = line.slice(0, figure.start);
  const after = line.slice(figure.end);
  if (/[$€£¥₹%٪+]\s*$/.test(before) || /^\s*[$€£¥₹%٪+]/.test(after)) return false;
  return (
    COUNTS_A_LIST.test(after) ||
    LIST_LABEL.test(before) ||
    (!before.trim() && MARKER_AFTER.test(after))
  );
}

// --------------------------------------------------------------- language

type Script = "latin" | "arabic" | "cyrillic" | "devanagari" | "cjk" | "other";

const SCRIPTS: [Script, RegExp][] = [
  ["latin", /\p{Script=Latin}/u],
  ["arabic", /\p{Script=Arabic}/u],
  ["cyrillic", /\p{Script=Cyrillic}/u],
  ["devanagari", /\p{Script=Devanagari}/u],
  ["cjk", /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u],
];

/** The script most of the letters are in, or null with no letters. */
function scriptOf(text: string): Script | null {
  const count = new Map<Script, number>();
  for (const char of text) {
    if (!/\p{L}/u.test(char)) continue;
    const script = SCRIPTS.find(([, re]) => re.test(char))?.[0] ?? "other";
    count.set(script, (count.get(script) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Everyday words that tell languages in one script apart. */
const EVERYDAY: Record<string, Set<string>> = Object.fromEntries(
  Object.entries({
    en: "the and for with your you our this that from are is of to",
    es: "el los las una para con por que del más está nuestro nuestra tu es",
    de: "der das und mit für ein eine ist nicht dein deine ihre wir auf im",
    fr: "les des une pour avec vous nous votre est dans sur et notre du",
    pt: "uma para com você não seu sua os mais nosso nossa em do da",
    it: "il gli una per con che del della non è tuo sono di",
    ur: "hai hain aap apni apne liye nahi yeh kya aur ke ki",
    id: "yang dan untuk dengan kami anda ini di dari",
    tr: "ve bir için ile bu çok sizin daha",
    ar: "في من على هذا هذه إلى مع عن",
    urdu: "کے کی میں اور ہے کا سے ہیں",
  }).map(([language, list]) => [language, new Set(list.split(" "))]),
);

/** The language a text is clearly in (two everyday words, no tie), or null. */
function languageOf(text: string): string | null {
  const said = new Set(text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []);
  const scores = Object.entries(EVERYDAY)
    .map(([language, list]) => [language, [...list].filter((w) => said.has(w)).length] as const)
    .sort((a, b) => b[1] - a[1]);
  return scores[0][1] >= 2 && scores[0][1] > scores[1][1] ? scores[0][0] : null;
}

/**
 * Whether sharing no word means anything: a brief in English and copy in
 * Arabic or German never share one, however well the copy keeps to it.
 */
function sameLanguage(terms: readonly string[], text: string): boolean {
  const brief = terms.join(" ");
  const briefScript = scriptOf(brief);
  const textScript = scriptOf(text);
  if (!briefScript || !textScript) return true;
  if (briefScript !== textScript) return false;
  const textLanguage = languageOf(text);
  if (!textLanguage) return true;
  // The key terms carry no English stop words, so Latin terms with no other
  // language's everyday words in them read as English.
  const briefLanguage = languageOf(brief) ?? (briefScript === "latin" ? "en" : null);
  return !briefLanguage || briefLanguage === textLanguage;
}

/** Art direction this long describes a picture; shorter is only a title. */
const REAL_VISUAL_WORDS = 25;

// ----------------------------------------------------------------- checks

/** Light stemming so "hiring" meets "hire" and "designers" meets "designer". */
function stem(word: string): string {
  return word
    .replace(/(?:ing|ers|er|ed|es|s)$/u, "")
    .replace(/(.)\1$/u, "$1")
    .slice(0, 8);
}

/** Text compared for exact words: quote marks, digits, case and spacing aside. */
function sameWords(text: string): string {
  return foldDigits(text)
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[“”„«»]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Round 9 shadow check (ADR-0053): do the words drawn on the picture alone
 * (not the 280-word scene) share a word with the brief? Recorded on the job,
 * never enforced, until the blind benchmark shows where its line belongs.
 */
export function drawnWordsDrift(input: BriefFitInput): string | null {
  const terms = new Set(input.read.keyTerms.map(stem));
  const copy = [input.headline ?? "", ...(input.lines ?? [])].join(" ").trim();
  if (!terms.size || !copy) return null;
  const said = new Set(contentWords(copy).map(stem));
  if ([...terms].some((t) => said.has(t))) return null;
  return `The drawn words mention none of: ${input.read.keyTerms.slice(0, 4).join(", ")}.`;
}

/** A draft about something else: only this needs a whole new draft. */
export function isSubjectDrift(issue: string): boolean {
  return issue.startsWith("The post drifted from the brief");
}

/** Quoted words that must be on the picture: the first, then what still fits beside it. */
const QUOTED_WORDS_MAX = 20;

/** Every reason the copy drifts from the brief; empty when it fits. */
export function briefFitIssues(input: BriefFitInput): string[] {
  const issues: string[] = [];
  const headline = (input.headline ?? "").trim();
  const lines = (input.lines ?? []).map((l) => l.replace(/^[a-z]+:\s*/i, "").trim());
  const copy = [headline, ...lines].join(" \n ").trim();
  const visual = (input.visual ?? "").trim();
  const realVisual = words(visual) >= REAL_VISUAL_WORDS;

  // Only a title reached this check (an ad's words live elsewhere): nothing
  // here can show whether the piece kept to the brief.
  if (!copy && !realVisual) return issues;

  if (words(headline) > HEADLINE_MAX_WORDS)
    issues.push(
      `The headline has ${words(headline)} words; keep it to ${HEADLINE_MAX_WORDS} or fewer.`,
    );

  // On subject: the headline, the lines or the picture share the brief's words.
  const terms = new Set(input.read.keyTerms.map(stem));
  const comparable =
    (copy && sameLanguage(input.read.keyTerms, copy)) ||
    (realVisual && sameLanguage(input.read.keyTerms, visual));
  if (terms.size && comparable) {
    const said = new Set(contentWords(`${copy} ${visual}`).map(stem));
    const shared = [...terms].filter((t) => said.has(t));
    if (!shared.length)
      issues.push(
        `The post drifted from the brief: neither the words nor the picture mention ${input.read.keyTerms
          .slice(0, 4)
          .join(", ")}. Make it about what the person asked for.`,
      );
  }

  // Every figure on the picture comes from the brief or the known facts.
  const allowed = `${input.read.facts.join(" ")} ${input.read.quoted.join(" ")} ${input.knownFacts ?? ""}`;
  const allowedNumbers = new Set(figuresIn(allowed).map((f) => f.value));
  const invented = copy.split("\n").flatMap((raw) => {
    const line = foldDigits(raw);
    return figuresIn(line)
      .filter((f) => !allowedNumbers.has(f.value) && !numbersTheList(line, f))
      .map((f) => line.slice(f.start, f.end));
  });
  if (invented.length)
    issues.push(
      `These figures are not in the brief or the brand's facts: ${[...new Set(invented)].join(", ")}. Remove them.`,
    );

  // The person's quoted words are kept.
  const written = sameWords(copy);
  let room = QUOTED_WORDS_MAX;
  for (const [index, quote] of input.read.quoted.entries()) {
    room -= quote.split(/\s+/).length;
    if (index > 0 && room < 0) break;
    if (
      quote.split(/\s+/).length <= HEADLINE_MAX_WORDS &&
      !written.includes(sameWords(quote).replace(/[.,!?؟،]+$/u, ""))
    )
      issues.push(`Use the person's exact words ${JSON.stringify(quote)} on the picture.`);
  }
  return issues;
}
