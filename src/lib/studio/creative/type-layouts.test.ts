import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/brand-look/color";
import {
  MIN_CONTRAST,
  TYPE_LAYOUT_IDS,
  negativeSpaceNote,
  pickTypeLayout,
  planTypeLayout,
  scrimContrast,
  typeColours,
  typeColoursFromPalette,
  typePlanIssues,
  typeWordsOf,
  type TypeLayoutId,
  type TypeWords,
} from "./type-layouts";

const RATIOS = ["1:1", "4:5", "9:16", "16:9"];
const WORDS: TypeWords[] = [
  { headline: "Fresh roast, every Friday" },
  {
    headline: "The winter sale is here",
    support: "Every blend in the shop, this week only.",
    cta: "Shop the sale",
    badge: "30% off",
    brandName: "Northfield Coffee",
  },
  {
    headline: "A quieter morning ritual for people who start the day before the sun does",
    support:
      "Single-origin beans, roasted in small batches and sent the same day, so every cup tastes the way it should.",
    cta: "Order your first bag",
    brandName: "Northfield Coffee",
  },
];
const THEMES = [
  { bg: "#ffffff", ink: "#111111", accent: "#c8ff3d", accentInk: "#111111" },
  { bg: "#0b1d3a", ink: "#f5f0e6", accent: "#e8b04a", accentInk: "#0b1d3a" },
  // A brand pairing that doesn't read: the plan must correct it.
  { bg: "#f2c94c", ink: "#ffffff", accent: "#ffffff", accentInk: "#f7f7f7" },
];

describe("type layouts", () => {
  it("keeps the stored ids", () => {
    expect(TYPE_LAYOUT_IDS).toEqual([
      "top-band",
      "bottom-stack",
      "side-column",
      "corner-badge",
      "centre-monument",
    ]);
  });

  for (const layout of TYPE_LAYOUT_IDS)
    for (const ratio of RATIOS)
      it(`${layout} at ${ratio}: inside the safe area, readable, nothing overlaps`, () => {
        for (const words of WORDS)
          for (const theme of THEMES) {
            const plan = planTypeLayout({ layout, ratio, words, colours: typeColours(theme) });
            // Contrast holds whatever the geometry; a layout that can't hold
            // the headline says so and is never picked.
            const issues = typePlanIssues(plan);
            expect(issues.filter((i) => /contrast/.test(i))).toEqual([]);
            if (plan.fits) expect(issues, `${words.headline} ${theme.bg}`).toEqual([]);
          }
      });

  for (const ratio of RATIOS)
    it(`the picked layout always fits at ${ratio}`, () => {
      for (const words of WORDS)
        for (const category of [null, "promo-offer", "typographic", "luxury", "comparison"]) {
          const layout = pickTypeLayout({ words, ratio, category });
          // Nothing holds a long headline on a short wide frame: the words stay with the model.
          if (!layout) {
            expect(ratio === "16:9" && words.headline.length > 60).toBe(true);
            continue;
          }
          const plan = planTypeLayout({ layout, ratio, words, colours: typeColours(THEMES[1]) });
          expect(plan.fits, `${layout} ${words.headline}`).toBe(true);
          expect(typePlanIssues(plan)).toEqual([]);
        }
    });

  it("drops the brand name before the support line, and says so", () => {
    let seen = 0;
    for (const layout of TYPE_LAYOUT_IDS)
      for (const ratio of RATIOS) {
        const plan = planTypeLayout({
          layout,
          ratio,
          words: WORDS[2],
          colours: typeColours(THEMES[0]),
        });
        if (!plan.dropped.length) continue;
        seen++;
        expect(plan.dropped[0]).toBe("brandName");
      }
    expect(seen).toBeGreaterThan(0);
  });

  it("draws exactly the words it was given", () => {
    const plan = planTypeLayout({
      layout: "corner-badge",
      ratio: "1:1",
      words: WORDS[1],
      colours: typeColours(THEMES[0]),
    });
    expect(typeWordsOf(plan)).toEqual([
      "30% off",
      "Northfield Coffee",
      "The winter sale is here",
      "Every blend in the shop, this week only.",
      "Shop the sale",
    ]);
  });

  it("corrects brand colours that don't reach 4.5:1", () => {
    const c = typeColours(THEMES[2]);
    expect(contrastRatio(c.ink, c.panel)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(contrastRatio(c.accentInk, c.accent)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it("measures a scrim against the worst picture behind it", () => {
    expect(scrimContrast("#ffffff", "#000000", 1)).toBeCloseTo(21, 0);
    expect(scrimContrast("#ffffff", "#000000", 0.2)).toBeLessThan(MIN_CONTRAST);
  });

  it("picks a badge layout for a price and avoids the last two layouts", () => {
    expect(pickTypeLayout({ words: WORDS[1], ratio: "1:1", category: "promo-offer" })).toBe(
      "corner-badge",
    );
    const next = pickTypeLayout({
      words: WORDS[1],
      ratio: "1:1",
      category: "promo-offer",
      recent: ["corner-badge", "bottom-stack"],
    });
    expect(["corner-badge", "bottom-stack"]).not.toContain(next);
  });

  it("never picks a side column for a Story or a badge without a price", () => {
    const story = pickTypeLayout({ words: WORDS[0], ratio: "9:16", category: "comparison" });
    expect(story).not.toBe("side-column");
    expect(pickTypeLayout({ words: WORDS[0], ratio: "1:1" })).not.toBe("corner-badge");
  });

  it("makes readable colours from any brand palette", () => {
    for (const palette of [
      ["#c8ff3d", "#111111", "#ffffff"],
      ["#f2c94c"],
      ["#ff6b6b", "#ffe66d", "#4ecdc4"],
      [],
    ]) {
      const c = typeColoursFromPalette(palette);
      expect(contrastRatio(c.ink, c.panel)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(contrastRatio(c.accentInk, c.accent)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it("tells the image model to leave the space and draw no words", () => {
    for (const id of TYPE_LAYOUT_IDS as readonly TypeLayoutId[])
      expect(negativeSpaceNote(id, "1:1")).toMatch(/no words, letters, numbers/);
  });
});
