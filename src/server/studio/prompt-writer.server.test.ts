import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyContext } from "@/lib/studio/prompts";

const run = vi.fn();
const lookTextFor = vi.fn();
const brand = vi.hoisted(() => ({ extra: {} as Record<string, unknown> }));
vi.mock("@/lib/ai", () => ({ runStructuredPrompt: (opts: unknown) => run(opts) }));
vi.mock("@/server/brand-look/resolve.server", () => ({
  lookTextFor: (...args: unknown[]) => lookTextFor(...args),
  loadBrandLook: async () => ({
    look: { pictureStyles: { ids: ["bold-poster", "3d"], auto: true } },
    dna: null,
  }),
}));
vi.mock("@/server/guardrails/events", () => ({ logGuardrailEvent: vi.fn() }));
vi.mock("./context.server", () => ({
  loadStudioContext: async () => ({
    ...emptyContext("Huila Coffee"),
    brandText: "Brand: Huila Coffee\nVoice: warm",
    opportunities: ["Cold brew searches are rising fast this week"],
    recent: [
      {
        title: "Meet our farmers",
        type: "social",
        channel: "instagram",
        angle: null,
        createdAt: "2026-09-01",
      },
    ],
    ...brand.extra,
  }),
}));

const { writeStudioPrompt } = await import("./prompt-writer.server");

const longPrompt = `Idea: ${"A vivid, specific idea. ".repeat(30)}`;

const WS = "00000000-0000-0000-0000-000000000001";
const write = (over: object = {}) =>
  writeStudioPrompt({ client: {}, workspaceId: WS, brand: null, type: "image", ...over });

beforeEach(() => {
  brand.extra = {};
  run.mockReset();
  lookTextFor.mockReset();
  lookTextFor.mockResolvedValue("");
  run.mockResolvedValue({
    title: "Cold brew season, the Huila way",
    prompt: `## ${longPrompt}`,
    why: "Cold brew searches are rising this week",
    goal: "engagement",
  });
});

describe("writeStudioPrompt", () => {
  it("writes a fresh, uncached, sectioned prompt on a kind of post real brands publish", async () => {
    const out = await writeStudioPrompt({
      client: {},
      workspaceId: "00000000-0000-0000-0000-000000000001",
      brand: null,
      type: "image",
      controls: { platforms: ["instagram"], ratio: "4:5" },
      avoid: ["Old idea"],
    });

    const call = run.mock.calls[0][0];
    expect(call.route).toBe("studio.prompt");
    expect(call.noCache).toBe(true);
    expect(call.regenerate).toBe(true);
    expect(call.system).toContain("Headline, Supporting line, Picture");
    expect(call.system).not.toContain("Camera and composition");
    expect(call.system).toMatch(/60–160 words/);
    expect(call.system).toMatch(/'(Bold poster|3D render)' style/);
    // Surprise me picks a real kind of post (post-styles.ts); a trend or
    // competitor signal no longer drives the idea (ADR-0051).
    expect(call.system).toContain("Write this kind of post");
    expect(call.user).not.toContain("Cold brew searches are rising");
    expect(call.user).toContain("Meet our farmers");
    expect(call.user).toContain("Old idea");
    expect(call.user).toContain("Size: 4:5");

    expect(out.prompt.startsWith("Idea:")).toBe(true);
    expect(out.basedOn).toBeTruthy();
    expect(out.goal).toBe("engagement");
  });

  it("expands the person's own idea instead of replacing it", async () => {
    await writeStudioPrompt({
      client: {},
      workspaceId: "00000000-0000-0000-0000-000000000001",
      brand: null,
      type: "social",
      current: "Post about our new oat milk latte for rainy mornings",
    });
    const call = run.mock.calls[0][0];
    expect(call.system).toContain("keep its subject");
    expect(call.user).toContain("new oat milk latte for rainy mornings");
  });

  it("treats an untouched template starter as a structure to fill", async () => {
    await writeStudioPrompt({
      client: {},
      workspaceId: "00000000-0000-0000-0000-000000000001",
      brand: null,
      type: "carousel",
      template: "carousel-myth-fact",
      current: "Bust [number] common myths about [topic] that [audience] still believe.",
    });
    const call = run.mock.calls[0][0];
    expect(call.system).toContain("Invent one fresh");
    expect(call.user).toContain("Myths vs facts");
  });

  it("uses the brand look when writing the creation brief", async () => {
    await writeStudioPrompt({
      client: {},
      workspaceId: "00000000-0000-0000-0000-000000000001",
      brand: null,
      type: "image",
    });
    expect(lookTextFor).toHaveBeenCalledWith("00000000-0000-0000-0000-000000000001", "image");
  });
});

describe("what the Surprise me writer is given", () => {
  it("the catalogue and goal, however long memory and Brand DNA are", async () => {
    brand.extra = {
      brandText: `${"A long brand line.\n".repeat(600)}\n## Products\n- Huila Reserve 250 g`,
    };
    await write();
    expect(run.mock.calls[0][0].user).toContain("Huila Reserve 250 g");
  });

  it("one angle: no story device beside the chosen kind of post", async () => {
    await write();
    expect(run.mock.calls[0][0].system).toContain("Write this kind of post");
    expect(run.mock.calls[0][0].user).not.toContain("Creative direction for this one");
    run.mockClear();
    await write({ type: "video" });
    const { user } = run.mock.calls[0][0];
    expect(user).toContain("Camera: ");
    expect(user.split("## Creative direction for this one\n")[1].split("\n\n")[0]).not.toMatch(
      /^- (?!Visual direction|Camera)/m,
    );
  });

  it("no offer kind when the brand only says what it offers", async () => {
    const kinds = async (brandText: string) => {
      brand.extra = { brandText };
      run.mockClear();
      for (let i = 0; i < 150; i++) await write();
      return run.mock.calls.some((c) => /current offer exactly/i.test(c[0].system));
    };
    expect(await kinds("We offer web design.")).toBe(false);
    expect(await kinds("20% off web design this month.")).toBe(true);
  });

  it("what worked before, but not when sharpening the person's own idea", async () => {
    brand.extra = { performanceSignals: ["Meet our farmers reached 900 views"] };
    await write();
    expect(run.mock.calls[0][0].user).toContain("Meet our farmers reached 900 views");
    run.mockClear();
    await write({ current: "Post about our new oat milk latte" });
    expect(run.mock.calls[0][0].user).not.toContain("reached 900 views");
  });
});
