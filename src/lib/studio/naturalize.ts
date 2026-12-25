// naturalize.ts — decides whether a generated caption still reads like a
// machine wrote it (past what humanizeText's em-dash pass catches) and, if
// so, what must survive a rewrite untouched. Pure and unit-tested; the
// server wrapper that actually calls the model lives in naturalize.server.ts
// and is the only thing that imports this alongside "server-only" code.
//
// This is deliberately a quality *gate*, not a blanket rewrite: most
// generated captions never cross the threshold below and ship unchanged.

import { figuresIn } from "./brief-fit";
import { SEAMLESS, UNLOCK } from "./copy-qa";
import { foldDigits } from "./video/text";

/** Phrases and structures that read as generic AI marketing copy. */
const CLICHE_PATTERNS: { re: RegExp; label: string }[] = [
  {
    re: /\bin today'?s (?:fast-paced|digital|ever-evolving|competitive) \w+/i,
    label: "today's-world opener",
  },
  { re: UNLOCK, label: "unlock" },
  { re: /\belevate\b/i, label: "elevate" },
  { re: /\bunleash(?:ing)?\b/i, label: "unleash" },
  { re: /\bsupercharge\b/i, label: "supercharge" },
  { re: /\bgame[- ]chang(?:er|ing)\b/i, label: "game-changer" },
  { re: SEAMLESS, label: "seamless" },
  { re: /\bdive (?:in|into)\b/i, label: "dive into" },
  { re: /\bdelve into\b/i, label: "delve into" },
  { re: /\bit'?s (?:important|worth) (?:to note|noting)\b/i, label: "it's worth noting" },
  { re: /\bwhether you'?re[^.!?]* or\b/i, label: "whether-you're-or" },
  { re: /\btake your \w+ to the next level\b/i, label: "next level" },
  { re: /\blook no further\b/i, label: "look no further" },
  { re: /^\s*(?:furthermore|moreover)\b/im, label: "furthermore/moreover opener" },
  { re: /\bpicture this\b/i, label: "picture this" },
  { re: /\bimagine a world\b/i, label: "imagine a world" },
  { re: /\bnot just \w[^.!?]*,? it'?s\b/i, label: "not just X, it's Y" },
  { re: /\bboost your\b/i, label: "boost your" },
  { re: /\bmaximi[sz]e your\b/i, label: "maximize your" },
  { re: /\bin a world where\b/i, label: "in a world where" },
  { re: /\bat the end of the day\b/i, label: "at the end of the day" },
];

function countEmoji(text: string): number {
  const matches = text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/gu);
  return matches?.length ?? 0;
}

export type ClicheReport = { score: number; hits: string[] };

/** Higher = more machine-sounding. Not a probability, just a threshold signal. */
export function aiClicheScore(text: string): ClicheReport {
  const hits: string[] = [];
  for (const { re, label } of CLICHE_PATTERNS) if (re.test(text)) hits.push(label);
  let score = hits.length;
  if (countEmoji(text) > 3) {
    score += 1;
    hits.push("emoji-heavy");
  }
  if ((text.match(/!/g)?.length ?? 0) > 2) {
    score += 1;
    hits.push("exclamation-heavy");
  }
  return { score, hits };
}

/** Below this, a caption ships unchanged — most of them do. */
export const NATURALIZE_THRESHOLD = 2;

export function needsNaturalization(text: string): boolean {
  return !!text.trim() && aiClicheScore(text).score >= NATURALIZE_THRESHOLD;
}

const LINK_RE =
  /https?:\/\/[^\s)…]+|(?<![\w@.-])(?:[\w.+-]+@)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?![\w-])(?:\/[^\s)…]*)?/gi;
const MENTION_RE = /(?<![\w@])@[\w.]{2,}/g;
const HASHTAG_RE = /#[\p{L}\p{M}\p{N}_]+/gu;
// Sentence punctuation a match can trail into ("...sale, tag" / "...sale.").
const TRAILING_PUNCT_RE = /[,.!?;:'")\]،؟]+$/;
const CURRENCY = "[$€£¥₹]";
const PERCENT_AFTER = /^\s?(?:%|٪|per ?cent\b)/i;

/** Words that make an offer or a promise without a figure. */
const OFFER_RE =
  /(?<!feel )(?<!-)\bfree\b(?!-)|\bhalf[- ](?:price|off)\b|\bdiscount(?:s|ed)?\b|\bbogo\b|\bbuy one\b|\bon sale\b|\bmoney[- ]back\b|\bguaranteed?\b|\bgratis\b|\bdescuentos?\b|\bkostenlos\p{L}*|\brabatt\p{L}*|خصم|مجان(?:ا|\u064B|ي)|مفت|رعایت/giu;

/**
 * Facts a rewrite must not drop, alter or add: links (bare domains and email
 * addresses too), @mentions, #hashtags and numbers. A number is written one
 * way ("1,000" and "١٠٠٠" are "1000"), and a price or percentage also gives a
 * token with its sign, so "$20" never becomes "20%".
 */
export function extractProtectedTokens(text: string): string[] {
  const found = new Set<string>();
  let rest = text;
  // Links first, so the numbers and dots inside one are not read twice.
  for (const re of [LINK_RE, MENTION_RE, HASHTAG_RE]) {
    rest = rest.replace(re, (match) => {
      found.add(match.replace(TRAILING_PUNCT_RE, ""));
      return " ";
    });
  }
  rest = foldDigits(rest);
  for (const { value, start, end } of figuresIn(rest)) {
    found.add(value);
    if (PERCENT_AFTER.test(rest.slice(end))) found.add(`${value}%`);
    const sign =
      rest.slice(0, start).match(new RegExp(`(${CURRENCY})\\s?$`))?.[1] ??
      rest.slice(end).match(new RegExp(`^\\s?(${CURRENCY})`))?.[1];
    if (sign) found.add(`${sign}${value}`);
  }
  return [...found];
}

export type PreservationCheck = { ok: boolean; missing: string[]; added: string[] };

/**
 * The rewrite carries exactly the original's facts: every protected token is
 * still there, and no link, figure or offer is new. `alsoKnown` is text a new
 * token may come from (the hashtags the post already carries).
 */
export function checkPreservation(
  original: string,
  rewritten: string,
  alsoKnown = "",
): PreservationCheck {
  const before = extractProtectedTokens(original);
  const after = extractProtectedTokens(rewritten);
  const known = new Set([...before, ...extractProtectedTokens(alsoKnown)]);
  const offers = (text: string) => (text.match(OFFER_RE) ?? []).map((o) => o.toLowerCase());
  const offered = new Set(offers(original));
  const missing = before.filter((token) => !after.includes(token));
  const added = [
    ...after.filter((token) => !known.has(token)),
    ...offers(rewritten).filter((offer) => !offered.has(offer)),
  ];
  return { ok: !missing.length && !added.length, missing, added };
}

/**
 * A rewrite is only worth keeping if it actually reduced the cliché score,
 * still says something (isn't empty/degenerate), and didn't balloon in
 * length (a sign the model padded rather than rewrote).
 */
export function isBetterThanOriginal(original: string, rewritten: string): boolean {
  const trimmed = rewritten.trim();
  if (!trimmed || trimmed === original.trim()) return false;
  if (trimmed.length > original.length * 1.5 + 40) return false;
  return aiClicheScore(trimmed).score < aiClicheScore(original).score;
}
