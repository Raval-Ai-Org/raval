import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import cases from "../../../../evals/creative/cases.json";
import { runCreativeEval, type EvalCase } from "./eval";

// Free creative eval (ADR-0047). CREATIVE_EVAL_OUT=<file.json> also writes the
// report, which scripts/creative-eval-report.mjs turns into an HTML page.
const summary = runCreativeEval(cases.cases as EvalCase[]);
if (process.env.CREATIVE_EVAL_OUT)
  writeFileSync(process.env.CREATIVE_EVAL_OUT, JSON.stringify(summary, null, 2));

describe("creative eval, free checks", () => {
  it("covers 24 cases over pictures, ads and videos", () => {
    expect(summary.cases).toBe(24);
    const surfaces = new Set(summary.results.map((r) => r.surface));
    expect([...surfaces].sort()).toEqual(["ad", "hero", "post", "video"]);
  });

  it.each(summary.results.map((r) => [r.id, r] as const))("%s passes every new check", (_, r) => {
    for (const check of r.checks)
      expect({ id: check.id, next: check.next }).toEqual({
        id: check.id,
        next: true,
      });
  });

  it("is better than the old path where the old path can be measured", () => {
    for (const row of summary.checks) expect(row.next).toBeGreaterThanOrEqual(row.old);
    const repair = summary.checks.find((c) => c.id === "repair-note-survives-cut")!;
    expect(repair.old).toBe(0);
    expect(repair.next).toBe(repair.of);
  });

  it("spreads the cases over many kinds of creative", () => {
    expect(new Set(summary.results.map((r) => r.category)).size).toBeGreaterThanOrEqual(8);
  });
});
