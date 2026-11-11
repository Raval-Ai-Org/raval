import { describe, expect, it } from "vitest";
import { REPAIR_BELOW, RUBRIC_AXES, imageVerdict, wordIssues } from "./verdict";

describe("imageVerdict", () => {
  it("passes a clean review", () => {
    expect(imageVerdict({ status: "pass", issues: [] })).toEqual({ decision: "pass", issues: [] });
  });

  it("keeps the reviewer's own notes", () => {
    const v = imageVerdict({ status: "warn", issues: ["The cup handle is fused to the saucer."] });
    expect(v.decision).toBe("repair");
    expect(v.issues).toEqual(["The cup handle is fused to the saucer."]);
  });

  it("repairs a low score only on an axis that matters for this piece", () => {
    const low = { product: 2, words: 2, composition: 9 };
    expect(imageVerdict({ status: "pass", issues: [], scores: low }).decision).toBe("pass");
    const withProduct = imageVerdict({ status: "pass", issues: [], scores: low, hasProduct: true });
    expect(withProduct.decision).toBe("repair");
    expect(withProduct.issues[0]).toMatch(/product/);
  });

  it("never judges lettering that code drew", () => {
    const v = imageVerdict({
      status: "pass",
      issues: [],
      scores: { words: 1 },
      expectedWords: ["Shop the sale"],
      wordsSeen: ["Shp th sle"],
      codeWords: true,
    });
    expect(v.decision).toBe("pass");
  });

  it("repairs a misspelt or missing required word the model drew", () => {
    const v = imageVerdict({
      status: "pass",
      issues: [],
      expectedWords: ["30% off", "The winter sale is here"],
      wordsSeen: ["THE WINTR SAEL IS HERE"],
    });
    expect(v.decision).toBe("repair");
    expect(v.issues.join(" ")).toMatch(/"30% off" are missing/);
    expect(v.issues.join(" ")).toMatch(/misspelt/);
  });

  it("ignores case, punctuation and line breaks in what was read", () => {
    expect(wordIssues(["Fresh roast, every Friday"], ["FRESH ROAST", "EVERY FRIDAY!"])).toEqual([]);
    // One letter off in a long word is a reading slip; in a short word it's a misspelling.
    expect(wordIssues(["Handcrafted in Lisbon"], ["Handcraftec in Lisbon"])).toEqual([]);
    expect(wordIssues(["Single origin since 1998"], ["Single origin sinee 1998"])).toHaveLength(1);
  });

  it("treats an unsure reviewer as a pass", () => {
    expect(imageVerdict({ status: "pass", issues: [], scores: {}, wordsSeen: null }).decision).toBe(
      "pass",
    );
  });

  it("has a threshold for every axis", () => {
    for (const axis of RUBRIC_AXES) expect(REPAIR_BELOW[axis]).toBeGreaterThan(0);
  });
});
