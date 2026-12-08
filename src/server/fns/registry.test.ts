import { describe, expect, it } from "vitest";
import { resolveServerFn } from "./index";

describe("server function registry", () => {
  it("does not serve functions that have no screen and no gate", () => {
    expect(resolveServerFn("geo-aeo-audit", "runGeoAeoAudit")).toBeUndefined();
    expect(resolveServerFn("competitor-watch", "addCompetitorWatch")).toBeUndefined();
    expect(resolveServerFn("competitor-watch", "runCompetitorWatchNow")).toBeUndefined();
  });

  it("still serves the ones the app calls", () => {
    expect(resolveServerFn("content", "createContentItem")).toBeDefined();
  });
});
