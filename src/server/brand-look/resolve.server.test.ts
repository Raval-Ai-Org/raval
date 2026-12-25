import { beforeEach, expect, it, vi } from "vitest";
import { resolveLook } from "@/lib/brand-look/resolve";
import { DirectionSchema } from "@/lib/brand-visuals/contracts";
const mock = vi.hoisted(() => ({ visual: vi.fn(), read: vi.fn(), settings: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => {
      const query = { select: () => query, eq: () => query, maybeSingle: mock.settings };
      return query;
    },
  },
}));
vi.mock("@/server/workspaces/brand-dna.server", () => ({ readBrandDnaStrict: mock.read }));
vi.mock("@/server/brand-visuals/service.server", () => ({
  loadGenerationVisualSnapshot: mock.visual,
}));
import { invalidateLookCache, loadBrandLook } from "./resolve.server";
const dna = {
  voice: "Direct and helpful",
  colors: [{ hex: "#123456" }],
  look: { writing: { emoji: "none" }, visual: { medium: "illustration" } },
};
beforeEach(() => {
  vi.clearAllMocks();
  invalidateLookCache("workspace");
  mock.read.mockReset().mockResolvedValue({ dna });
  mock.settings.mockReset().mockResolvedValue({ data: null, error: null });
});
it("keeps existing writing/chat look resolution and cache independent of visual evidence", async () => {
  expect((await loadBrandLook("workspace")).look).toEqual(resolveLook(dna as never));
  expect((await loadBrandLook("workspace")).look).toEqual(resolveLook(dna as never));
  expect(mock.read).toHaveBeenCalledTimes(1);
  expect(mock.visual).not.toHaveBeenCalled();
});
it("media callers add approved detail while preserving explicit manual style and writing", async () => {
  mock.visual.mockResolvedValue({
    profileId: "approved",
    direction: DirectionSchema.parse({
      name: "Warm editorial",
      summary: "Warm paper and documentary art",
      visual: { medium: "photo", texture: "paper grain" },
    }),
    rules: "Approved editorial identity",
    references: [],
    warnings: [],
  });
  const enriched = await loadBrandLook("workspace", { includeVisualTaste: true });
  expect(enriched.look.visual.medium).toBe("illustration");
  expect(enriched.look.visual.texture).toBe("paper grain");
  expect(enriched.look.writing).toEqual(resolveLook(dna as never).writing);
  expect((await loadBrandLook("workspace")).look.visual.texture).toBeUndefined();
});
it("an absent optional direction produces the original resolved media look", async () => {
  mock.visual.mockResolvedValue(null);
  const loaded = await loadBrandLook("workspace", { dna, includeVisualTaste: true });
  expect(loaded.look).toEqual(resolveLook(dna as never));
});
it("tries a failed Brand DNA read once more", async () => {
  mock.read.mockRejectedValueOnce(new Error("timeout"));
  expect((await loadBrandLook("workspace")).dna).toEqual(dna);
  expect(mock.read).toHaveBeenCalledTimes(2);
});
it("never caches a failed read as no look", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mock.read.mockRejectedValue(new Error("timeout"));
  expect((await loadBrandLook("workspace")).dna).toBeNull();
  mock.read.mockResolvedValue({ dna });
  expect((await loadBrandLook("workspace")).dna).toEqual(dna);
});
it("uses the last good look while the database is failing", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await loadBrandLook("workspace");
  const later = Date.now() + 120_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(later);
  mock.settings.mockResolvedValue({ data: null, error: { message: "timeout" } });
  mock.read.mockRejectedValue(new Error("timeout"));
  expect((await loadBrandLook("workspace")).dna).toEqual(dna);
  clock.mockRestore();
});
it("caches a brand that really has no Brand DNA, and a missing design table", async () => {
  mock.read.mockResolvedValue(null);
  mock.settings.mockResolvedValue({ data: null, error: { message: "relation does not exist" } });
  expect((await loadBrandLook("workspace")).dna).toBeNull();
  await loadBrandLook("workspace");
  expect(mock.read).toHaveBeenCalledTimes(1);
});
