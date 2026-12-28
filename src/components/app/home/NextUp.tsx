"use client";

// Home's first box once Start here is finished: a few things worth doing next
// for this brand (`homeSuggestions`). Each row opens the place where it is
// done; nothing starts or costs anything here.
import type { ComponentType } from "react";
import { CardArrow } from "@/components/app/surface/MoxParts";
import {
  Brain,
  Globe,
  Image as ImageIcon,
  Megaphone,
  Palette,
  Share2,
  Users,
  Target,
  Compass,
  TrendingUp,
} from "@/components/icons";
import { emitAppEvent } from "@/lib/app-events";
import type { Suggestion } from "@/lib/home/command-center";

type Icon = ComponentType<{ className?: string }>;

const BRAIN_ICON: Record<string, Icon> = {
  brand: Brain,
  audience: Users,
  competitors: Target,
  market: TrendingUp,
  strategy: Compass,
};
const ICON: Record<Exclude<Suggestion["go"]["to"], "brain">, Icon> = {
  look: Palette,
  social: Share2,
  google: Globe,
  campaigns: Megaphone,
  post: ImageIcon,
};

export function openSuggestion({ go }: Suggestion) {
  if (go.to === "brain") emitAppEvent("open:brain", { section: go.section, tab: go.tab });
  else if (go.to === "look") emitAppEvent("open:inspo", { section: "board" });
  else if (go.to === "social") emitAppEvent("open:settings", { section: "accounts" });
  else if (go.to === "google")
    emitAppEvent("open:settings", { section: "connectors", connector: "google" });
  else if (go.to === "campaigns") emitAppEvent("open:campaigns", undefined);
  else emitAppEvent("open:canvas", { type: "image", mode: "draft", brief: go.brief });
}

export function NextUpCard({ items }: { items: Suggestion[] }) {
  return (
    <div className="ds-card flex h-full flex-col p-5" data-testid="home-next">
      <h3 className="mb-3 text-[22px] font-semibold leading-8 tracking-[-0.02em]">Next up</h3>
      <ul data-touch-rows className="flex flex-col gap-1">
        {items.map((s) => {
          const Icon = s.go.to === "brain" ? BRAIN_ICON[s.go.section] : ICON[s.go.to];
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => openSuggestion(s)}
                className="group flex h-14 w-full items-center gap-2.5 rounded-2xl border border-[var(--ds-card-border)] px-1.5 text-left transition hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="grid size-9 shrink-0 place-items-center">
                  <Icon className="size-[22px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold leading-tight">
                    {s.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                    {s.line}
                  </span>
                </span>
                <CardArrow />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
