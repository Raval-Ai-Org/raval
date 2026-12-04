// market.server.ts — the brand's market for the moments calendar and the
// market norms (Round 10). Behind the `culture` skill pack: with it off every
// answer is "no country", so callers keep the original global calendar and
// prompts stay byte-identical.
//
// The country is the person's Main market (`dna.look.market.country`), else
// read from the site's domain, a phone or WhatsApp number in Brand DNA, an
// address, then the content language (markets.ts, pure). The brand's sector
// adds the moments its playbook names (sectors/data.generated.ts, read-only).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { creativeSkillsFor } from "@/lib/feature-flags";
import {
  addressInDna,
  countryOf,
  marketNorms,
  marketNormsLines,
  phonesInDna,
  type MarketChoice,
} from "@/lib/studio/markets";
import { sectorMomentKeys } from "@/lib/studio/moments";
import { sectorOf } from "@/lib/studio/sectors/kinds";
import { sectorById } from "@/server/studio/sectors/select.server";
import { readBrandDna } from "@/server/workspaces/brand-dna.server";

export type BrandMarket = {
  /** ISO country, or null (flag off or nothing known). */
  country: string | null;
  /** The brand's sector parent (kinds.generated.ts), for fitting moments. */
  sectorParent: string | null;
  /** Calendar keys the brand's sector playbook names, offered first. */
  prefer: string[];
  /** The person's own market choices (dna.look.market). */
  choice: MarketChoice | null;
};

const NONE: BrandMarket = { country: null, sectorParent: null, prefer: [], choice: null };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Pure half: the market from Brand DNA and the workspace row. */
export function marketFromDna(args: {
  dna: Record<string, unknown> | null | undefined;
  website?: string | null;
  industry?: string | null;
}): BrandMarket {
  const dna = args.dna ?? {};
  const look = (dna.look ?? {}) as { market?: MarketChoice; writing?: { language?: unknown } };
  const choice = look.market && typeof look.market === "object" ? look.market : null;
  const country = countryOf({
    chosen: choice?.country ?? null,
    website: args.website ?? str(dna.websiteUrl) ?? str(dna.website),
    phones: phonesInDna(dna),
    address: addressInDna(dna),
    language: str(look.writing?.language),
  });
  const industry = args.industry ?? str(dna.industry);
  const row = sectorOf(industry, str(dna.description) ?? str(dna.products));
  const sector = row ? sectorById(row.id) : null;
  return {
    country,
    sectorParent: row?.parent ?? null,
    prefer: sectorMomentKeys(sector?.moments ?? []),
    choice,
  };
}

const admin = () => supabaseAdmin as unknown as SupabaseClient;

/**
 * The brand's market by the VERIFIED workspace id. Flag `culture` off, or a
 * failed read: no country (the global calendar). Never throws.
 */
export async function brandMarket(
  workspaceId: string,
  opts: {
    dna?: Record<string, unknown> | null;
    website?: string | null;
    industry?: string | null;
  } = {},
): Promise<BrandMarket> {
  if (!creativeSkillsFor(workspaceId).culture) return NONE;
  try {
    const [dna, ws] = await Promise.all([
      opts.dna !== undefined
        ? Promise.resolve(opts.dna)
        : readBrandDna(admin(), workspaceId)
            .then((r) => r?.dna ?? null)
            .catch(() => null),
      opts.website !== undefined
        ? Promise.resolve({ website_url: opts.website, industry: opts.industry ?? null })
        : admin()
            .from("workspaces")
            .select("website_url, industry")
            .eq("id", workspaceId)
            .maybeSingle()
            .then(
              (r) => r.data as { website_url?: string | null; industry?: string | null } | null,
            ),
    ]);
    return marketFromDna({
      dna,
      website: ws?.website_url ?? null,
      industry: opts.industry ?? ws?.industry ?? null,
    });
  } catch {
    return NONE;
  }
}

/** The market norms as writer lines, or [] (flag off or no country). */
export async function marketNormsBlock(
  workspaceId: string,
  dna?: Record<string, unknown> | null,
): Promise<string> {
  const market = await brandMarket(workspaceId, dna !== undefined ? { dna } : {});
  const norms = marketNorms(market.country, market.choice);
  return norms
    ? `Market norms:\n${marketNormsLines(norms)
        .map((l) => `- ${l}`)
        .join("\n")}`
    : "";
}
