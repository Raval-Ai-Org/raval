"use client";

// The kinds of campaign, grouped, as cards. Used on Campaigns home and as the
// first step of the designer. Hovering a card brings up its phases.
import { OFFERED_PLAYBOOKS as PLAYBOOKS, PLAYBOOK_GROUPS } from "@/lib/campaigns/playbooks";
import { cn } from "@/lib/utils";
import { CampaignArt } from "./CampaignArt";

export function Gallery({
  onPick,
  selected,
}: {
  onPick(type: string): void;
  selected?: string | null;
}) {
  return (
    <div className="space-y-9">
      {PLAYBOOK_GROUPS.map((g) => {
        const list = PLAYBOOKS.filter((p) => p.group === g.id);
        if (!list.length) return null;
        return (
          <div key={g.id}>
            <p className="ds-label mb-3">{g.label}</p>
            <div className="grid grid-cols-2 gap-3 @2xl/campaigns:grid-cols-3 @4xl/campaigns:grid-cols-4">
              {list.map((p) => {
                const on = selected === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`kind-${p.id}`}
                    aria-pressed={selected !== undefined ? on : undefined}
                    onClick={() => onPick(p.id)}
                    title={p.phases.map((ph) => ph.label).join(" → ")}
                    className={cn(
                      "group relative block rounded-[22px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    )}
                  >
                    {/* The picture says what it is; the line is for screen readers. */}
                    <CampaignArt
                      type={p.id}
                      size="cover"
                      className={cn(on && "ring-2 ring-foreground")}
                    />
                    <span className="mt-2.5 block px-1 text-[15px] font-semibold leading-snug">
                      {p.label}
                    </span>
                    <span className="sr-only">{p.line}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
