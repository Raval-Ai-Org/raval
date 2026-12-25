import { describe, expect, it } from "vitest";
import {
  collectSignals,
  fallbackIdeas,
  groundIdeas,
  signalsForIdeas,
  type IdeaSignal,
  type StudioIdea,
} from "./ideas";
import { emptyContext } from "./prompts";

const FULL_DNA = {
  products: "Loose-leaf teas; brewing kits",
  positioning: "Single-estate tea",
  uniqueValueProp: "Picked and packed in the same week",
  competitors: ["A", "B", "C"].map((n) => ({ name: `Rival ${n}`, positioning: "Cheap tea bags" })),
  customer: {
    painPoints: "Tea tastes flat",
    objections: "Loose leaf is messy",
    jobsToBeDone: "A calm start to the day",
    buyingTriggers: "They run out of tea",
    decisionCriteria: "Freshness",
    personas: [
      { name: "Office Olga", painPoints: "No time to brew" },
      { name: "Gift Gary", goals: "Find a good present" },
    ],
  },
};

const ctx = {
  ...emptyContext("Leaf"),
  opportunities: ["Iced tea is rising", "Matcha is rising"],
};

const idea = (over: Partial<StudioIdea>): StudioIdea => ({
  id: over.title ?? "id",
  type: "image",
  title: "A plain working title",
  why: "",
  brief: "Show the spring tea being packed by hand.",
  platforms: ["instagram"],
  source: "pillar",
  ...over,
});

describe("signalsForIdeas", () => {
  it("keeps what the brand sells when a full Brand DNA fills the list", () => {
    const all = collectSignals(ctx, FULL_DNA);
    expect(all.slice(0, 10).some((s) => s.kind === "offer")).toBe(false);

    const shown = signalsForIdeas(all);
    expect(shown).toHaveLength(10);
    expect(shown.some((s) => s.headline.startsWith("Offer: Loose-leaf teas"))).toBe(true);
    expect(shown.filter((s) => s.source === "competitor").length).toBeLessThanOrEqual(2);
    expect(shown.filter((s) => s.kind === "persona").length).toBeLessThanOrEqual(1);
    expect(shown).toEqual(all.filter((s) => shown.includes(s)));
  });

  it("leaves a short list alone and never leaves a place empty", () => {
    const rivals: IdeaSignal[] = Array.from({ length: 12 }, (_, i) => ({
      source: "competitor",
      headline: `Rival ${i}`,
      detail: "",
      weight: 70,
    }));
    expect(signalsForIdeas(rivals.slice(0, 5))).toHaveLength(5);
    expect(signalsForIdeas(rivals)).toHaveLength(10);
  });
});

describe("groundIdeas", () => {
  const signals: IdeaSignal[] = [
    { source: "pillar", headline: "Offer: spring tea", detail: "Spring tea is $49.", weight: 68 },
  ];
  const known = "Leaf sells spring tea in 250 g tins.";
  const fine = [idea({ title: "Packed this week" }), idea({ title: "What fresh tea smells like" })];

  it("drops a figure nobody gave and keeps one the brand states", () => {
    const priced = idea({ title: "The tin", brief: "The 250 g tin of spring tea for $49." });
    const invented = idea({
      title: "Calm mornings",
      brief: "Show that 93% of 4,200 drinkers feel calmer after one cup.",
    });
    const kept = groundIdeas([...fine, priced, invented], { known, signals });
    expect(kept).toEqual([...fine, priced]);
  });

  it("does not read a format's own length as a claim, but does read a promise as one", () => {
    const reel = idea({ title: "A 30-second Reel of the packing table" });
    const promise = idea({ title: "Ready in 30 seconds" });
    const kept = groundIdeas([...fine, reel, promise], { known, signals });
    expect(kept.map((i) => i.title)).toContain(reel.title);
    expect(kept.map((i) => i.title)).not.toContain(promise.title);
  });

  it("drops stock AI phrases only while two ideas are left", () => {
    const stock = idea({ title: "A game-changer for mornings" });
    expect(groundIdeas([...fine, stock], { known, signals })).toEqual(fine);
    expect(groundIdeas([fine[0], stock], { known, signals })).toHaveLength(2);
    // The brand's own word is not a cliché.
    expect(
      groundIdeas([...fine, stock], { known: `${known} Our game-changer blend.`, signals }),
    ).toHaveLength(3);
  });

  it("labels an idea by a signal that was really there", () => {
    const [a] = groundIdeas([idea({ source: "season" }), fine[1]], { known, signals });
    expect(a.source).toBe("pillar");
  });
});

describe("collectSignals, Trend Radar", () => {
  it("keeps the whole never list, whatever the length of the brief", () => {
    const signals = collectSignals(
      {
        ...ctx,
        radar: [
          {
            id: "t1",
            title: "The cup final",
            brief: "Everyone watches. ".repeat(40),
            whatToMake: "A match-day post",
            doNots: "Never mention the players.",
            priority: 3,
          },
        ] as never,
      },
      null,
    );
    const radar = signals.find((s) => s.source === "radar");
    expect(radar?.detail).toContain("Never: Never mention the players.");
    expect(radar?.detail.startsWith("Everyone watches.")).toBe(true);
  });
});

describe("fallbackIdeas", () => {
  it("never leaves an internal label in a title", () => {
    const ideas = fallbackIdeas(collectSignals(ctx, FULL_DNA), ctx, { limit: 10 });
    for (const i of ideas)
      expect(i.title).not.toMatch(/buying trigger|decision criteria|why this brand/i);
  });
});
