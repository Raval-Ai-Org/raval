import { describe, expect, it } from "vitest";
import { compareMetric } from "@/lib/analytics/compare";
import type { MetricKey } from "@/lib/analytics/metrics";
import type { Kpi, OverviewReport } from "@/lib/analytics/types";
import type { BrainNeed, BrainOverview } from "@/lib/brain/brain";
import { EMPTY_PULSE } from "@/lib/pulse/pulse";
import { comingUp } from "@/lib/studio/moments";
import {
  brandInk,
  homeResults,
  homeSuggestions,
  homeIdeas,
  brandInks,
  MAX_IDEA_CARDS,
  MAX_RESULTS,
  MAX_SUGGESTIONS,
} from "./command-center";

const NOW = new Date("2026-12-29T12:00:00Z");
const moments = comingUp(NOW, { country: "SA", count: 3, withinDays: 90 });

const kpi = (key: MetricKey, value: number | null, previous: number | null = null): Kpi => ({
  key,
  value,
  comparison: compareMetric(key, value, previous, { previousCovered: previous !== null }),
});

function report(
  kpis: { social?: Kpi[]; website?: Kpi[]; search?: Kpi[]; mellox?: Kpi[] } = {},
  connected = true,
): OverviewReport {
  const state = connected ? "ready" : "not_connected";
  return {
    mellox: { kpis: kpis.mellox ?? [] },
    website: { status: { state }, kpis: kpis.website ?? [], series: [] },
    search: { status: { state }, kpis: kpis.search ?? [], series: [] },
    social: {
      status: { state: connected ? "ready" : "no_accounts" },
      kpis: kpis.social ?? [],
      series: [],
    },
  } as unknown as OverviewReport;
}

const brain = (needs: BrainNeed[], health = 95) =>
  ({ brains: { brand: { health } }, needs, updates: [] }) as unknown as BrainOverview;
const need = (id: string): BrainNeed => ({ id, brain: "market", label: id, cta: "Open" });
import { starterIdeas } from "@/lib/studio/idea-visuals";

describe("what to do next", () => {
  it("says nothing before anything is known", () => {
    expect(homeSuggestions({})).toEqual([]);
  });

  it("lists what is missing first and always keeps one piece to make", () => {
    const list = homeSuggestions({
      brain: brain(["a", "b", "c", "d", "e"].map(need), 60),
      pulse: { ...EMPTY_PULSE, products: ["Cold brew"] },
      report: report({}, false),
      comingUp: moments,
    });
    expect(list).toHaveLength(MAX_SUGGESTIONS);
    expect(list[0].id).toBe("social");
    expect(list.at(-1)?.go.to).toBe("post");
  });

  it("asks to complete Brand DNA with its real share, once", () => {
    const list = homeSuggestions({ brain: brain([], 72) });
    expect(list).toMatchObject([
      { id: "brand", label: "Complete your Brand DNA", line: "72% done" },
    ]);
    expect(homeSuggestions({ brain: brain([need("brand")], 20) })).toHaveLength(1);
    expect(homeSuggestions({ brain: brain([], 95) })).toEqual([]);
  });

  it("uses the brand's own dates and products", () => {
    const list = homeSuggestions({
      pulse: { ...EMPTY_PULSE, products: ["Cold brew"] },
      comingUp: moments,
    });
    expect(list[0].label).toBe(moments[0].name);
    expect(list.map((s) => s.label)).toContain("Post about Cold brew");
  });
});

describe("results", () => {
  it("shows stored numbers with their change and names the best rise", () => {
    const r = homeResults(
      report({
        social: [kpi("social.views", 48200, 38900)],
        website: [kpi("ga4.sessions", 3480, 3120)],
        mellox: [kpi("mellox.published", 14)],
      }),
    );
    expect(r.tiles.map((t) => [t.label, t.value, t.change?.text ?? null])).toEqual([
      ["Views", "48.2k", "+24%"],
      ["Website visits", "3,480", "+12%"],
      ["Posts published", "14", null],
    ]);
    expect(r.headline).toBe("Views are up 24%");
    expect(r.connect).toEqual([]);
  });

  it("never shows a missing number or a row of zeros, but does show a fall to zero", () => {
    const none = homeResults(
      report({ social: [kpi("social.views", null)], mellox: [kpi("mellox.published", 0, 0)] }),
    );
    expect(none).toMatchObject({ tiles: [], headline: null });
    const fell = homeResults(report({ mellox: [kpi("mellox.published", 0, 5)] }));
    expect(fell.tiles).toMatchObject([{ value: "0", change: { text: "-100%", good: false } }]);
    expect(fell.headline).toBeNull();
  });

  it("counts pieces made in the window and says what can be connected", () => {
    const pulse = {
      ...EMPTY_PULSE,
      made: {
        total: 9,
        recent: ["2026-12-28T09:00:00Z", "2026-12-10T09:00:00Z", "2026-10-01T09:00:00Z"],
      },
    };
    const r = homeResults(report({}, false), pulse, NOW);
    expect(r.tiles).toMatchObject([{ id: "made", value: "2" }]);
    expect(r.connect).toEqual(["social", "google"]);
  });

  it("keeps to a few tiles", () => {
    const r = homeResults(
      report({
        social: [kpi("social.views", 10), kpi("social.engagement", 5)],
        website: [kpi("ga4.sessions", 10)],
        search: [kpi("gsc.clicks", 10)],
        mellox: [kpi("mellox.published", 3)],
      }),
    );
    expect(r.tiles).toHaveLength(MAX_RESULTS);
  });
});

describe("swipe ideas", () => {
  it("mixes the brand's own ideas with free starters", () => {
    const starters = starterIdeas({
      brandName: "Acme",
      products: ["Cold brew"],
      comingUp: moments,
    });
    const made = [{ ...starters[0], id: "m1", title: "Why we roast at 5 a.m." }];
    const cards = homeIdeas(made, starters);
    expect(cards).toHaveLength(MAX_IDEA_CARDS);
    expect(cards.slice(0, 2).map((i) => i.title)).toEqual([
      "Why we roast at 5 a.m.",
      "A closer look at Cold brew",
    ]);
    expect(homeIdeas([], starterIdeas({})).length).toBeGreaterThan(3);
  });

  it("finds a second colour that isn't the first", () => {
    expect(brandInks([{ hex: "#7a3b1d" }, { hex: "#ffffff" }, { hex: "#f2b84b" }])).toEqual({
      color: "#7a3b1d",
      accent: "#f2b84b",
    });
    expect(brandInks([])).toEqual({ color: null, accent: null });
  });

  it("picks the brand's strong colour, not its white or black", () => {
    expect(brandInk([{ hex: "#ffffff" }, { hex: "#111111" }, { hex: "#7a3b1d" }])).toBe("#7a3b1d");
    expect(brandInk([{ hex: "#fafafa" }, { hex: "bad" }])).toBeNull();
    expect(brandInk(null)).toBeNull();
  });
});
