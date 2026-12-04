"use client";

// Settings → Language: the brand's main market and its norms (Round 10). The
// country decides which dates the calendar, Studio and campaigns suggest;
// the norms (modest imagery, weekend, currency, numerals) reach writers.
// Every value starts at the country's default and a person can change it.
// Kept on the look as `dna.look.market`.
import { useMemo } from "react";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { tidyLook } from "@/lib/inspo/look";
import type { MarketStyle } from "@/lib/brand-look/spec";
import {
  COUNTRY_NAMES,
  MARKET_GROUPS,
  countryOf,
  marketNorms,
  phonesInDna,
  type Numerals,
} from "@/lib/studio/markets";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/lib/toast";

const WEEKENDS: { id: string; label: string; days: number[] }[] = [
  { id: "6,0", label: "Saturday and Sunday", days: [6, 0] },
  { id: "5,6", label: "Friday and Saturday", days: [5, 6] },
  { id: "0", label: "Sunday only", days: [0] },
  { id: "5", label: "Friday only", days: [5] },
];

const selectClass =
  "h-10 w-full rounded-full border border-border bg-background px-4 text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export function MainMarket({ workspaceId }: { workspaceId: string }) {
  const { dna, save } = useBrandDna(workspaceId);
  const chosen: MarketStyle = dna.look?.market ?? {};
  const detected = useMemo(
    () =>
      countryOf({
        website: dna.websiteUrl,
        phones: phonesInDna(dna),
        language: dna.look?.writing?.language ?? null,
      }),
    [dna],
  );
  const country = chosen.country ?? detected;
  const norms = marketNorms(country, chosen);

  const update = (next: MarketStyle, message?: string) => {
    const market = Object.fromEntries(
      Object.entries({ ...chosen, ...next }).filter(([, v]) => v !== undefined),
    ) as MarketStyle;
    save({ look: tidyLook({ ...(dna.look ?? {}), market }) });
    if (message) toast.success(message);
  };

  return (
    <div className="mt-8 space-y-4" data-testid="main-market">
      <div>
        <p className="ds-label">Main market</p>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          The dates Mox plans around and the habits it writes for.
        </p>
      </div>
      <select
        aria-label="Main market"
        className={selectClass}
        value={chosen.country ?? ""}
        onChange={(e) => {
          const value = e.target.value || undefined;
          // A new country brings its own defaults back.
          update(
            {
              country: value,
              modest: undefined,
              weekend: undefined,
              currency: undefined,
              numerals: undefined,
            },
            value
              ? `Mox will plan for ${COUNTRY_NAMES[value] ?? value}.`
              : "Mox will read your market from your site.",
          );
        }}
      >
        <option value="">
          {detected
            ? `Auto: ${COUNTRY_NAMES[detected] ?? detected}`
            : "Auto: from your website (none found yet)"}
        </option>
        {MARKET_GROUPS.map((g) => (
          <optgroup key={g.id} label={g.label}>
            {g.countries.map((c) => (
              <option key={c} value={c}>
                {COUNTRY_NAMES[c] ?? c}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {norms && (
        <div className="ds-tile space-y-3 p-4">
          <label className="flex items-center justify-between gap-3 text-[13.5px]">
            <span>
              Modest imagery
              <span className="block text-[12px] text-muted-foreground">
                Modest dress, no alcohol or nightlife in pictures.
              </span>
            </span>
            <Switch
              checked={norms.modest}
              onCheckedChange={(modest) => update({ modest })}
              aria-label="Modest imagery"
            />
          </label>
          <label className="block text-[13.5px]">
            Weekend
            <select
              className={`${selectClass} mt-1`}
              value={norms.weekend.join(",")}
              onChange={(e) =>
                update({ weekend: WEEKENDS.find((w) => w.id === e.target.value)?.days })
              }
            >
              {WEEKENDS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[13.5px]">
              Currency
              <input
                className={`${selectClass} mt-1 uppercase`}
                maxLength={3}
                defaultValue={norms.currency}
                key={norms.currency}
                onBlur={(e) => {
                  const v = e.target.value.trim().toUpperCase();
                  if (/^[A-Z]{3}$/.test(v) && v !== norms.currency) update({ currency: v });
                }}
              />
            </label>
            <label className="block text-[13.5px]">
              Numerals
              <select
                className={`${selectClass} mt-1`}
                value={norms.numerals}
                onChange={(e) => update({ numerals: e.target.value as Numerals })}
              >
                <option value="western">0 1 2 3</option>
                <option value="local">Local digits</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
