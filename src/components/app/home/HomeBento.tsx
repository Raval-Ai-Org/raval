"use client";

// Home on the web (Mellox 2.0, ADR-0044): the brand's command center, kept
// short on purpose. Top to bottom: posts to approve, what is happening now,
// what to do next beside Swipe ideas, the real numbers beside what is new, and
// Autopilot. The message box is docked under it (ChatPanel keeps the box).
// Every card opens an existing place; nothing here starts paid work by itself,
// and nothing that the sidebar or Create already shows is repeated here.

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { emitAppEvent } from "@/lib/app-events";
import type { BrainOverview } from "@/lib/brain/brain";
import { celebrate } from "@/lib/celebrate";
import type { HomeResults, Suggestion } from "@/lib/home/command-center";
import { latestUpdates, rightNow } from "@/lib/home/explore";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { cn } from "@/lib/utils";
import { Heart, X } from "@/components/icons";
import { IdeaDeckPreview } from "@/components/studio/IdeaDeckPreview";
import type { IdeaLook } from "@/components/studio/IdeaVisual";
import type { StudioIdea } from "@/lib/studio/ideas";
import { ApprovalsRow, type ApprovalsRowProps } from "../approvals/ApprovalsRow";
import { LatelyCard, ResultsCard } from "./HomeResults";
import { NextUpCard } from "./NextUp";
import { StartHereCard, type StartHereView } from "./StartHere";

const rise = (i: number) => ({ ["--i" as string]: i }) as CSSProperties;

/** The brand's next ideas and how its cards look. */
export type HomeIdeas = { list: StudioIdea[]; look: IdeaLook };

function SwipeIdeas({ ideas, onSwipe }: { ideas: HomeIdeas; onSwipe: () => void }) {
  return (
    <button
      type="button"
      aria-label="Swipe ideas"
      onClick={onSwipe}
      className="ds-card ds-card-hover group flex h-full min-h-[220px] w-full items-stretch gap-5 p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[22px] font-semibold leading-8 tracking-[-0.02em]">Swipe ideas</span>
        <span className="mt-0.5 text-[14px] leading-snug text-muted-foreground text-balance">
          Posts Mox thought of for {ideas.look.brand || "your brand"}
        </span>
        {/* The deck's own two buttons: skip it, or keep it. */}
        <span aria-hidden className="mt-auto flex gap-2.5 pt-4">
          <span className="grid size-14 place-items-center rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] text-muted-foreground transition-transform duration-200 group-hover:-translate-x-0.5">
            <X className="size-6" />
          </span>
          <span className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-transform duration-200 group-hover:translate-x-0.5">
            <Heart className="size-6" />
          </span>
        </span>
      </span>
      {/* Its next ideas, drawn in its own colour with its own pictures. */}
      <IdeaDeckPreview
        ideas={ideas.list}
        look={ideas.look}
        className="mb-4 aspect-[4/5] h-[200px] shrink-0 self-center @xl:h-[250px]"
      />
    </button>
  );
}

/** Presentational: ChatPanel wires it, `/home-lab` renders it with sample data. */
export function HomeBento({
  start,
  next,
  results,
  ideas,
  onSwipe,
  autopilot,
  inbox,
  brain,
  pulse,
  onOpenWaiting,
  approvals,
}: {
  start: StartHereView;
  /** What to do next, once Start here is finished (`homeSuggestions`). */
  next: Suggestion[];
  /** The last 28 days (`homeResults`): null while it loads, undefined when it can't be read. */
  results?: HomeResults | null;
  /** The ideas on the Swipe ideas card (`homeIdeas`). */
  ideas: HomeIdeas;
  /** Opens the idea deck. */
  onSwipe: () => void;
  /** What is happening now (free read): the strip on top. */
  pulse?: WorkspacePulse | null | undefined;
  /** Opens the place where the waiting posts are. */
  onOpenWaiting?: () => void;
  /** The free Brain overview: what it found lately. */
  brain?: BrainOverview | null;
  /** Home's Autopilot area (HomeAutopilot). */
  autopilot?: ReactNode;
  /** The Inbox chip in the Right now strip; draws nothing when nobody waits. */
  inbox?: ReactNode;
  /** Posts to approve right here (ApprovalsRow, the same one the apps show). */
  approvals?: Omit<ApprovalsRowProps, "className"> | null;
}) {
  // Confetti only when Start here finishes while you watch, never on load.
  const wasComplete = useRef(start.complete);
  useEffect(() => {
    if (start.complete && !wasComplete.current) celebrate();
    wasComplete.current = start.complete;
  }, [start.complete]);
  const updates = latestUpdates(brain, 5);
  const setUp = !start.ready || !start.complete;
  const first = setUp || next.length > 0;

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-6 pt-4 md:px-8 md:pt-8">
      {/* Columns follow the canvas, not the window: with the Studio rail open
          the canvas is narrow, and squeezed columns broke words apart. */}
      <div className="@container">
        {approvals?.list.posts.length ? (
          <ApprovalsRow {...approvals} className="ds-rise mb-5" />
        ) : null}
        <RightNow
          pulse={pulse}
          // The posts themselves are right above: no chip to say so again.
          approving={Boolean(approvals?.list.posts.length)}
          onOpenWaiting={onOpenWaiting}
          extra={inbox}
        />
        <div className={cn("grid grid-cols-1 gap-4", first && "@xl:grid-cols-2")}>
          {first ? (
            <div className="ds-rise min-w-0" style={rise(1)}>
              {setUp ? <StartHereCard start={start} /> : <NextUpCard items={next} />}
            </div>
          ) : null}
          <div className="ds-rise min-w-0" style={rise(2)}>
            <SwipeIdeas ideas={ideas} onSwipe={onSwipe} />
          </div>
        </div>

        {results !== undefined || updates.length ? (
          <div className="ds-rise mt-4 grid grid-cols-1 gap-4 @3xl:grid-cols-5" style={rise(3)}>
            {results !== undefined ? (
              <ResultsCard
                results={results}
                wide={!updates.length}
                className={updates.length ? "@3xl:col-span-3" : "@3xl:col-span-5"}
              />
            ) : null}
            {updates.length ? (
              <LatelyCard
                updates={updates}
                className={results !== undefined ? "@3xl:col-span-2" : "@3xl:col-span-5"}
              />
            ) : null}
          </div>
        ) : null}

        {/* Autopilot's own area (Holo): what it is doing, or the way to set it up. */}
        {autopilot ? (
          <div className="ds-rise mt-4" style={rise(4)}>
            {autopilot}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * What is happening right now, from the free pulse: posts waiting, running
 * campaigns, the goal. Nothing shows when nothing is going on (or the read
 * failed), so a quiet brand never sees a row of zeros.
 */
function RightNow({
  pulse,
  approving,
  onOpenWaiting,
  extra,
}: {
  pulse?: WorkspacePulse | null;
  approving?: boolean;
  onOpenWaiting?: () => void;
  /** The Inbox chip; it draws nothing when nothing needs a person. */
  extra?: ReactNode;
}) {
  const items = rightNow(pulse).filter((item) => !approving || item.id !== "waiting");
  if (!items.length && !extra) return null;
  return (
    <div
      className="ds-rise -mx-1 mb-3 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] empty:hidden"
      style={rise(0)}
      aria-label="Right now"
      role="list"
    >
      {items.map((item) => {
        const open =
          item.id === "waiting"
            ? onOpenWaiting
            : item.id === "goal"
              ? () => emitAppEvent("open:brain", { section: "brand", tab: "goal" })
              : () =>
                  emitAppEvent("open:campaigns", {
                    campaignId: "campaignId" in item ? item.campaignId : undefined,
                  });
        return (
          <button
            key={item.id}
            role="listitem"
            type="button"
            onClick={open}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition-[background-color,border-color,scale] duration-200 active:scale-[0.98]",
              item.id === "waiting"
                ? "border-transparent bg-foreground text-background hover:bg-foreground/90"
                : "border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] hover:border-foreground/20",
            )}
          >
            {item.id === "waiting" ? (
              <span aria-hidden className="size-1.5 rounded-full bg-[var(--mox-green)]" />
            ) : null}
            <span className="max-w-[220px] truncate">{item.label}</span>
            {"detail" in item && item.detail ? (
              <span className="text-muted-foreground">· {item.detail}</span>
            ) : null}
          </button>
        );
      })}
      {extra}
    </div>
  );
}
