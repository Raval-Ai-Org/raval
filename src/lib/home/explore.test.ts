import { describe, expect, it } from "vitest";
import type { BrainCard, BrainOverview } from "@/lib/brain/brain";
import { EMPTY_PULSE, type WorkspacePulse } from "@/lib/pulse/pulse";
import { latestUpdates, rightNow, timeAgo } from "./explore";

const card = (p: Partial<BrainCard> = {}): BrainCard => ({
  ready: true,
  health: 80,
  headline: "",
  updatedAt: null,
  enabled: true,
  facts: [],
  ...p,
});

const overview = (p: Partial<BrainOverview> = {}): BrainOverview => ({
  brains: {
    brand: card({ headline: "Warm, plain-spoken", facts: ["3 products"] }),
    audience: card({ facts: ["4 groups", "2 new", "x", "y"] }),
    competitors: card({ enabled: false }),
    market: card({ health: 140 }),
  },
  strategy: { status: null, stale: false, updatedAt: null, pillars: [], headline: "" },
  updates: [],
  needs: [],
  generatedAt: "2026-11-13T00:00:00Z",
  ...p,
});

describe("right now", () => {
  it("is empty when the pulse is unknown or quiet", () => {
    expect(rightNow(null)).toEqual([]);
    expect(rightNow(EMPTY_PULSE)).toEqual([]);
  });

  it("lists waiting posts, running campaigns and the goal from rows", () => {
    const pulse: WorkspacePulse = {
      ...EMPTY_PULSE,
      waiting: 1,
      campaigns: [
        { id: "a", name: "Summer drop", phase: "Tease", keyDate: null, waiting: 1 },
        { id: "b", name: "B", phase: null, keyDate: null, waiting: 0 },
        { id: "c", name: "C", phase: null, keyDate: null, waiting: 0 },
      ],
      goal: { focus: "sales", label: "Sell more" },
    };
    const items = rightNow(pulse);
    expect(items.map((i) => i.id)).toEqual(["waiting", "campaign:a", "campaign:b", "goal"]);
    expect(items[0]?.label).toBe("1 post waits for you");
  });
});

describe("updates and time", () => {
  it("orders updates newest first with a short age", () => {
    const now = new Date("2026-11-13T12:00:00Z");
    const o = {
      ...overview(),
      updates: [
        { id: "a", brain: "market" as const, title: "Old", at: "2026-11-10T12:00:00Z" },
        { id: "b", brain: "competitors" as const, title: "New", at: "2026-11-13T09:00:00Z" },
      ],
    };
    expect(latestUpdates(o, 3, now)).toEqual([
      { id: "b", brain: "competitors", title: "New", when: "3h ago" },
      { id: "a", brain: "market", title: "Old", when: "3d ago" },
    ]);
    expect(timeAgo("nope", now)).toBe("");
    expect(timeAgo("2026-11-13T11:59:30Z", now)).toBe("now");
  });
});
