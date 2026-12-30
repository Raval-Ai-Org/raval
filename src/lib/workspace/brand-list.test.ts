import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import type { WorkspaceSummary } from "@/server/workspaces/service.server";
import { arrangeBrands, brandFilters, brandGround, brandState, matchesFilter } from "./brand-list";

const brand = (id: string, patch: Partial<WorkspaceSummary> = {}): WorkspaceSummary => ({
  id,
  name: id,
  websiteUrl: null,
  domain: `${id}.example`,
  industry: null,
  clientStatus: "active",
  plan: "free",
  role: "owner",
  isOwner: true,
  duplicateOf: null,
  onboarded: true,
  createdAt: "2026-01-01T00:00:00Z",
  logoUrl: null,
  colors: [],
  pendingApprovals: 0,
  draftCount: 0,
  scheduledCount: 0,
  publishedCount: 0,
  failedCount: 0,
  connectedSocialAccounts: 0,
  geoScore: null,
  geoScannedAt: null,
  lastActivityAt: "2026-01-01T00:00:00Z",
  health: "healthy",
  ...patch,
});

describe("brandGround", () => {
  it("wears the brand's first real colour, never its white or grey", () => {
    expect(brandGround(["#ffffff", "#cccccc", "#E4002B"], "x").ground).toBe("#e4002b");
  });
  it("is black for a black-and-white brand", () => {
    expect(brandGround(["#fff", "#000"], "x")).toEqual({ ground: "#000000", ink: "#ffffff" });
  });
  it("keeps one quiet colour for a brand with none, and survives bad values", () => {
    const a = brandGround(["nope", ""], "Cafe");
    expect(a).toEqual(brandGround([], "Cafe"));
  });
  it("always picks ink that reads", () => {
    for (const c of ["#ff7a00", "#ffd400", "#1a73e8", "#7fbf3f", "#777700"]) {
      const { ground, ink } = brandGround([c], "x");
      expect(contrastRatio(ground, ink)).toBeGreaterThanOrEqual(4.4);
    }
  });
});

describe("arrangeBrands", () => {
  const list = [
    brand("old", { lastActivityAt: "2026-01-02T00:00:00Z" }),
    brand("new", { lastActivityAt: "2026-03-02T00:00:00Z" }),
    brand("mid", { lastActivityAt: "2026-02-02T00:00:00Z" }),
  ];
  it("puts the last opened first, the rest by latest work", () => {
    expect(arrangeBrands(list, "old").map((w) => w.id)).toEqual(["old", "new", "mid"]);
  });
  it("is plain latest work when that brand is gone", () => {
    expect(arrangeBrands(list, "deleted").map((w) => w.id)).toEqual(["new", "mid", "old"]);
  });
});

describe("brandState and filters", () => {
  it("says the most pressing thing, and nothing when quiet", () => {
    expect(brandState(brand("a"))).toBeNull();
    expect(brandState(brand("a", { publishedCount: 4 }))).toBeNull();
    expect(brandState(brand("a", { failedCount: 1, pendingApprovals: 2 }))?.label).toBe("1 failed");
    expect(brandState(brand("a", { clientStatus: "paused", failedCount: 1 }))?.label).toBe(
      "Paused",
    );
  });
  it("offers only filters that would show something", () => {
    expect(brandFilters([brand("a")]).map((f) => f.id)).toEqual(["all"]);
    const list = [brand("a", { pendingApprovals: 1 }), brand("b", { clientStatus: "paused" })];
    expect(brandFilters(list)).toEqual([
      { id: "all", count: 2 },
      { id: "attention", count: 1 },
      { id: "paused", count: 1 },
    ]);
    expect(matchesFilter(list[1], "attention")).toBe(false);
  });
});
