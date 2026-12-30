import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brandPictures, PICTURE_CARDS, poolFor, type OwnPicture } from "./brand-pictures";

const base = { workspaceId: "ws-1", day: "2026-12-24", facts: {} };
const posts = (n: number): OwnPicture[] =>
  Array.from({ length: n }, (_, i) => ({ url: `https://x.test/p${i}`, from: "post" }));
const onScreen = (p: ReturnType<typeof brandPictures>) => [
  ...PICTURE_CARDS.map((c) => p.cards[c].src),
];

describe("poolFor", () => {
  it.each([
    ["Burger restaurant", "food"],
    ["Coffee roastery", "sweets"],
    ["Skincare", "beauty"],
    ["Construction company", "build"],
    ["Online school", "learn"],
    ["Fintech", "money"],
    ["B2B SaaS software", "tech"],
    ["Travel agency", "travel"],
  ])("%s → %s", (industry, pool) => expect(poolFor({ industry })).toBe(pool));
  it("says nothing when nothing is known", () => expect(poolFor({})).toBeNull());
});

describe("brandPictures", () => {
  it("shows the brand's own posts and products before any example", () => {
    const own: OwnPicture[] = [...posts(12), { url: "https://x.test/shoe", from: "product" }];
    const p = brandPictures({ ...base, facts: { industry: "Shoes" }, own });
    expect(onScreen(p).every((s) => s.startsWith("https://x.test/"))).toBe(true);
    expect(p.cards.product.src).toBe("https://x.test/shoe");
    expect(p.ideas[0]).toMatchObject({ src: "https://x.test/shoe", from: "product" });
  });

  it("never shows a construction firm a burger", () => {
    const p = brandPictures({ ...base, facts: { industry: "Construction" } });
    expect(JSON.stringify(p)).not.toContain("burger");
    // Idea cards only borrow filmed scenes, never another brand's finished post.
    expect(p.ideas.length).toBeGreaterThan(0);
    expect(p.ideas.every((i) => i.from === "scene" && i.src.startsWith("/ugc-formats/"))).toBe(
      true,
    );
  });

  it("does not repeat a picture while others are left", () => {
    const shown = onScreen(brandPictures({ ...base, own: posts(11) }));
    expect(new Set(shown).size).toBe(shown.length);
  });

  it("a brand with one post spreads it once and fills up with examples", () => {
    const p = brandPictures({ ...base, facts: { industry: "Skincare" }, own: posts(1) });
    expect(onScreen(p).filter((s) => s === "https://x.test/p0")).toHaveLength(1);
    expect(p.ideas.filter((i) => i.from === "post")).toHaveLength(1);
  });

  it("changes from day to day, and is steady within one", () => {
    const facts = { industry: "Skincare" };
    const today = brandPictures({ ...base, facts });
    expect(brandPictures({ ...base, facts })).toEqual(today);
    const tomorrow = brandPictures({ ...base, facts, day: "2026-12-25" });
    expect(tomorrow.cards.post.src).not.toBe(today.cards.post.src);
  });

  it("only names files that exist", () => {
    const named = new Set<string>();
    const industries = [
      "",
      "Restaurant",
      "Coffee",
      "Skincare",
      "Fashion",
      "Construction",
      "School",
      "Gym",
      "Finance",
      "Software",
      "Travel",
      "Law firm",
    ];
    for (const industry of industries)
      for (let d = 10; d < 25; d++) {
        const p = brandPictures({ ...base, facts: { industry }, day: `2026-12-${d}` });
        for (const src of [
          ...p.ideas.map((s) => s.src),
          ...Object.values(p.cards).map((c) => c.src),
        ])
          named.add(src);
      }
    for (const src of named) expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
  });
});
