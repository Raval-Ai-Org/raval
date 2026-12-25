import { afterEach, describe, expect, it, vi } from "vitest";
import {
  coachBrandContext,
  synthesizeCoachBriefing,
  type CoachSynthesisInput,
} from "./coach-briefing.server";

afterEach(() => {
  delete process.env.OPENROUTER_API_KEY;
  vi.unstubAllGlobals();
});

const baseInput: CoachSynthesisInput = {
  today: new Date("2026-01-15T09:00:00.000Z"),
  dayName: "Thursday",
  siteUrl: "https://mellox.ai",
  brandSeed: "Mellox",
  model: "anthropic/claude-opus-5.5",
  signals: {
    workspaceName: "Mellox",
    website: "https://mellox.ai",
    publishedLast7d: 2,
    scheduledNext7d: 1,
    pendingDrafts: 3,
    latestGeoScore: 72,
    previousGeoScore: 65,
    recentInsights: [],
    recentContent: [],
  },
  brandContext: "Mellox helps small teams market like agencies.",
  siteText: "Mellox homepage text",
  siteMeta: { description: "AI marketing intelligence" },
  compResults: [{ title: "Rival Co", url: "https://rival.example", snippet: "A competitor" }],
  reviewResults: [],
  trendResults: [],
};

function stubClaude(body: Record<string, unknown>) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: "anthropic/claude-opus-5.5",
          choices: [
            {
              finish_reason: "stop",
              message: { role: "assistant", content: JSON.stringify(body) },
            },
          ],
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    ),
  );
}

describe("coachBrandContext", () => {
  const line = (word: string, chars: number) => `${word} `.repeat(Math.ceil(chars / 6));

  it("keeps goal and Brand DNA in the prompt beside a full strategy and catalogue", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    stubClaude({ headline: "Hi" });
    const brandContext = coachBrandContext({
      memory: line("memor", 1200),
      strategy: line("strat", 2000),
      goal: "Goal: 40 new patients",
      campaigns: "Campaign: Open day",
      dna: `${line("facts", 4000)}\nPositioning: calm dentistry`,
      catalog: line("goods", 3000),
    });
    await synthesizeCoachBriefing({ ...baseInput, brandContext });
    const sent = String(vi.mocked(fetch).mock.calls[0][1]?.body);
    for (const kept of ["40 new patients", "Open day", "calm dentistry"])
      expect(sent).toContain(kept);
    expect(sent.match(/<untrusted_data /g)?.length).toBe(sent.match(/<\/untrusted_data>/g)?.length);
  });

  it("is undefined for a brand with nothing saved", () => {
    expect(
      coachBrandContext({
        memory: "",
        strategy: "",
        goal: "",
        campaigns: "",
        dna: "",
        catalog: "",
      }),
    ).toBeUndefined();
  });
});

describe("synthesizeCoachBriefing", () => {
  it("normalizes a real model response and reports hasContent", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    stubClaude({
      greeting: "Good morning, Mellox",
      headline: "Momentum day",
      focus: {
        title: "Publish today",
        why: "Consistency compounds",
        action: { label: "Draft", prompt: "Draft a post", intent: "social" },
      },
      wins: [{ title: "Score up", detail: "GEO score rose" }],
      risks: [],
      competitors: [],
      market: [],
      plays: [],
      weekPlan: ["Ship the post"],
    });

    const { briefing, hasContent } = await synthesizeCoachBriefing(baseInput);

    expect(hasContent).toBe(true);
    expect(briefing.greeting).toBe("Good morning, Mellox");
    expect(briefing.focus.title).toBe("Publish today");
    expect(briefing.sources[0]).toEqual({
      label: "Competitor: Rival Co",
      url: "https://rival.example",
    });
  });

  it("falls back to a scan-baseline focus when the model returns nothing usable", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    stubClaude({});

    const { briefing, hasContent } = await synthesizeCoachBriefing({
      ...baseInput,
      signals: { ...baseInput.signals, latestGeoScore: null },
    });

    expect(hasContent).toBe(false);
    expect(briefing.focus.title).toBe("Run your first AI Visibility scan");
  });

  it("asks the user to add a website when none is on file", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    stubClaude({});

    const { briefing } = await synthesizeCoachBriefing({ ...baseInput, siteUrl: null });

    expect(briefing.focus.title).toBe("Add your website so I can research your brand");
  });

  it("returns a limited workspace snapshot when the provider refuses", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { message: "Request declined", metadata: { error_type: "refusal" } },
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const { briefing, hasContent } = await synthesizeCoachBriefing(baseInput);

    expect(hasContent).toBe(false);
    expect(briefing.limited).toBe(true);
    expect(briefing.headline).toBe("Your latest workspace snapshot");
    expect(briefing.wins.map((item) => item.title)).toContain("2 items published this week");
    expect(briefing.weekPlan).toEqual(["Review 3 pending drafts."]);
  });

  it("returns a limited snapshot for a provider 403 without a refusal code", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { message: "Guardrail blocked request" } }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const result = await synthesizeCoachBriefing(baseInput);

    expect(result.hasContent).toBe(false);
    expect(result.briefing.limited).toBe(true);
  });
});
