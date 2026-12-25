// reply.ts — the rules every reply draft follows. Pure.
//
// The model writes a draft (route community.reply); this decides what the
// person is shown:
//   * a sentence with a figure the brand never gave is left out;
//   * links other than the brand's own site are removed;
//   * a reply that names the brand says the writer works there;
//   * it fits the community (Quora answers can be longer than a Reddit comment).
// Mellox never posts it. The person copies it and posts it themselves.
import { withoutUnknownFacts } from "@/lib/autopilot/brief";
import { foldDigits } from "@/lib/studio/video/text";
import type { CommunitySource } from "./contracts";
import { mentions } from "./signals";

export const MAX_REPLY_CHARS: Record<CommunitySource, number> = {
  reddit: 1_400,
  quora: 2_400,
  hackernews: 1_200,
  stackexchange: 2_400,
};

/** Phrases that already tell readers who wrote it. */
const DISCLOSURE_RE =
  /\b(i|we)\s+(work|am|are)\s+(at|on|for|with)\b|\b(full\s+)?disclosure\b|\b(i'm|i am)\s+(the\s+)?(founder|co-?founder|owner|part of)\b|\bour (team|company|product)\b/i;

export function disclosureLine(brandName: string): string {
  return `Full disclosure: I work at ${brandName}.`;
}

/** Every digit, in any script, as 0-9: the shared folds first, then the rest by their block of ten. */
function plainDigits(text: string): string {
  return foldDigits(text.normalize("NFKC"))
    .replace(/٪/g, "%")
    .replace(/(?!\d)\p{Nd}/gu, (digit) => {
      const code = digit.codePointAt(0) ?? 0;
      let value = 0;
      while (value < 9 && /\p{Nd}/u.test(String.fromCodePoint(code - value - 1))) value += 1;
      return String(value);
    });
}

/** Every figure in a sentence ("40", "3x", "20%", "$12", "۵۰۰۰") — numerals only. */
export function figuresIn(text: string): string[] {
  return (plainDigits(text).match(/\d[\d,.]*\s*(%|x\b)?/gi) ?? [])
    .map((f) => f.replace(/[\s,]/g, "").replace(/\.+$/, "").toLowerCase())
    .filter((f) => /\d/.test(f));
}

/** A sentence is grounded when each of its figures appears in the facts. */
export function figuresKnown(sentence: string, facts: string): boolean {
  const known = new Set(figuresIn(facts));
  return figuresIn(sentence).every((f) => known.has(f) || known.has(f.replace(/[%x]$/, "")));
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function isOwnHost(host: string, allowedHosts: readonly string[]): boolean {
  return allowedHosts
    .map((h) => h.toLowerCase().replace(/^www\./, ""))
    .filter(Boolean)
    .some((a) => host === a || host.endsWith(`.${a}`));
}

/** Remove links that aren't the brand's own site (or the thread itself). */
export function keepOwnLinks(text: string, allowedHosts: readonly string[]): string {
  return text.replace(/https?:\/\/[^\s)\]]+/gi, (url) =>
    isOwnHost(hostOf(url), allowedHosts) ? url : "",
  );
}

/**
 * An address written without http ("evil.com/deal", "hi@evil.com"). An @name
 * with a dot in it ("@sara.khan") is a person, not an address.
 */
const BARE_LINK =
  /(?<![\p{L}\p{N}\p{M}@._-])(?:[\p{L}\p{N}._%+-]+@)?((?:[\p{L}\p{N}\p{M}_-]+\.)+(?:xn--[a-z0-9-]+|\p{L}[\p{L}\p{M}]+))(?::\d+)?(?:[/?#][^\s)\]]*)?/giu;

const tidyLink = (link: string) => link.toLowerCase().replace(/[.,!?;:'"]+$/, "");

/**
 * Links that aren't the brand's own, with or without http, for a reply nobody
 * reads before it goes out. `trusted` is the team's own text: an address
 * written there (their booking page, their Gmail) may be repeated. What looks
 * like a missing space ("Thanks.We") keeps its words but still counts, so a
 * person checks it.
 */
export function withoutForeignLinks(
  text: string,
  allowedHosts: readonly string[],
  trusted = "",
): { text: string; foreign: number } {
  let foreign = 0;
  const known = new Set([...trusted.matchAll(BARE_LINK)].map((m) => tidyLink(m[0])));
  const own = text.replace(/https?:\/\/[^\s)\]]+/gi, (url) => {
    if (isOwnHost(hostOf(url), allowedHosts)) return url;
    foreign += 1;
    return "";
  });
  const out = own.replace(BARE_LINK, (link, host: string) => {
    if (isOwnHost(host.toLowerCase().replace(/^www\./, ""), allowedHosts)) return link;
    if (known.has(tidyLink(link))) return link;
    foreign += 1;
    return link === host && /\.\p{Lu}\p{Ll}+$/u.test(host) ? link : "";
  });
  return { text: out, foreign };
}

const PARA = "\n\n";

export type FinishedReply = { text: string; disclosed: boolean; removed: number };

export function finishReply(
  draft: string,
  opts: {
    brandName: string;
    brandDomain: string | null;
    source: CommunitySource;
    /** Everything the brand has said about itself (DNA, products, the thread). */
    facts: string;
  },
): FinishedReply {
  const cleaned = keepOwnLinks(
    draft
      .replace(/\r/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .trim(),
    opts.brandDomain ? [opts.brandDomain] : [],
  );
  // Sentence by sentence, keeping paragraph breaks.
  let removed = 0;
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => {
      const kept = withoutUnknownFacts(p, (s) => figuresKnown(s, opts.facts));
      removed += kept.removed;
      return kept.text.replace(/\s{2,}/g, " ").trim();
    })
    .filter(Boolean);
  let text = paragraphs.join("\n\n");

  const named =
    mentions(text, opts.brandName) ||
    (!!opts.brandDomain && text.toLowerCase().includes(opts.brandDomain.toLowerCase()));
  const line = disclosureLine(opts.brandName);
  const room = MAX_REPLY_CHARS[opts.source] - (named ? line.length + 2 : 0);
  if (text.length > room) {
    const cut = text.slice(0, room);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("\n"));
    text = (end > room / 2 ? cut.slice(0, end + 1) : cut).trim();
  }
  if (named && !DISCLOSURE_RE.test(text)) text = [text, line].join(PARA);
  const disclosed = named;
  return { text: text.trim(), disclosed, removed };
}

/** True when the draft already says who wrote it. Exported for tests. */
export function hasDisclosure(text: string): boolean {
  return DISCLOSURE_RE.test(text);
}
