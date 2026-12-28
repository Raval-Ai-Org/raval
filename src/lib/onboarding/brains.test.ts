import { describe, expect, it } from "vitest";
import { brainAtWork, foundSoFar } from "./brains";

describe("foundSoFar", () => {
  it("says nothing until something was found", () => {
    expect(foundSoFar({})).toBeNull();
    expect(
      foundSoFar({
        identity: {
          colors: ["#000", "#fff"],
          fonts: [],
          structuredData: 0,
          headings: 0,
          socialPlatforms: [],
        },
      }),
    ).toBe("2 colours");
  });
});

describe("brainAtWork", () => {
  it("puts one brain on stage, the one the scan is really on", () => {
    expect(brainAtWork("loading", 0)).toBe("brand");
    expect(brainAtWork("loading", 3, 5)).toBe("audience");
    expect([0, 1, 2].map((t) => brainAtWork("loading", 2, t))).toEqual([
      "market",
      "competitors",
      "market",
    ]);
    expect(brainAtWork("ok", 2, 1)).toBe("brand");
  });
});
