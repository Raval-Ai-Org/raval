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

/** Numbers in a line (any digit script), as 0-9. */
export function numbersIn(line: string): string[] {
  return foldDigits(line).match(/\d+(?:[.,]\d+)?/g) ?? [];
}

/** Numbers in a line that the brand never gave (both sides compared as 0-9). */
export function unknownNumbersIn(line: string, known: string): string[] {
  const facts = normalText(known);
  return numbersIn(line).filter((n) => !facts.includes(n));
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
