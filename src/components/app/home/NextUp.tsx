"use client";

// Home's first box once Start here is finished: a few things worth doing next
// for this brand (`homeSuggestions`). Each row opens the place where it is
// done; nothing starts or costs anything here.
import type { ComponentType } from "react";
import { BrainMark } from "@/components/app/brain/BrainMark";
import { CardArrow } from "@/components/app/surface/MoxParts";
import { AppLogo } from "@/components/brand/AppLogo";
import { Image as ImageIcon, Megaphone, Palette, Compass } from "@/components/icons";
import { emitAppEvent } from "@/lib/app-events";
import { BRAINS, type BrainId } from "@/lib/brain/brain";
import type { Suggestion } from "@/lib/home/command-center";

type Icon = ComponentType<{ className?: string }>;

const ICON: Record<"look" | "campaigns" | "post", Icon> = {
  look: Palette,
  campaigns: Megaphone,
  post: ImageIcon,
};

/** A brain's own character, a service's real logo, else a plain icon. */
function SuggestionMark({ go }: { go: Suggestion["go"] }) {
  if (go.to === "social") return <AppLogo app="instagram" name="Instagram" size={32} />;
  if (go.to === "google")
    return <AppLogo app="googleanalytics" name="Google Analytics" size={32} />;
  if (go.to === "brain") {
    if ((BRAINS as readonly string[]).includes(go.section))
      return <BrainMark brain={go.section as BrainId} size={36} still />;
    return <Compass className="size-[22px]" />;
  }
  const Icon = ICON[go.to];
  return <Icon className="size-[22px]" />;
}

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
        {items.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => openSuggestion(s)}
              className="group flex h-14 w-full items-center gap-2.5 rounded-2xl border border-[var(--ds-card-border)] px-1.5 text-left transition hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="grid size-9 shrink-0 place-items-center">
                <SuggestionMark go={s.go} />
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
        ))}
      </ul>
    </div>
  );
}
