import { describe, expect, it } from "vitest";
import { composerDirection, composerSurface, describeDirection } from "./composer";
import { MIN_DIFFERENT_AXES, parseDirection } from "./director";
import type { StudioControls } from "../jobs";

const base: StudioControls = { platforms: [] };
const bottle = {
  name: "Fernleaf Night Serum",
  category: "Skincare",
  description: "A 30 ml glass dropper bottle of night serum.",
  benefits: [],
};

describe("the composer's Direction panel", () => {
  it("is offered where the runner directs a piece, and nowhere else", () => {
    expect(composerSurface("ad", base)).toBe("ad");
    expect(composerSurface("image", base)).toBe("post");
    expect(composerSurface("image", { ...base, referenceMode: "hero" })).toBe("hero");
    expect(composerSurface("video", base)).toBe("video");
    expect(composerSurface("video", { ...base, videoKind: "motion-post" })).toBeNull();
    expect(composerSurface("video", { ...base, videoMode: "site" })).toBeNull();
    expect(composerSurface("carousel", base)).toBeNull();
    expect(composerSurface("article", base)).toBeNull();
    expect(
      composerSurface("image", { ...base, referenceMode: "preserve", referenceAssetIds: ["a"] }),
    ).toBeNull();
  });

  it("offers three directions that differ, and the same ones for the same session", () => {
    const args = {
      type: "image" as const,
      controls: base,
      brief: "Our night serum",
      product: bottle,
      seed: "session-1",
    };
    const a = composerDirection(args)!;
    const b = composerDirection(args)!;
    expect(a.plan.directions.map((d) => d.id)).toEqual(b.plan.directions.map((d) => d.id));
    expect(a.plan.directions).toHaveLength(3);
    const [x, y] = a.plan.directions;
    const differ = (["layout", "light", "camera", "set", "grade"] as const).filter(
      (k) => x[k] !== y[k],
    ).length;
    expect(differ).toBeGreaterThanOrEqual(MIN_DIFFERENT_AXES);
    expect(a.categories.some((c) => c.id === "premium-product")).toBe(true);
  });

  it("keeps a picked category and direction, and the server reads the same pick", () => {
    const first = composerDirection({
      type: "image",
      controls: { ...base, creativeCategory: "minimalist" },
      brief: "Our night serum",
      product: bottle,
      seed: "s",
    })!;
    expect(first.plan.category).toBe("minimalist");
    const pick = first.plan.directions[1];
    const again = composerDirection({
      type: "image",
      controls: { ...base, creativeCategory: pick.category, creativeDirection: pick.id },
      brief: "Our night serum",
      product: bottle,
      seed: "s",
    })!;
    expect(again.plan.chosen.id).toBe(pick.id);
    // Picking a card never reorders the cards.
    expect(again.plan.directions.map((d) => d.id)).toEqual(first.plan.directions.map((d) => d.id));
    expect(parseDirection(pick.id, "post", { product: null, sellsPhysical: true })?.id).toBe(
      pick.id,
    );
  });

  it("offers product kinds to a brand with a catalogue, as the server does", () => {
    const args = {
      type: "image" as const,
      controls: { ...base, creativeCategory: "premium-product" },
      brief: "A new picture",
      product: null,
      seed: "s",
    };
    const without = composerDirection(args)!;
    expect(without.categories.some((c) => c.id === "premium-product")).toBe(false);
    expect(without.plan.category).not.toBe("premium-product");
    const withCatalogue = composerDirection({ ...args, sellsPhysical: true })!;
    expect(withCatalogue.categories.some((c) => c.id === "premium-product")).toBe(true);
    expect(withCatalogue.plan.category).toBe("premium-product");
  });

  it("names a stored direction in plain words, and nothing for an unknown one", () => {
    const plan = composerDirection({
      type: "ad",
      controls: base,
      brief: "Spring sale",
      product: null,
      seed: "s",
    })!.plan;
    const used = describeDirection({
      surface: "ad",
      category: plan.chosen.category,
      direction: plan.chosen.id,
    });
    expect(used?.label).toMatch(/^Direction: /);
    expect(used?.label).toContain(" · ");
    expect(used?.detail ?? "").not.toContain(" · ");
    expect(describeDirection({ surface: "ad", category: "nope", direction: "x" })).toBeNull();
    expect(describeDirection(undefined)).toBeNull();
  });
});
