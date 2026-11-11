import { describe, expect, it } from "vitest";
import { PRIORITY_HEADING, assemblePrompt, leadWith } from "./assemble";

const lines = (n: number, w = 60) =>
  Array.from({ length: n }, (_, i) => `${i}`.padEnd(w, "x")).join("\n");

describe("assemblePrompt", () => {
  it("keeps everything when it fits", () => {
    const out = assemblePrompt([
      { id: "a", text: "one", priority: "must" },
      { id: "b", text: "two", priority: "low" },
    ]);
    expect(out.prompt).toBe("one\n\ntwo");
    expect(out.trimmed).toEqual([]);
  });

  it("never touches a must-keep section and trims low before high", () => {
    const must = "REPAIR: fix the label";
    const out = assemblePrompt(
      [
        { id: "task", text: must, priority: "must" },
        { id: "builder", text: lines(60), priority: "high", shrink: "tail" },
        { id: "brand", text: lines(60), priority: "low" },
      ],
      2_000,
    );
    expect(out.prompt.startsWith(must)).toBe(true);
    expect(out.prompt.length).toBeLessThanOrEqual(2_000);
    expect(out.trimmed[0]).toBe("brand");
    expect(out.prompt).toContain("0".padEnd(60, "x"));
  });

  it("shortens a tail section by whole lines", () => {
    const out = assemblePrompt(
      [{ id: "b", text: lines(100), priority: "high", shrink: "tail" }],
      1_000,
    );
    expect(out.prompt.length).toBeLessThanOrEqual(1_000);
    for (const line of out.prompt.split("\n")) expect(line).toHaveLength(60);
  });

  it("drops empty sections", () => {
    expect(
      assemblePrompt([
        { id: "a", text: "", priority: "must" },
        { id: "b", text: null, priority: "low" },
        { id: "c", text: "x", priority: "low" },
      ]).prompt,
    ).toBe("x");
  });
});

describe("leadWith", () => {
  it("puts the note first and keeps it when the base is too long", () => {
    const base = lines(400);
    const out = leadWith(["- the bottle cap is warped"], base);
    expect(out.startsWith(PRIORITY_HEADING)).toBe(true);
    expect(out).toContain("the bottle cap is warped");
    expect(out.length).toBeLessThanOrEqual(9_500);
  });

  it("returns the base unchanged with no notes", () => {
    expect(leadWith([null, ""], "base")).toBe("base");
  });
});
