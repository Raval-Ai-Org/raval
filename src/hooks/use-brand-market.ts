"use client";

// The brand's market in the browser (Round 10): the person's Main market,
// else read from the site's domain, a phone in Brand DNA, an address or the
// content language (markets.ts, pure). Used by the calendar, which shows a
// person their own country's dates; prompts get the country on the server only,
// behind the `culture` skill pack (src/server/studio/market.server.ts).
import { useMemo } from "react";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { addressInDna, countryOf, phonesInDna } from "@/lib/studio/markets";
import { sectorOf } from "@/lib/studio/sectors/kinds";

export function useBrandMarket(workspaceId: string | null): {
  country: string | null;
  sectorParent: string | null;
} {
  const { dna } = useBrandDna(workspaceId);
  return useMemo(() => {
    const d = dna as unknown as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
    const country = countryOf({
      chosen: dna.look?.market?.country ?? null,
      website: dna.websiteUrl,
      phones: phonesInDna(d),
      address: addressInDna(d),
      language: dna.look?.writing?.language ?? null,
    });
    const row = sectorOf(str(d.industry), str(d.description));
    return { country, sectorParent: row?.parent ?? null };
  }, [dna]);
}
