"use client";

// The small sample on Brain → Brand's Inspo tile: the brand's heading font on
// its main colour, and its other colours beside it.
import * as React from "react";
import type { BrandDna } from "@/hooks/use-brand-dna";
import { fontStack } from "@/lib/brand-look/fonts";
import { resolveLook } from "@/lib/brand-look/resolve";
import { paletteList, paletteOf, useLookFonts } from "@/components/app/brain/brand/look/preview";

export function InspoTilePreview({ dna }: { dna: BrandDna }) {
  const look = React.useMemo(() => resolveLook(dna as never), [dna]);
  useLookFonts(look);
  const c = paletteOf(look);
  const t = look.visual.typography ?? {};
  const rest = paletteList(look).filter((hex) => hex !== c.primary);
  return (
    <div className="flex h-full items-center gap-3">
      <div className="flex h-[76px] w-[104px] shrink-0 overflow-hidden rounded-[12px] ring-1 ring-[var(--ds-tile-border)]">
        <span
          className="grid flex-1 place-items-center text-[28px] leading-none"
          style={{
            background: c.primary,
            color: c.onPrimary,
            fontFamily: fontStack(t.heading),
            fontWeight: t.headingWeight ?? 700,
          }}
          aria-hidden
        >
          Aa
        </span>
        {rest.length > 0 && (
          <span className="flex w-6 flex-col" aria-hidden>
            {rest.slice(0, 4).map((hex) => (
              <span key={hex} className="flex-1" style={{ background: hex }} />
            ))}
          </span>
        )}
      </div>
      <div className="min-w-0 text-[12px] leading-snug text-muted-foreground">
        Look, voice and media
      </div>
    </div>
  );
}
