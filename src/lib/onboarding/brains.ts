// brains.ts — which of the four brains is at work during the onboarding scan,
// from what the scan really reported (pure, browser-safe).
import type { Discoveries } from "@/lib/brand-extract-events";
import type { BrainId } from "@/lib/brain/brain";

export type ScanState = "idle" | "loading" | "ok" | "error";

/** One short line about what was found so far, for the dock. */
export function foundSoFar(d: Discoveries): string | null {
  const bits: string[] = [];
  const colors = d.identity?.colors.length ?? 0;
  if (colors) bits.push(`${Math.min(colors, 6)} colours`);
  const pages = d.pages?.paths.length ?? 0;
  if (pages) bits.push(`${pages} pages`);
  const products = d.products?.products.length ?? 0;
  if (products) bits.push(`${products} ${products === 1 ? "product" : "products"}`);
  const rivals = d.market?.competitors ?? 0;
  if (rivals) bits.push(`${rivals} ${rivals === 1 ? "competitor" : "competitors"}`);
  return bits.length ? bits.join(" · ") : null;
}

/**
 * The brain at work right now, for the one character on stage. The research
 * phase feeds two brains, so `turn` alternates between them; everywhere else
 * one brain has the stage to itself.
 */
export function brainAtWork(status: ScanState, phase: number, turn = 0): BrainId {
  if (status !== "loading") return "brand";
  if (phase === 2) return turn % 2 ? "competitors" : "market";
  return phase === 3 ? "audience" : "brand";
}
