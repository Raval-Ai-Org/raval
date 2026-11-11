import { describe, expect, it } from "vitest";
import { ARCHETYPES } from "@/lib/studio/art-direction";
import { AD_FORMATS } from "@/lib/studio/ad-formats";
import { STAGINGS } from "@/lib/studio/product-hero/stagings";
import { LIGHT_MOODS } from "@/lib/studio/product-hero/variety";
import { VIDEO_KIND_IDS } from "@/lib/studio/video/kinds";
import {
  CREATIVE_CATEGORIES,
  CREATIVE_CATEGORY_IDS,
  MIN_DIFFERENT_AXES,
  RECIPES,
  categoriesFor,
  directCreative,
  directionBrief,
  directionLines,
  identityLine,
  parseDirection,
  pickCategory,
  understandProduct,
  type CreativeDirection,
  type CreativeSurface,
  type DirectorInput,
} from "./index";

const serum = understandProduct({ name: "Vitamin C Serum", category: "Skincare" });
const app = understandProduct({ name: "Ledger", category: "Accounting software" });

const base = (over: Partial<DirectorInput> = {}): DirectorInput => ({
  surface: "post",
  brief: "Show our serum",
  product: serum,
  seed: "seed-1",
  ...over,
});

const axes = ["layout", "light", "camera", "set", "grade"] as const;
const differs = (a: CreativeDirection, b: CreativeDirection) =>
  axes.filter((x) => a[x] !== b[x]).length;

describe("the library", () => {
  it("names only layouts, formats, stagings, recipes and kinds that exist", () => {
    const archetypes = new Set(ARCHETYPES.map((a) => a.id));
    const formats = new Set(AD_FORMATS.map((f) => f.id));
    const stagings = new Set(STAGINGS.map((s) => s.id));
    const kinds = new Set(VIDEO_KIND_IDS);
    for (const c of CREATIVE_CATEGORIES) {
      for (const id of c.layouts.post) expect(archetypes.has(id), `${c.id} post ${id}`).toBe(true);
      for (const id of c.layouts.ad) expect(formats.has(id), `${c.id} ad ${id}`).toBe(true);
      for (const id of c.layouts.hero) expect(stagings.has(id), `${c.id} hero ${id}`).toBe(true);
      for (const id of c.layouts.video) expect(kinds.has(id), `${c.id} video ${id}`).toBe(true);
      for (const axis of ["light", "camera", "set", "grade", "move"] as const)
        for (const id of c[axis])
          expect(
            RECIPES[axis].some((r) => r.id === id),
            `${c.id} ${axis} ${id}`,
          ).toBe(true);
    }
  });

  it("keeps ids unique and dot-free (they are joined into a direction id)", () => {
    for (const list of Object.values(RECIPES)) {
      const ids = list.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).not.toContain(".");
    }
    expect(new Set(CREATIVE_CATEGORY_IDS).size).toBe(CREATIVE_CATEGORY_IDS.length);
    expect(CREATIVE_CATEGORIES.map((c) => c.id)).toEqual([...CREATIVE_CATEGORY_IDS]);
  });

  it("shares the hero poster's light ids, so a poster can take the director's light", () => {
    const lights = new Set(RECIPES.light.map((r) => r.id));
    for (const mood of LIGHT_MOODS) expect(lights.has(mood.id)).toBe(true);
  });

  it("never offers a designed-ad layout that would redraw a product (ADR-0035)", () => {
    for (const c of CREATIVE_CATEGORIES) {
      const plan = directCreative(base({ surface: "ad", chosenCategory: c.id, product: serum }));
      for (const d of plan.directions)
        expect(AD_FORMATS.find((f) => f.id === d.layout)?.needsProduct ?? false).toBe(false);
    }
  });
});

describe("understandProduct", () => {
  it("reads the type and what must not change", () => {
    expect(serum?.type).toBe("bottle");
    expect(serum?.physical).toBe(true);
    expect(serum?.keep.join(" ")).toMatch(/label/);
    expect(app?.type).toBe("software");
    expect(app?.physical).toBe(false);
    expect(
      understandProduct({ name: "Ceramic mug", description: "You can drink anything" })?.type,
    ).not.toBe("can");
    expect(understandProduct({ name: "" })).toBeNull();
  });

  it("writes an identity line only for a physical product", () => {
    expect(identityLine("Serum", serum)).toMatch(/must look exactly like its photo/);
    expect(identityLine("Ledger", app)).toBe("");
  });
});

describe("pickCategory", () => {
  it("lets the person's choice win when it fits", () => {
    expect(pickCategory(base({ chosenCategory: "luxury" })).id).toBe("luxury");
  });

  it("refuses a choice that can't be made for this product", () => {
    const picked = pickCategory(base({ chosenCategory: "product-in-hand", product: app }));
    expect(picked.id).not.toBe("product-in-hand");
  });

  it("reads the deliverable, then the brief, then the objective", () => {
    expect(pickCategory(base({ deliverable: "promo-offer" })).id).toBe("promo-offer");
    expect(pickCategory(base({ brief: "30% off this weekend" })).id).toBe("promo-offer");
    expect(pickCategory(base({ brief: "Our serum vs the usual drugstore one" })).id).toBe(
      "comparison",
    );
    expect(pickCategory(base({ brief: "Eid gifting" })).id).toBe("seasonal");
    expect(pickCategory(base({ brief: "a calm everyday post", objective: "awareness" })).id).toBe(
      "cinematic-campaign",
    );
  });

  it("does not take a category from ordinary words", () => {
    expect(pickCategory(base({ brief: "Our new simple routine, we offer it daily" })).reason).toBe(
      "default",
    );
  });

  it("rotates the default so the feed doesn't repeat", () => {
    const first = pickCategory(base({ brief: "a post" })).id;
    const next = pickCategory(
      base({ brief: "a post", recent: [{ category: first }, { category: first }] }),
    ).id;
    expect(next).not.toBe(first);
  });

  it("keeps physical-only categories away from software", () => {
    for (const surface of ["post", "ad", "hero", "video"] as CreativeSurface[]) {
      const ids = categoriesFor(surface, app).map((c) => c.id);
      expect(ids).not.toContain("ecommerce-packshot");
      expect(ids).not.toContain("product-in-hand");
    }
    expect(categoriesFor("hero", serum).map((c) => c.id)).not.toContain("product-in-hand");
  });
});

describe("directCreative", () => {
  const cases: DirectorInput[] = [];
  for (const surface of ["post", "ad", "hero", "video"] as CreativeSurface[])
    for (const c of CREATIVE_CATEGORY_IDS)
      for (const product of [serum, app, null])
        cases.push(base({ surface, chosenCategory: c, product, seed: `${surface}:${c}` }));

  it("offers three directions that differ on at least three axes, wherever the category allows", () => {
    let strict = 0;
    for (const input of cases) {
      const plan = directCreative(input);
      expect(plan.directions.length).toBeGreaterThanOrEqual(1);
      expect(plan.directions.length).toBeLessThanOrEqual(3);
      const [a, b, c] = plan.directions;
      if (
        b &&
        c &&
        differs(a, b) >= MIN_DIFFERENT_AXES &&
        differs(a, c) >= MIN_DIFFERENT_AXES &&
        differs(b, c) >= MIN_DIFFERENT_AXES
      )
        strict++;
      for (const d of plan.directions) {
        expect(parseDirection(d.id, input.surface, input)?.id).toBe(d.id);
      }
    }
    // Every category with a physical product gets three properly different directions.
    const physical = cases.filter((c) => c.product === serum);
    const physicalStrict = physical.filter((input) => {
      const [a, b, c] = directCreative(input).directions;
      return b && c && differs(a, b) >= 3 && differs(a, c) >= 3 && differs(b, c) >= 3;
    }).length;
    expect(physicalStrict).toBe(physical.length);
    expect(strict).toBeGreaterThan(cases.length * 0.8);
  });

  it("is deterministic for the same inputs", () => {
    expect(directCreative(base())).toEqual(directCreative(base()));
  });

  it("keeps a direction the person chose and puts it first", () => {
    const offered = directCreative(base({ chosenCategory: "luxury" })).directions[2];
    const plan = directCreative(base({ chosenCategory: "luxury", chosenDirection: offered.id }));
    expect(plan.chosen.id).toBe(offered.id);
    expect(plan.directions[0].id).toBe(offered.id);
  });

  it("ignores a forged or out-of-date direction", () => {
    const plan = directCreative(
      base({ chosenDirection: "luxury.hero-world.no-such-light.eye-85.stone-slab.rich-deep" }),
    );
    expect(plan.reason).not.toBe("chosen-direction");
    expect(parseDirection("x".repeat(300), "post")).toBeNull();
  });

  it("keeps off the brand's last direction", () => {
    const first = directCreative(base());
    const next = directCreative(
      base({ recent: [{ category: first.category, direction: first.chosen.id }] }),
    );
    expect(next.chosen.id).not.toBe(first.chosen.id);
    expect(differs(next.chosen, first.chosen)).toBeGreaterThanOrEqual(2);
  });

  it("draws an offer's words by code and lettering made of material as art", () => {
    expect(directCreative(base({ chosenCategory: "promo-offer" })).textMode).toBe("code");
    const art = directCreative(base({ chosenCategory: "typographic", seed: "a" }));
    const lettering = art.directions.find((d) => d.layout === "material-lettering");
    if (lettering)
      expect(
        directCreative(base({ chosenCategory: "typographic", chosenDirection: lettering.id }))
          .textMode,
      ).toBe("art");
  });

  it("gives a video direction a camera move and the writers a short brief", () => {
    const plan = directCreative(base({ surface: "video", chosenCategory: "luxury" }));
    expect(plan.chosen.move).toBeTruthy();
    expect(directionBrief(plan)).toMatch(/Main camera move/);
    const lines = directionLines(directCreative(base()));
    expect(lines[0]).toMatch(/^CREATIVE DIRECTION/);
    expect(lines.join("\n").length).toBeLessThan(1600);
  });
});
