// The place pages (/locations). Google removes "doorway pages": many pages that say the same thing with another city
// name. These checks keep every page written for its own place, and its facts and links whole.
import { describe, expect, it, vi } from "vitest";
import {
  PLACES,
  ideasByPlace,
  nearbyPlaces,
  placeAnswer,
  placeFaqs,
  placeLanguages,
  placeTitle,
  placesIn,
} from "@/marketing/lib/locations";
import { SITE_LANGUAGES } from "@/marketing/lib/languages";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/marketing/lib/llms";
import { MARKETS, marketBySlug, marketDescription } from "@/marketing/lib/markets";
import { industryBySlug } from "@/marketing/lib/solutions";
import sitemap from "@/marketing/sitemap";

vi.mock("@/marketing/lib/blog", () => ({ getPosts: async () => [] }));

type P = (typeof PLACES)[number];
/** Everything on the page that was written for this place alone. */
const own = (p: P) =>
  [p.lede, p.intro, ...p.areas.flat(), ...p.year.flat().map(String), ...p.trades.map((t) => t[1])]
    .concat(p.asks, p.faq.flat())
    .join(" ");
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
/** Runs of five words, the usual way to measure copied text. */
const shingles = (s: string) => {
  const w = words(s);
  return new Set(w.slice(4).map((_, n) => w.slice(n, n + 5).join(" ")));
};

describe("the pages for each city and region", () => {
  it("has at least 60 places, each with its own address, title and snippet", () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(60);
    for (const values of [
      PLACES.map((p) => p.slug),
      PLACES.map(placeTitle),
      PLACES.map((p) => p.lede),
    ])
      expect(new Set(values).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(p.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(p.lede.length, p.slug).toBeLessThanOrEqual(160);
      expect(p.lede.length, p.slug).toBeGreaterThanOrEqual(80);
      expect(`${placeTitle(p)} | Mellox AI`.length, p.slug).toBeLessThanOrEqual(65);
    }
  });

  it("says something different on every page", () => {
    const seen = new Map<string, string>();
    for (const p of PLACES) {
      const text = own(p);
      expect(words(text).length, p.slug).toBeGreaterThanOrEqual(250);
      const mine = shingles(text);
      const shared = [...mine].filter((s) => seen.has(s) && seen.get(s) !== p.slug);
      expect(
        shared.length / mine.size,
        `${p.slug} repeats: ${shared.slice(0, 4).join(" | ")}`,
      ).toBeLessThan(0.03);
      for (const s of mine) seen.set(s, p.slug);
    }
  });

  it("links only to pages that exist and lists real languages, months and places", () => {
    const languages = new Set(SITE_LANGUAGES.map((l) => l.label));
    for (const p of PLACES) {
      expect(marketBySlug(p.country), p.slug).toBeTruthy();
      for (const [industry] of p.trades)
        expect(industryBySlug(industry), `${p.slug}: ${industry}`).toBeTruthy();
      for (const l of placeLanguages(p)) expect(languages.has(l), `${p.slug}: ${l}`).toBe(true);
      const months = p.year.map(([m]) => m).filter(Boolean);
      expect(
        months.every((m) => m >= 1 && m <= 12),
        p.slug,
      ).toBe(true);
      expect(months, `${p.slug}: the year is in order`).toEqual([...months].sort((a, b) => a - b));
      expect(p.areas.length).toBeGreaterThanOrEqual(4);
      expect(p.year.length).toBeGreaterThanOrEqual(5);
      expect(nearbyPlaces(p).length).toBeGreaterThan(1);
      expect(nearbyPlaces(p)).not.toContain(p);
    }
    for (const m of MARKETS)
      for (const l of m.languages) expect(languages.has(l), `${m.slug}: ${l}`).toBe(true);
    expect(placesIn("australia").length).toBeGreaterThan(3);
    expect(ideasByPlace("cafes").length).toBeGreaterThan(3);
  });

  it("never pretends to be a local office, promises a ranking or uses a long dash", () => {
    for (const p of PLACES) {
      const faqs = placeFaqs(p);
      expect(faqs.length).toBeGreaterThanOrEqual(4);
      const all = [own(p), placeAnswer(p), ...faqs.flatMap((f) => [f.q, f.a])].join(" ");
      expect(all, p.slug).not.toMatch(
        /[—–]|undefined|\bour \w+ office\b|\bguaranteed\b|#1\b|number one/i,
      );
      expect(all).toContain("No tool can promise");
      if (p.slug !== "lahore") expect(all).toContain(`no office in ${p.name}`);
    }
  });

  it("gives every rule an official-looking https source", () => {
    for (const r of [...MARKETS.map((m) => m.rule), ...PLACES.map((p) => p.rule)])
      if (r) {
        expect(r.href).toMatch(/^https:\/\//);
        expect(r.source.length).toBeGreaterThan(3);
      }
    for (const m of MARKETS) expect(marketDescription(m).length, m.slug).toBeLessThanOrEqual(160);
  });

  it("lists every place in the sitemap once and in both llms files", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    const short = buildLlmsTxt([]);
    const full = buildLlmsFullTxt([]);
    expect(new Set(urls).size).toBe(urls.length);
    for (const path of ["/locations", ...PLACES.map((p) => `/locations/${p.slug}`)]) {
      expect(urls.filter((u) => u.endsWith(path))).toHaveLength(1);
      expect(short).toContain(path);
    }
    for (const p of PLACES) expect(full).toContain(p.intro);
  });
});
