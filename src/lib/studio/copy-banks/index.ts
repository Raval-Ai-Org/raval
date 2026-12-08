// Native copy banks (Round 11): so a piece written in another language reads
// as written there, not translated. Pure and browser-safe, no model call. The
// language is the label stored on `dna.look.writing.language`.
import * as ar from "./arabic-script";
import * as asia from "./east-asia";
import * as more from "./europe-more";
import * as west from "./europe-west";
import * as south from "./south-asia";
import * as sea from "./southeast-asia";
import type { CopyBank, Fix, Matching } from "./types";

export type { CopyBank, Fix, Matching } from "./types";

/** One bank per language, keyed by its stored label in lower case. */
const BANKS: Record<string, CopyBank> = {
  spanish: west.spanish,
  portuguese: west.portuguese,
  french: west.french,
  german: west.german,
  italian: west.italian,
  dutch: west.dutch,
  swedish: more.swedish,
  norwegian: more.norwegian,
  danish: more.danish,
  finnish: more.finnish,
  polish: more.polish,
  czech: more.czech,
  romanian: more.romanian,
  hungarian: more.hungarian,
  greek: more.greek,
  ukrainian: more.ukrainian,
  russian: more.russian,
  turkish: more.turkish,
  arabic: ar.arabic,
  hebrew: ar.hebrew,
  persian: ar.persian,
  urdu: ar.urdu,
  "roman urdu": ar.romanUrdu,
  hindi: south.hindi,
  bengali: south.bengali,
  punjabi: south.punjabi,
  tamil: south.tamil,
  telugu: south.telugu,
  marathi: south.marathi,
  indonesian: sea.indonesian,
  malay: sea.malay,
  filipino: sea.filipino,
  vietnamese: sea.vietnamese,
  thai: sea.thai,
  chinese: asia.chineseSimplified,
  japanese: asia.japanese,
  korean: asia.korean,
  swahili: sea.swahili,
  afrikaans: sea.afrikaans,
};

const ALIASES: Record<string, string> = {
  farsi: "persian",
  bangla: "bengali",
  tagalog: "filipino",
  mandarin: "chinese",
};

/** Regional or register words in a label, and the bank each one picks. */
const VARIANTS: Record<string, [RegExp, CopyBank][]> = {
  arabic: [
    [/\b(gulf|khaleeji|saudi|emirati)\b/, ar.arabicGulf],
    [/\b(egyptian|egypt)\b/, ar.arabicEgyptian],
    [/\b(formal|modern standard|msa|fusha)\b/, ar.arabicFormal],
  ],
  spanish: [
    [/\b(spain|castilian|european)\b/, west.spanishSpain],
    [/\b(latin american?|latam|mexican|mexico)\b/, west.spanishLatam],
  ],
  portuguese: [
    [/\b(brazil|brazilian|brasil)\b/, west.portugueseBrazil],
    [/\b(portugal|european)\b/, west.portuguesePortugal],
  ],
  chinese: [[/\b(traditional|taiwan|hong kong)\b/, asia.chineseTraditional]],
};

// Longest name first, so "roman urdu" is never read as "urdu".
const NAMES = [...Object.keys(BANKS), ...Object.keys(ALIASES)].sort((a, b) => b.length - a.length);

function bankForPart(part: string): CopyBank | null {
  const name = NAMES.find((n) => new RegExp(`(?:^|[ (])${n}(?:$|[ )])`).test(part));
  if (!name) return null;
  const key = ALIASES[name] ?? name;
  return VARIANTS[key]?.find(([words]) => words.test(part))?.[1] ?? BANKS[key] ?? null;
}

/** The bank for a stored label, and whether the label names two languages. */
function bankFor(language: string | null | undefined) {
  const label = (language ?? "")
    .toLowerCase()
    .replace(/\(?\bbilingual\b\)?/g, "")
    .trim();
  const parts = label.split(/\s+(?:and|&)\s+|\s*[/+,]\s*/).filter(Boolean);
  for (const part of parts) {
    const bank = bankForPart(part.trim());
    if (bank) return { bank, bilingual: parts.length > 1 };
  }
  return null;
}

/** One short guidance line for the writer; null for English or unknown. */
export function copyBankLine(language: string | null | undefined): string | null {
  return bankFor(language)?.bank.line ?? null;
}

/** The same letters, however they were typed. */
function fold(text: string): string {
  return (
    text
      .normalize("NFC")
      // Arabic vowel marks and the stretching stroke do not change a word.
      .replace(/[ً-ْـ]/g, "")
      .replace(/[’‘]/g, "'")
      .replace(/İ/g, "i")
      .toLowerCase()
      .replace(/\s+/g, " ")
  );
}

const LETTER = "[\\p{L}\\p{M}\\p{N}]";
const BEFORE: Record<Matching, string> = {
  word: `(?<!${LETTER})`,
  start: `(?<!${LETTER})`,
  arabic: `(?<!${LETTER})[وف]?`,
  hebrew: `(?<!${LETTER})ו?`,
  anywhere: "",
};

function pattern(find: string | RegExp, matching: Matching): RegExp {
  if (typeof find !== "string") return find;
  const body = fold(find).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const after = matching === "start" || matching === "anywhere" ? "" : `(?!${LETTER})`;
  return new RegExp(`${BEFORE[matching]}${body}${after}`, "u");
}

const MAX_ISSUES = 4;

/**
 * Wording that reads as machine translation or is misspelled, as short reasons
 * (four at most). Empty for English, unknown languages and clean copy.
 */
export function nativeCopyIssues(text: string, language: string | null | undefined): string[] {
  const found = bankFor(language);
  if (!found || !text) return [];
  const { bank, bilingual } = found;
  const folded = fold(text);
  const matching = bank.matching ?? "word";
  const issues: string[] = [];
  const check = (fixes: readonly Fix[] = [], reason: (hit: string, say: string) => string) => {
    for (const [find, say] of fixes) {
      const hit = pattern(find, matching).exec(folded);
      if (hit) issues.push(reason(typeof find === "string" ? find : hit[0], say));
    }
  };
  check(bank.spelling, (hit, say) => `"${hit}" is misspelled; write "${say}"`);
  check(bank.calques, (hit, say) => `"${hit}" reads as translated; instead: ${say}`);
  if (!bilingual && bank.textCheck) issues.push(...bank.textCheck(text.normalize("NFC")));
  return [...new Set(issues)].slice(0, MAX_ISSUES);
}
