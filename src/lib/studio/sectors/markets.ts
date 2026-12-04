// sectors/markets.ts — which market group a sector note is for (Round 10,
// T11). Pure and browser-safe. The groups and the country table are the one
// list in src/lib/studio/markets.ts; this file only names the group ids a
// sector playbook may carry a note for, and the Tier 1 groups noted first.
// The server picks the brand's group from its country code and passes at
// most one line, only behind the `sectors` skill pack (ADR-0053).
import { MARKET_GROUPS } from "@/lib/studio/markets";

export type SectorMarketGroup = string;

/** Every group id a sector note may use (the markets list's own ids). */
export const SECTOR_MARKET_GROUPS: readonly string[] = MARKET_GROUPS.map((g) => g.id);

/** Tier 1 groups get notes first (Round 10 plan, section O). */
export const TIER1_MARKET_GROUPS: readonly string[] = [
  "north-america",
  "uk-ireland",
  "western-europe",
  "gulf",
  "south-asia",
  "southeast-asia",
  "east-asia",
  "latin-america",
];

/** The market group id for an ISO country code ("AE", "gb"; "UK" accepted), or null. */
export function sectorMarketGroupOf(country: string | null | undefined): string | null {
  const code = (country ?? "").trim().toUpperCase();
  if (!code) return null;
  const c = code === "UK" ? "GB" : code;
  return MARKET_GROUPS.find((g) => g.countries.includes(c))?.id ?? null;
}

/** "the Gulf", "North America": the group's label for a prompt line. */
export function sectorMarketLabel(group: string): string {
  return MARKET_GROUPS.find((g) => g.id === group)?.label ?? group;
}
