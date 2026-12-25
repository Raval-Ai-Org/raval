import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ model: vi.fn(), set: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai", () => ({ runStructuredPrompt: mocks.model }));
vi.mock("@/server/cache/store", () => ({ cache: { get: async () => null, set: mocks.set } }));
vi.mock("./context.server", () => ({
  loadStudioContext: async () => ({
    brand: {},
    brandName: "Acme",
    brandText: `Acme makes kettles ${Math.random()}`,
    recent: [],
    performanceSignals: ["Descaling day reached 900 views on instagram"],
    socialTrends: null,
  }),
}));
vi.mock("@/lib/studio/ideas", async (importActual) => ({
  ...(await importActual<typeof import("@/lib/studio/ideas")>()),
  collectSignals: () => [
    { source: "pillar", headline: "Kettle care", detail: "How to descale a kettle" },
  ],
}));

import { generateStudioIdeas } from "./ideas.server";

const WS = "11111111-1111-4111-8111-111111111111";
const written = (title: string, brief: string) => ({
  type: "image",
  title,
  why: "",
  brief,
  platforms: ["instagram"],
  source: "season",
});

beforeEach(() => {
  mocks.model.mockReset();
  mocks.set.mockReset();
});

describe("generateStudioIdeas cachedOnly", () => {
  it("answers an empty list on a cache miss and never calls the model", async () => {
    const result = await generateStudioIdeas({
      client: {},
      workspaceId: "11111111-1111-4111-8111-111111111111",
      brand: null,
      cachedOnly: true,
      refresh: true,
    });
    expect(result).toEqual({ ideas: [], generated: "fallback", cached: false });
    expect(mocks.model).not.toHaveBeenCalled();
  });
});

describe("generateStudioIdeas model pass", () => {
  it("shows the writer the newest skips and what worked, and keeps only grounded ideas", async () => {
    mocks.model.mockResolvedValue({
      ideas: [
        written("Inside a clean kettle", "Show the inside of a kettle before the first boil."),
        written("Listen for the boil", "The sound a healthy kettle makes, held for one beat."),
        written("Calm mornings", "Show that 93% of 4,200 owners sleep better with it."),
      ],
    });
    const dismissed = Array.from({ length: 30 }, (_, i) => `Skipped number ${i}`);
    const result = await generateStudioIdeas({
      client: {},
      workspaceId: WS,
      brand: null,
      dismissed,
      refresh: true,
      limit: 8,
    });
    const { user } = mocks.model.mock.calls[0][0];
    expect(user).toContain("Skipped number 29");
    expect(user).toContain("## What worked for this brand\n- Descaling day reached 900 views");
    expect(result.generated).toBe("model");
    expect(result.ideas.map((i) => i.title)).toEqual([
      "Inside a clean kettle",
      "Listen for the boil",
    ]);
    // No season signal was supplied, so nothing is badged "Timely".
    expect(result.ideas.every((i) => i.source === "pillar")).toBe(true);
    expect(mocks.set.mock.calls[0][2]).toBe(6 * 60 * 60);
  });

  it("keeps stand-in ideas for a minute only", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.model.mockRejectedValue(new Error("down"));
    const result = await generateStudioIdeas({ client: {}, workspaceId: WS, brand: null });
    expect(result.generated).toBe("fallback");
    expect(mocks.set.mock.calls[0][2]).toBe(60);
  });
});
