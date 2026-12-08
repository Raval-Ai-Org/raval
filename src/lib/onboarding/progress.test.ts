import { describe, expect, it } from "vitest";
import { readProgress, resumeStep } from "./progress";

const base = { mode: "site", step: "products", manualPart: "look" };

describe("onboarding progress", () => {
  it("reads what it kept and drops what it can't", () => {
    const p = readProgress({ ...base, edits: { about: "x", bad: 1 }, audience: ["a", 2] });
    expect(p?.edits).toEqual({ about: "x" });
    expect(p?.audience).toEqual(["a"]);
    expect(p?.manualPart).toBe("look");
    expect(readProgress(null)).toBeNull();
    expect(readProgress({ mode: "site", step: "connect" })).toBeNull();
  });

  it("reopens the same step, or the scan when nothing was read yet", () => {
    const p = readProgress(base)!;
    expect(resumeStep(p, true)).toBe("products");
    expect(resumeStep(p, false)).toBe("scan");
    expect(resumeStep({ ...p, step: "scan" }, true)).toBe("review");
    expect(resumeStep({ ...p, mode: "manual", step: "scan" }, false)).toBe("manual");
  });
});
