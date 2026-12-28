"use client";

// Home (Mellox 2.0, ADR-0044), Holo style: straight into a bento of cards and
// the real message box docked under it (ChatPanel keeps the box). Every card
// opens an existing place; nothing here starts paid work by itself.

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { CardArrow } from "@/components/app/surface/MoxParts";
import { PlanLock } from "@/components/app/billing/billing-ui";
import type { StudioType } from "@/lib/studio/formats";
import { emitAppEvent } from "@/lib/app-events";
import { celebrate } from "@/lib/celebrate";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { cn } from "@/lib/utils";
import { Heart, X } from "@/components/icons";
import { Mox } from "@/components/brand/mox/Mox";
import { FormatArt, type FormatArtKind } from "@/components/studio/FormatArt";
import { SwipePictures } from "@/components/studio/BrandPictures";
import { StartHereCard, type StartHereView } from "./StartHere";
import { HomeExplore, type HomeCreate, type HomeCreateChoice } from "./HomeExplore";
import type { BrainOverview } from "@/lib/brain/brain";
import type { ComingUp } from "@/lib/studio/moments";
import { rightNow } from "@/lib/home/explore";

/**
 * Holo's "Most popular" row: what people bring (a picture, their clips) and
 * the formats they reach for. Each opens an existing place; nothing is made
 * until Generate.
 */
const POPULAR: {
  id: string;
  choice: HomeCreateChoice | "animate";
  label: string;
  art: FormatArtKind;
  isNew?: boolean;
  /** Where the composer starts (a video kind or the person's own clips). */
  controls?: { videoMode?: "brand"; videoKind?: "product-motion" };
}[] = [
  {
    id: "creator",
    choice: "ugc",
    label: "Creator video",
    art: "creator",
  },
  {
    id: "product",
    choice: "video",
    label: "Product video",
    art: "product",
    controls: { videoKind: "product-motion" },
  },
  {
    id: "animate",
    choice: "animate",
    label: "Animate",
    art: "animate",
    isNew: true,
  },
  {
    id: "clips",
    choice: "video",
    label: "Your clips",
    art: "clips",
    isNew: true,
    controls: { videoMode: "brand" },
  },
  {
    id: "carousel",
    choice: "carousel",
    label: "Carousel",
    art: "carousel",
  },
];

/** A whole-card button. The hover (a quiet lift) lives in `ds-card-hover`. */
function OpenCard({
  children,
  className,
  style,
  onClick,
  label,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={style}
      className={cn(
        "ds-card ds-card-hover ds-rise group flex flex-col items-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** A format as a poster: what it makes, whole and upright, its name below. */
function Poster({
  label,
  art,
  tag,
  lock,
  index,
  onClick,
}: {
  label: string;
  art: FormatArtKind;
  tag?: string;
  lock?: ReactNode;
  index: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={rise(index)}
      className="ds-rise group flex min-w-0 flex-col justify-start rounded-[22px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span className="relative block w-full">
        <FormatArt
          kind={art}
          size="lg"
          className="aspect-[4/5] w-full rounded-[22px] shadow-[var(--ds-card-shadow)] transition-[transform,box-shadow] duration-[var(--ds-dur-hover)] ease-[var(--ds-ease)] [@media(hover:hover)]:group-hover:-translate-y-0.5 [@media(hover:hover)]:group-hover:shadow-[var(--ds-card-shadow-hover)]"
        />
        {/* One tag at most: the plan it needs, else what is new. */}
        {lock || tag ? (
          <span className="absolute right-2.5 top-2.5 flex rounded-full bg-white text-[11px] font-semibold text-black">
            {lock ?? <span className="px-2 py-0.5">{tag}</span>}
          </span>
        ) : null}
      </span>
      <span className="mt-3 truncate px-1 text-[14px] font-semibold tracking-[-0.01em]">
        {label}
      </span>
    </button>
  );
}

const rise = (i: number) => ({ ["--i" as string]: i }) as CSSProperties;

/** Start here is done and there is no Inbox: Mox says the brand is set up. */
function BrandReady() {
  return (
    <OpenCard
      label="Open Brain"
      onClick={() => emitAppEvent("open:brain")}
      className="relative h-full w-full min-h-[184px] overflow-hidden p-5 [animation:none] @xl:min-h-[220px]"
    >
      <h3 className="text-[22px] font-semibold tracking-[-0.02em]">Mox knows your brand</h3>
      <Mox pose="face" size={156} float={false} alt="" className="absolute bottom-4 right-5" />
      <CardArrow className="absolute bottom-5 left-5" />
    </OpenCard>
  );
}

/** Presentational: ChatPanel wires it, `/home-lab` renders it with sample data. */
export function HomeBento({
  start,
  create,
  onSwipe,
  autopilot,
  inbox,
  brain,
  onAsk,
  pulse,
  onOpenWaiting,
  comingUp,
}: {
  /** Opens the idea deck (any format, or blog topics). */
  onSwipe?: (type?: StudioType) => void;
  start: StartHereView;
  /** What is happening now (free read): the strip on top and Ask Mox. */
  pulse?: WorkspacePulse | null | undefined;
  /** Opens the place where the waiting posts are. */
  onOpenWaiting?: () => void;
  /** `useOpenCreate()`: starts a format, or says which plan it needs. */
  create: HomeCreate;
  /** The free Brain overview: real lines on the brain tiles. */
  brain?: BrainOverview | null;
  /** Puts a question in the message box (never sends it). */
  onAsk?: (text: string) => void;
  /** Home's Autopilot area (HomeAutopilot), under the top cards. */
  autopilot?: ReactNode;
  /**
   * Home's Inbox (HomeInbox): the first tile once Start here is done (in
   * "Mox knows your brand"'s old place; `fallback` when the Inbox is off),
   * else a chip in the Right now strip when something needs a person.
   */
  inbox?: (view: { variant: "tile" | "chip"; fallback?: ReactNode }) => ReactNode;
  /** The next dates that fit the brand (Round 10); the section hides when empty. */
  comingUp?: ComingUp[] | null;
}) {
  // Confetti only when Start here finishes while you watch, never on load.
  const wasComplete = useRef(start.complete);
  useEffect(() => {
    if (start.complete && !wasComplete.current) celebrate();
    wasComplete.current = start.complete;
  }, [start.complete]);

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-6 pt-4 md:px-8 md:pt-8">
      {/* Columns follow the canvas, not the window: with the Studio rail open
          the canvas is narrow, and three squeezed columns broke words apart. */}
      <div className="@container">
        <RightNow
          pulse={pulse}
          onOpenWaiting={onOpenWaiting}
          extra={!start.complete && inbox ? inbox({ variant: "chip" }) : null}
        />
        {/* Bento */}
        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          {!start.complete ? (
            <div className="ds-rise" style={rise(1)}>
              <StartHereCard start={start} />
            </div>
          ) : (
            <div className="ds-rise" style={rise(1)}>
              {inbox ? inbox({ variant: "tile", fallback: <BrandReady /> }) : <BrandReady />}
            </div>
          )}

          <OpenCard
            label="Swipe ideas"
            onClick={() => (onSwipe ? onSwipe() : create.open("social"))}
            style={rise(2)}
            className="min-h-[220px] !flex-row !items-stretch gap-5 p-6"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="block text-[22px] font-semibold tracking-[-0.02em]">
                Swipe ideas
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
            {/* The brand's own posts (else its trade's), turning one by one. */}
            <SwipePictures className="aspect-[64/83] h-[190px] shrink-0 self-center rounded-[18px] @xl:h-[272px]" />
          </OpenCard>
        </div>

        {/* Autopilot's own area (Holo): what it is doing, or the way to set it up. */}
        {autopilot ? (
          <div className="ds-rise mt-4" style={rise(3)}>
            {autopilot}
          </div>
        ) : null}

        {/* The formats people reach for; See all opens every one. */}
        <div className="ds-rise mb-4 mt-10 flex items-center justify-between" style={rise(4)}>
          <h3 className="text-[22px] font-semibold tracking-[-0.02em]">Create</h3>
          <button
            type="button"
            onClick={() => emitAppEvent("open:create-launcher")}
            className="rounded-full px-2.5 py-1 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-[var(--ds-well-bg)] hover:text-foreground max-md:h-10 max-md:px-3.5"
          >
            See all
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 @md:grid-cols-3 @3xl:grid-cols-6">
          {POPULAR.map((p, i) => {
            const lock = p.choice === "animate" ? null : create.lockFor(p.choice);
            return (
              <Poster
                key={p.id}
                index={5 + i}
                label={p.label}
                art={p.art}
                tag={p.isNew ? "New" : undefined}
                lock={lock ? <PlanLock plan={lock} /> : undefined}
                onClick={() =>
                  p.choice === "animate"
                    ? emitAppEvent("open:animate")
                    : create.open(p.choice, p.controls ? { controls: p.controls } : undefined)
                }
              />
            );
          })}
          {/* Blog topics to write about: the idea deck, articles only. */}
          <Poster
            index={5 + POPULAR.length}
            label="Blog ideas"
            art="article"
            onClick={() => (onSwipe ? onSwipe("article") : create.open("article"))}
          />
        </div>

        {/* Creator videos, the brain, dates and questions (scroll on). */}
        <HomeExplore
          create={create}
          onAsk={onAsk}
          brain={brain}
          pulse={pulse}
          comingUp={comingUp}
        />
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
  onOpenWaiting,
  extra,
}: {
  pulse?: WorkspacePulse | null;
  onOpenWaiting?: () => void;
  /** The Inbox chip; it draws nothing when nothing needs a person. */
  extra?: ReactNode;
}) {
  const items = rightNow(pulse);
  if (!items.length && !extra) return null;
  return (
    <div
      className="ds-rise -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] empty:hidden"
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
