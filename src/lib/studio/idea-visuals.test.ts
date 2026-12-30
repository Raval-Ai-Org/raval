import { describe, expect, it } from "vitest";
import { comingUp } from "./moments";
import {
  IDEA_LAYOUTS,
  layoutsFor,
  planIdeaVisuals,
  starterIdeas,
  type IdeaPicture,
} from "./idea-visuals";

const moments = comingUp(new Date("2026-12-01"), { count: 2 });
const starters = starterIdeas({
  brandName: "Acme Coffee",
  products: ["Cold brew", "House blend"],
  comingUp: moments,
});
const cup: IdeaPicture = { src: "/cup.jpg", from: "product", name: "Cold Brew" };

describe("idea visuals", () => {
  it("has ideas for any brand at once, without inventing a fact", () => {
    expect(starterIdeas({}).length).toBeGreaterThanOrEqual(5);
    expect(new Set(starters.map((i) => i.id)).size).toBe(starters.length);
    expect(starters[0].title).toBe("A closer look at Cold brew");
    expect(starters.every((i) => !/\d+%|\$/.test(i.title + i.brief))).toBe(true);
  });

  it("gives neighbours different layouts", () => {
    const plans = [...planIdeaVisuals(starters, []).values()];
    expect(plans).toHaveLength(starters.length);
    plans.forEach((p, i) => {
      expect(IDEA_LAYOUTS).toContain(p.layout);
      expect(plans[i + 1]?.layout).not.toBe(p.layout);
      expect(p.picture).toBeUndefined();
    });
  });

  it("puts a product's photo only on the idea that names it", () => {
    const plans = planIdeaVisuals(starters, [cup]);
    const on = starters.filter((i) => plans.get(i.id)?.picture);
    expect(on.map((i) => i.title)).toEqual(["A closer look at Cold brew"]);
  });

  it("never lets a stock scene stand in for a product", () => {
    const scenes = [1, 2, 3, 4, 5, 6].map((i): IdeaPicture => ({ src: `/s${i}`, from: "scene" }));
    const plans = planIdeaVisuals(starters, scenes);
    const on = starters.filter((i) => plans.get(i.id)?.picture);
    expect(on.length).toBeGreaterThan(1);
    expect(on.every((i) => i.id.startsWith("starter:any:"))).toBe(true);
  });

  it("keeps a card as it is when more ideas join", () => {
    const first = planIdeaVisuals(starters.slice(0, 3), [cup]);
    const more = planIdeaVisuals([starters[5], ...starters], [cup], first);
    for (const [id, plan] of first) expect(more.get(id)).toEqual(plan);
  });

  it("picks the layout from what the idea is", () => {
    const base = { id: "a", type: "image" as const, source: "pillar" as const };
    expect(layoutsFor({ ...base, title: "Is oat milk better?" })[0]).toBe("chat");
    expect(layoutsFor({ ...base, title: "Eid", source: "season", date: "2026-12-30" })[0]).toBe(
      "calendar",
    );
    expect(layoutsFor({ ...base, title: "Beans", type: "article" })[0]).toBe("page");
    expect(layoutsFor({ ...base, title: "Five ways to brew" })[0]).toBe("list");
  });
});
