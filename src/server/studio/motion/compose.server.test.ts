import { beforeEach, describe, expect, it, vi } from "vitest";

const llmJson = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai-gateway.server", async (original) => ({
  ...(await original<typeof import("@/lib/ai-gateway.server")>()),
  llmJson,
}));
vi.mock("@/server/brand-look/resolve.server", () => ({
  loadBrandLook: async () => ({ look: { visual: { palette: {} } } }),
}));
vi.mock("@/server/studio/carousel-render.server", () => ({ loadFonts: async () => [] }));
vi.mock("./render.server", () => ({ inspectMotion: vi.fn(), renderMotion: vi.fn() }));

import { makeMotionGraphic } from "./compose.server";

const input = {
  workspaceId: "ws",
  brief: "Coffee that stays hot",
  brandText: "Thermo",
  brandName: "Thermo",
  knownFacts: "",
  ratio: "9:16",
  seconds: 8,
  seed: 1,
} as Parameters<typeof makeMotionGraphic>[0];

describe("a motion graphic's second try", () => {
  beforeEach(() => llmJson.mockReset());

  it("is shown the first design it has to repair", async () => {
    const html = '<h1 class="first-try">Only 7 left</h1>';
    llmJson.mockResolvedValue({
      scenes: [{ start: 0, end: 8, does: "Headline" }],
      copy: ["Only 7 left"],
      html,
      css: "@keyframes in{from{opacity:0}to{opacity:1}} .first-try{animation:in 1s both}",
    });
    expect((await makeMotionGraphic(input)).ok).toBe(false);
    expect(llmJson).toHaveBeenCalledTimes(2);
    expect(llmJson.mock.calls[0][0].user).not.toContain("first-try");
    expect(llmJson.mock.calls[1][0].user).toContain(JSON.stringify(html));
    expect(llmJson.mock.calls[1][0].user).toMatch(/says 7/);
  });

  it("has nothing to show when the first answer was not a design", async () => {
    llmJson.mockResolvedValue(null);
    await makeMotionGraphic(input);
    expect(llmJson.mock.calls[1][0].user).toMatch(/not a complete document/);
    expect(llmJson.mock.calls[1][0].user).not.toContain("Your previous design:");
  });
});
