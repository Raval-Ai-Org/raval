import { describe, expect, it } from "vitest";
import { AD_OBJECTIVE_IDS } from "../ad-objectives";
import { adLeverLine, getAdLever, LEVER_IDS, pickAdLevers, type LeverId } from "./ad-levers";

const offered = (facts: string) =>
  new Set(
    AD_OBJECTIVE_IDS.flatMap((objective) =>
      Array.from({ length: 40 }, (_, i) =>
        pickAdLevers({ objective, facts, seed: `${i}` }).map((l) => l.id),
      ).flat(),
    ),
  );

describe("ad levers", () => {
  it("offers nothing the facts don't carry", () => {
    for (const facts of [
      "We are a friendly bakery that loves its customers and their reviews.",
      "No guarantee. Non-refundable. We want to reach 500 customers. Never invent a 5-star review.",
      "Leave us a review! Open 24/7. Not certified.",
    ]) {
      expect([...offered(facts)]).toEqual([]);
    }
  });

  it.each<[LeverId, string]>([
    ["social-proof", "Rated 4.9/5 by our guests"],
    ["social-proof", "Over 1,200 happy customers"],
    ["risk-reversal", "30-day money-back guarantee"],
    ["specificity", "Roasted within 48 hours"],
    ["authority", "Family bakery since 1998"],
    ["loss-framing", "A dripping tap wastes water"],
    ["price-anchoring", "Now $40, was $60"],
    ["plain-price", "Haircut £25"],
    ["deadline", "Offer ends Friday"],
    ["limited-supply", "Only 8 seats left"],
    ["ease", "Set up in 5 minutes, no credit card"],
    ["free-first-step", "Free quote for every roof"],
    ["origin", "Family-run and small-batch"],
  ])("offers %s on real evidence", (id, facts) => {
    expect(offered(facts).has(id)).toBe(true);
  });

  it("gives at most two, never two pressures, in a whole short line", () => {
    const facts =
      "Rated 4.9/5. Money-back guarantee. Was $60 now $40. Ends Friday. Only 8 seats left. " +
      "Leaks waste water. Free quote. Takes 5 minutes. Certified since 2001. Family-run.";
    const count = (ids: string[], group: string[]) => ids.filter((x) => group.includes(x)).length;
    for (const objective of AD_OBJECTIVE_IDS) {
      for (let i = 0; i < 40; i++) {
        const ids: string[] = pickAdLevers({ objective, facts, seed: `${i}` }).map((l) => l.id);
        expect(ids).toHaveLength(2);
        expect(count(ids, ["deadline", "limited-supply", "loss-framing"])).toBeLessThan(2);
        expect(count(ids, ["price-anchoring", "plain-price"])).toBeLessThan(2);
      }
    }
    const longest = LEVER_IDS.map((id) => getAdLever(id)!)
      .sort((a, b) => b.line.length - a.line.length)
      .slice(0, 2);
    expect(adLeverLine(longest).length).toBeLessThanOrEqual(300);
    expect(adLeverLine(longest).endsWith("…")).toBe(false);
    expect(adLeverLine([])).toBe("");
  });
});
