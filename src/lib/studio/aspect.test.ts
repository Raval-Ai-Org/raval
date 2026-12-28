import { describe, expect, it } from "vitest";
import { RATIOS, closestRatio } from "./aspect";

describe("closestRatio", () => {
  it("names every shape Studio makes from its measured size", () => {
    for (const r of Object.values(RATIOS)) expect(closestRatio(r.w / r.h)).toBe(r.id);
  });

  it("forgives the odd pixel and picks the nearest shape otherwise", () => {
    expect(closestRatio(1080 / 1351)).toBe("4:5");
    expect(closestRatio(720 / 1282)).toBe("9:16");
    expect(closestRatio(3)).toBe("16:9");
  });
});
