// Text rules for Studio video that must work in every language a brand
// writes in. Pure and browser-safe. The storyboard checks, the voiceover
// budget and the code-drawn words all read these, so an Arabic, Urdu, Hindi,
// Japanese or Thai brand is checked by the same rules as an English one:
//
//   - digits are compared as digits, whether written 0-9, ٠-٩ (Arabic-Indic),
//     ۰-۹ (Persian), ०-९ (Devanagari) or ０-９ (full width);
//   - letters are kept in every script (never only a-z), so a claim or a name
//     in Arabic is still found;
//   - a script without spaces between words (Chinese, Japanese, Thai, Lao,
//     Khmer, Burmese) is measured by characters, not as one long "word";
//   - words are drawn on a video only in scripts the renderer's fonts can draw
//     faithfully; Arabic script is drawn right to left in Vazirmatn, anything
//     else is left out rather than drawn as boxes or in the wrong order.

import { canRenderText, isRtlText, RTL_FONT } from "@/lib/studio/carousel/design";

/** Digit blocks folded to 0-9: [first code point (zero), label]. */
const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0e50, 0xff10] as const;

/** Every digit written as 0-9 (Arabic-Indic, Persian, Devanagari, Bengali, Thai, full width). */
export function foldDigits(text: string): string {
  let out = "";
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    const zero = DIGIT_ZEROS.find((z) => code >= z && code <= z + 9);
    out += zero === undefined ? char : String(code - zero);
  }
  // The Arabic decimal and thousands separators read as "." and ",".
  return out.replace(/٫/g, ".").replace(/٬/g, ",");
}

/** Arabic short vowels and marks that change no meaning for a comparison. */
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;

/**
 * Text made comparable in any script: compatibility forms folded, digits as
 * 0-9, lower case, Arabic vowel marks dropped, and everything that is not a
 * letter, mark or digit turned into one space.
 */
export function normalText(value: string): string {
  return foldDigits(value.normalize("NFKC"))
    .toLowerCase()
    .replace(ARABIC_MARKS, "")
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * One figure as written: digits with their separators, or groups of three set
 * apart by a space or an apostrophe ("1 500", "1'500"), with a "k", "M" or
 * "million" that belongs to it.
 */
const FIGURE =
  /(?<!\d)[1-9]\d{0,2}(?:[ '’]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)*(?:[kK](?![\p{L}\p{N}])|M(?![\p{L}\p{N}])| ?[mM]illions?(?![\p{L}]))?/gu;

/** Digits folded, and the no-break and thin spaces typographers put in figures made plain. */
const figureText = (value: string) => foldDigits(value).replace(/[\u00a0\u2009\u202f]/g, " ");

/** Numbers in a line (any digit script), as 0-9, with their separators. */
export function numbersIn(line: string): string[] {
  return figureText(line).match(FIGURE) ?? [];
}

/** "007" → "7", "19.90" → "19.9", "20.00" → "20"; never through a float. */
function plainNumber(whole: string, decimals = ""): string {
  const head = whole.replace(/^0+(?=\d)/, "");
  const tail = decimals.replace(/0+$/, "");
  return tail ? `${head}.${tail}` : head;
}

/** The value times ten to a power, on the digits themselves. */
function scaled(value: string, zeros: number): string {
  const [whole, decimals = ""] = value.split(".");
  const digits = decimals.padEnd(zeros, "0");
  return plainNumber(whole + digits.slice(0, zeros), digits.slice(zeros));
}

/**
 * What a written figure can mean: each reading is the numbers it stands for.
 * "1,500" is 1500; "1.500" is 1500 or 1.5, depending on the country; a date or
 * a list ("12.05.2026") is its parts.
 */
function figureReadings(figure: string): string[][] {
  const unit = figure.match(/[kK]$|M$| ?[mM]illions?$/)?.[0] ?? "";
  const body = figure.slice(0, figure.length - unit.length);
  const zeros = !unit ? 0 : /^k$/i.test(unit) ? 3 : 6;
  const one = (whole: string, decimals = "") => [
    scaled(plainNumber(whole.replace(/\D/g, ""), decimals), zeros),
  ];
  const parts = body.split(/\D/).map((part) => plainNumber(part));

  const spaced = body.match(/^(\d{1,3}(?:[ '’]\d{3})+)(?:[.,](\d+))?$/);
  // "1 500" can also be two numbers side by side ("buy 1 500 ml bottle").
  if (spaced) return [one(spaced[1], spaced[2]), ...(body.includes(" ") ? [parts] : [])];
  // 1,500 · 1,500,000.50 · 1,50,000 (South Asian grouping)
  const commas = body.match(/^([1-9]\d{0,2}(?:,\d{2,3})*,\d{3})(?:\.(\d+))?$/);
  if (commas) return [one(commas[1], commas[2])];
  // 1.500,50 · 1.500.000
  const dots = body.match(/^([1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d+))?$/);
  const decimal = body.match(/^(\d+)[.,](\d+)$/);
  if (dots) return [one(dots[1], dots[2]), ...(decimal ? [one(decimal[1], decimal[2])] : [])];
  if (decimal) return [one(decimal[1], decimal[2])];
  return parts.length === 1 ? [one(body)] : [parts];
}

/**
 * Numbers in a line that the brand never gave. Compared as values, never as
 * pieces of text: "$20" is "$20.00" and "1,500" is "1500", but "5" is not
 * known because the brand opened in 2015.
 */
export function unknownNumbersIn(line: string, known: string): string[] {
  const facts = new Set(numbersIn(known).flatMap((figure) => figureReadings(figure).flat()));
  return numbersIn(line).filter(
    (figure) => !figureReadings(figure).some((reading) => reading.every((n) => facts.has(n))),
  );
}

/** A natural read: about 2.5 spoken words a second. */
export const VOICE_WORDS_PER_SECOND = 2.5;
/** The voice starts a moment after the picture, and stops before the end. */
export const VOICE_LEAD_SECONDS = 0.3;
export const VOICE_TAIL_SECONDS = 0.6;
/** The quickest read that still sounds natural; the voice is asked for this at most. */
export const VOICE_MAX_SPEED = 1.15;

/** The most words one voiceover can say in a video this long, at its quickest natural read. */
export function voiceWordBudget(seconds: number): number {
  const room = Math.max(0, seconds - VOICE_LEAD_SECONDS - VOICE_TAIL_SECONDS);
  return Math.floor(room * VOICE_WORDS_PER_SECOND * VOICE_MAX_SPEED + 1e-6);
}

/** Text held to a length at the end of a word; a script without spaces is cut between letters. */
export function clipWords(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  if (/\s/.test(value[max])) return cut.trimEnd();
  const space = cut.lastIndexOf(" ");
  return (space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:–-]+$/, "");
}

/** Chinese, Japanese (kana and kanji) and full-width forms: no spaces between words. */
const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ]/u;
/** Thai, Lao, Khmer and Burmese: no spaces between words, short syllables. */
const SEA = /[฀-໿က-႟ក-៿]/u;

/** Characters that count as one spoken word: CJK about two, Thai-like scripts about four. */
export const CJK_CHARS_PER_WORD = 2;
export const SEA_CHARS_PER_WORD = 4;

/**
 * How many spoken words a line is worth, in any script. Words between spaces
 * count one each; runs of Chinese or Japanese count one word per two
 * characters, Thai, Lao, Khmer and Burmese one per four. Korean and every
 * spaced script count their words.
 */
export function wordUnits(text: string): number {
  let units = 0;
  for (const token of text.trim().split(/\s+/).filter(Boolean)) {
    let cjk = 0;
    let sea = 0;
    let other = 0;
    for (const char of token) {
      if (CJK.test(char)) cjk += 1;
      else if (SEA.test(char)) sea += 1;
      else if (/[\p{L}\p{N}]/u.test(char)) other += 1;
    }
    if (!cjk && !sea) {
      units += other || /\S/.test(token) ? 1 : 0;
      continue;
    }
    units +=
      Math.ceil(cjk / CJK_CHARS_PER_WORD) + Math.ceil(sea / SEA_CHARS_PER_WORD) + (other ? 1 : 0);
  }
  return units;
}

/** True when the line is written mostly without spaces (CJK, Thai and the like). */
export function unspacedScript(text: string): boolean {
  let unspaced = 0;
  let letters = 0;
  for (const char of text) {
    if (!/[\p{L}\p{N}]/u.test(char)) continue;
    letters += 1;
    if (CJK.test(char) || SEA.test(char)) unspaced += 1;
  }
  return letters > 0 && unspaced / letters >= 0.5;
}

/** A pattern that matches `body` only as a whole word in any script. */
export function wholeWord(body: string, flags = "giu"): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, flags);
}

/** How words are drawn on a video (hook text, storyboard words, burned captions). */
export type DrawPlan =
  /** Drawn as written, left to right, in the brand's font. */
  | { draw: true; rtl: false }
  /** Arabic script: drawn right to left, one box per word, in Vazirmatn. */
  | { draw: true; rtl: true; font: typeof RTL_FONT }
  /** A script the renderer can't draw faithfully: the words are left out. */
  | { draw: false; rtl: boolean };

/**
 * Whether these words can be drawn on a video, and how. Latin, Greek and
 * Cyrillic are drawn as written; Arabic, Urdu and Persian right to left in
 * Vazirmatn; Hebrew, CJK, Devanagari, Thai and the rest are left out (a
 * misdrawn line is worse than none).
 */
export function drawPlan(text: string): DrawPlan {
  const clean = text.normalize("NFC");
  if (canRenderText(clean)) return { draw: true, rtl: false };
  if (isRtlText(clean) && canRenderText(clean, { arabic: true }))
    return { draw: true, rtl: true, font: RTL_FONT };
  return { draw: false, rtl: /[֐-׿]/.test(clean) || isRtlText(clean) };
}

/**
 * Whether every one of these lines can be drawn. One line that can't means
 * none are drawn: half a hook or half the captions would read wrong.
 */
export function allDrawable(lines: readonly string[]): DrawPlan {
  const joined = lines.join(" ");
  return drawPlan(joined);
}
