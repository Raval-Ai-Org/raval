"use client";

// "Coming up: Eid al-Fitr in 12 days" (Round 10): the next moment that fits
// the brand, offered as one chip in the Studio composer and the idea deck. A
// press only fills the brief (never makes anything); the brief offers the
// moment, never forces it. Free: pure dates from the moments calendar.
import { useMemo } from "react";
import { CalendarDays } from "@/components/icons";
import { useBrandMarket } from "@/hooks/use-brand-market";
import { comingUp, comingUpLabel, momentBrief, type ComingUp } from "@/lib/studio/moments";
import { cn } from "@/lib/utils";

export function useComingUp(workspaceId: string | null, count = 1): ComingUp[] {
  const market = useBrandMarket(workspaceId);
  return useMemo(
    () =>
      comingUp(new Date(), {
        country: market.country,
        sectorParent: market.sectorParent,
        count,
        withinDays: 45,
      }),
    [market.country, market.sectorParent, count],
  );
}

export function ComingUpChip({
  workspaceId,
  onUse,
  className,
}: {
  workspaceId: string | null;
  /** Fills the brief with the moment's offer. */
  onUse: (brief: string, moment: ComingUp) => void;
  className?: string;
}) {
  const [next] = useComingUp(workspaceId);
  if (!next) return null;
  return (
    <button
      type="button"
      data-testid="coming-up-chip"
      onClick={() => onUse(momentBrief(next), next)}
      title={next.angle}
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-full bg-[var(--ds-well-bg)] px-2.5 py-1 font-medium text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <CalendarDays className="size-3.5 shrink-0 text-primary-ink" />
      <span className="truncate">Coming up: {comingUpLabel(next)}</span>
    </button>
  );
}
