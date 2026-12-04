import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CREATIVE_SKILL_PACKS } from "@/lib/feature-flags";
import {
  SHIPPED_SKILL_PACKS,
  armPacks,
  clearedPacks,
  type BenchmarkResult,
} from "./creative-ship-gate";

const results = JSON.parse(
  readFileSync(path.resolve("evals/creative/benchmark-results.json"), "utf8"),
) as BenchmarkResult[];

describe("creative ship gate", () => {
  it("every shipped pack is a real pack that won a blind benchmark", () => {
    const cleared = clearedPacks(results);
    for (const pack of SHIPPED_SKILL_PACKS) {
      expect(CREATIVE_SKILL_PACKS).toContain(pack);
      expect(cleared.has(pack), `${pack} has no passing blind benchmark run`).toBe(true);
    }
  });

  it("keeps the results ledger well formed", () => {
    for (const r of results) {
      expect(typeof r.run).toBe("string");
      expect(r.arms).toHaveLength(2);
      expect(r.pairs).toBeGreaterThanOrEqual(0);
    }
  });

  it("reads packs from an arm name", () => {
    expect(armPacks("off")).toEqual([]);
    expect(armPacks("relevance+type+sectors")).toEqual(["relevance", "type", "sectors"]);
    expect(armPacks("culture@some/model")).toEqual(["culture"]);
    expect([
      ...clearedPacks([
        {
          run: "a",
          version: "1",
          arms: ["off", "culture"],
          pairs: 70,
          pass: true,
          worse: [],
          scoredAt: "",
        },
        {
          run: "b",
          version: "1",
          arms: ["off", "type"],
          pairs: 70,
          pass: false,
          worse: [],
          scoredAt: "",
        },
        {
          run: "c",
          version: "1",
          arms: ["off", "sectors"],
          pairs: 20,
          pass: true,
          worse: [],
          scoredAt: "",
        },
      ]),
    ]).toEqual(["culture"]);
  });
});
