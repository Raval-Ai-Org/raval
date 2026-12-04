"use client";
// CompetitorCard.tsx — one competitor at a glance: who they are, what they
// sell, and when something last changed. The whole card opens the details.
//
// A card only ever shows what was really found. A competitor that has not
// been researched yet says so; one whose site could not be read says why.
// Nothing is filled in with a plausible guess.
import * as React from "react";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/components/app/geo/geo-ui";
import { ArrowRight, RefreshCw, Spinner } from "@/components/icons";
import { RelationshipChip, SiteMark } from "./competitors-ui";
import type { CompetitorView } from "@/lib/competitors.functions";

export function CompetitorCard({
  competitor,
  onOpen,
  onRefresh,
  refreshing,
}: {
  competitor: CompetitorView;
  onOpen: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const profile = competitor.profile;
  const researching =
    competitor.profileStatus === "running" || competitor.profileStatus === "pending";

  return (
    <article className="ds-card ds-card-hover group relative flex h-full min-h-[240px] flex-col overflow-hidden transition-all duration-200 motion-safe:hover:-translate-y-0.5">
      {/* Cover: the brain's colour, the site's own icon big on it. */}
      <div
        className="relative h-20 shrink-0"
        style={{
          background:
            "radial-gradient(80% 120% at 85% 0%, color-mix(in srgb, #EE3445 30%, transparent), transparent 70%), linear-gradient(135deg, color-mix(in srgb, #EE3445 10%, transparent), color-mix(in srgb, #FE7032 6%, transparent))",
        }}
      >
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {competitor.unreadUpdates > 0 && (
            <span className="rounded-full bg-primary px-2.5 py-1 text-[11.5px] font-bold text-primary-foreground shadow-sm">
              {competitor.unreadUpdates} new
            </span>
          )}
          <RelationshipChip relationship={competitor.relationship} />
        </div>
        <span className="absolute -bottom-7 left-5 grid h-14 w-14 place-items-center overflow-hidden rounded-[18px] bg-[var(--ds-card-bg)] shadow-md ring-4 ring-[var(--ds-card-bg)]">
          <SiteMark domain={competitor.domain} size={44} />
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-4 pt-10">
        <h3 className="min-w-0 truncate text-[18px] font-bold tracking-[-0.02em] text-foreground">
          {/* The title is the card's main button; its hit area covers the card. */}
          <button
            type="button"
            onClick={onOpen}
            className="text-left after:absolute after:inset-0 after:rounded-[var(--ds-radius-tile,20px)] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary/40"
          >
            {competitor.name}
          </button>
        </h3>
        <div className="mt-0.5 truncate text-[13px] text-muted-foreground">{competitor.domain}</div>

        <div className="mt-3 flex-1">
          {profile?.products?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {profile.products.slice(0, 3).map((product) => (
                <span
                  key={product}
                  className="max-w-[170px] truncate rounded-full bg-[var(--ds-well-bg)] px-3 py-1.5 text-[12.5px] font-medium text-foreground/80"
                >
                  {product}
                </span>
              ))}
              {profile.products.length > 3 && (
                <span className="rounded-full px-1.5 py-1.5 text-[12.5px] font-semibold text-muted-foreground">
                  +{profile.products.length - 3}
                </span>
              )}
            </div>
          ) : profile?.summary ? (
            <p className="line-clamp-2 text-[13.5px] leading-snug text-foreground/80">
              {profile.summary}
            </p>
          ) : researching ? (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Spinner className="h-3.5 w-3.5 animate-spin" />
              Reading their site…
            </p>
          ) : competitor.profileStatus === "failed" ? (
            <p className="line-clamp-1 text-[13px] text-muted-foreground">
              {competitor.profileError ?? "We couldn't read this site."}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[12.5px] text-muted-foreground">
            <span
              aria-hidden
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                competitor.lastUpdateAt ? "bg-primary" : "bg-border",
              )}
            />
            {competitor.lastUpdateAt
              ? `Changed ${relativeTime(competitor.lastUpdateAt)}`
              : competitor.updatesCheckedAt
                ? `Checked ${relativeTime(competitor.updatesCheckedAt)}`
                : "Not checked yet"}
          </span>
          {/* Above the card's hit area, so it stays its own button. */}
          <div className="relative z-10 flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing || researching}
              className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground disabled:opacity-40"
              aria-label={`Look again at ${competitor.name}`}
              title="Look again"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            </button>
            <span
              aria-hidden
              className="grid h-8 w-8 place-items-center rounded-full bg-[var(--ds-well-bg)] text-foreground transition-transform group-hover:translate-x-0.5"
            >
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
