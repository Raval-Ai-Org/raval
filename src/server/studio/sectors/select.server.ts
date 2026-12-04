// select.server.ts — the sector lines a piece gets (Round 9 sectors pack,
// ADR-0053). Facts and taste about this kind of business, never menus: at
// most two short lines, picked by code. The playbooks are research with
// sources (docs/studio/research-2026-11/), compiled by
// scripts/sectors/build-sectors.mjs.
import "server-only";
import type { StudioContext } from "@/lib/studio/prompts";
import { sectorOf } from "@/lib/studio/sectors/kinds";
import { sectorMarketGroupOf, sectorMarketLabel } from "@/lib/studio/sectors/markets";
import { SECTOR_PLAYBOOKS } from "./data.generated";
import type { SectorPlaybook } from "./types";

const BY_ID = new Map(SECTOR_PLAYBOOKS.map((s) => [s.id, s]));

export function sectorPlaybook(
  ctx: Pick<StudioContext, "industry" | "brandText">,
): SectorPlaybook | null {
  const row = sectorOf(ctx.industry, ctx.brandText);
  return row ? (BY_ID.get(row.id) ?? null) : null;
}

export function sectorById(id: string | null | undefined): SectorPlaybook | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

/** Keeps a note fragment as a clause: no trailing full stop. */
const clause = (v: string) => v.trim().replace(/[.;]+$/, "");

/**
 * One line from the sector's note for the brand's market group (Round 10,
 * T11), or null when the sector has none for that country. Pictures get what
 * to show and the local cliché; words-only pieces the proof people trust and
 * the local offer habits. Short by construction (each field under 80).
 */
export function sectorMarketLine(
  s: SectorPlaybook,
  country: string | null | undefined,
  opts: { visual?: boolean } = {},
): string | null {
  const group = sectorMarketGroupOf(country);
  const note = group ? s.markets?.[group] : undefined;
  if (!group || !note) return null;
  const where = sectorMarketLabel(group);
  const parts =
    opts.visual === false
      ? [
          note.proof && `people trust ${clause(note.proof)}`,
          note.offer && `usual offers: ${clause(note.offer)}`,
        ]
      : [note.show && `show ${clause(note.show)}`, note.avoid && `avoid ${clause(note.avoid)}`];
  const body = parts.filter(Boolean).join("; ");
  return body ? `In ${where}: ${body}.` : null;
}

/**
 * The sector's lines in two parts. `lead` is what to show (or, for words-only
 * pieces, what buyers want), then the market note for the brand's country
 * when there is one; `rest` is the advertising rule, else the general
 * clichés (left out when the market note already names the local one), or
 * what buyers doubt. Without a market note this is exactly the Round 9 pair.
 */
export function sectorLineParts(
  ctx: Pick<StudioContext, "industry" | "brandText">,
  opts: { visual?: boolean; country?: string | null } = {},
): { lead: string[]; rest: string[] } {
  const s = sectorPlaybook(ctx);
  if (!s) return { lead: [], rest: [] };
  const label = s.label.toLowerCase().slice(0, 50);
  const market = sectorMarketLine(s, opts.country, { visual: opts.visual });
  if (opts.visual === false)
    return {
      lead: [`Buyers of a ${label} want: ${s.wants}`, ...(market ? [market] : [])],
      rest: [`They doubt: ${s.doubts}`],
    };
  const second = s.regulated
    ? `Advertising rule here: ${s.regulated}`
    : !market && s.cliches.length
      ? `Rings false for this business: ${s.cliches.join(", ")}.`
      : "";
  return {
    lead: [`For a ${label}, show the real thing: ${s.show}`, ...(market ? [market] : [])],
    rest: second ? [second] : [],
  };
}

/**
 * Pictures: what to show and what rings false (or the advertising rule that
 * binds it). Words-only pieces: what buyers want and doubt. With a country
 * whose market group has a note, that note comes second.
 */
export function sectorLinesFor(
  ctx: Pick<StudioContext, "industry" | "brandText">,
  opts: { visual?: boolean; country?: string | null } = {},
): string[] {
  const { lead, rest } = sectorLineParts(ctx, opts);
  return [...lead, ...rest];
}
