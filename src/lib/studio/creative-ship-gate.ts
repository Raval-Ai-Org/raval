// Round 10 ship gate (plan item A5): the creative skill packs Mellox runs with
// in production. A pack goes in this list only when a blind benchmark run in
// evals/creative/benchmark-results.json PASSED with it as the challenger arm
// (scripts/creative-benchmark/score.mjs writes that file). The test next to
// this file fails otherwise, so a creative change can't be switched on blind.
//
// Set the production env (FEATURE_FLAG_SKILLS_<PACK>_ENABLED=true) to match
// this list.
import type { CreativeSkillPack } from "@/lib/feature-flags";

export const SHIPPED_SKILL_PACKS: readonly CreativeSkillPack[] = [];

export type BenchmarkResult = {
  run: string;
  version: string;
  arms: [string, string];
  pairs: number;
  pass: boolean;
  worse: string[];
  scoredAt: string;
};

/** The packs a challenger arm turned on ("relevance+type", "off@model" → none). */
export function armPacks(arm: string): string[] {
  const part = arm.split("@")[0].trim();
  if (!part || part === "off") return [];
  return part
    .split("+")
    .map((p) => p.trim())
    .filter(Boolean);
}

/** A pack is cleared once a passing run's challenger arm included it. */
export function clearedPacks(results: readonly BenchmarkResult[]): Set<string> {
  const out = new Set<string>();
  for (const r of results)
    if (r.pass && r.pairs >= 64 && Array.isArray(r.arms) && r.arms[1])
      for (const pack of armPacks(r.arms[1])) out.add(pack);
  return out;
}
