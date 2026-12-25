"use client";

// Home's lower sections (Mellox 2.0, ADR-0044): creator videos, what Mox knows,
// the next dates and questions to ask. Only what the sidebar and Create don't
// already show belongs here. Each card opens an existing place and nothing
// starts paid work: the Ask Mox chips only fill the message box.
//
// Presentational: HomeBento places it, ChatPanel wires it, `/home-lab`
// renders it with sample data.

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PlanLock } from "@/components/app/billing/billing-ui";
import { GradProgress } from "@/components/app/surface/MoxParts";
import {
  ArrowRight,
  Brain,
  CalendarDays,
  ImageIcon,
  Palette,
  Target,
  TrendingUp,
  Users,
  Compass,
} from "@/components/icons";
import type { PlanId } from "@/lib/billing/catalog";
import { emitAppEvent } from "@/lib/app-events";
import type { BrainOverview } from "@/lib/brain/brain";
import {
  askPrompts,
  brainTiles,
  comingUpCards,
  homeNeeds,
  latestUpdates,
  type BrainTileId,
} from "@/lib/home/explore";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { useBrandPictures } from "@/components/studio/BrandPictures";
import type { StudioType } from "@/lib/studio/formats";
import type { ComingUp } from "@/lib/studio/moments";
import type { StudioControls } from "@/lib/studio/jobs";
import { UGC_FORMAT_GROUPS, UGC_FORMATS } from "@/lib/ugc/formats";
import { cn } from "@/lib/utils";
import { CreatorPhone, NeedsAndNews } from "./HomeMotion";

export type HomeCreateChoice = StudioType | "ugc";
export type HomeCreateControls = Partial<
  Pick<StudioControls, "videoKind" | "videoMode" | "recapMotion">
>;

export type HomeCreate = {
  open: (choice: HomeCreateChoice, opts?: { controls?: HomeCreateControls }) => boolean;
  lockFor: (choice: HomeCreateChoice) => PlanId | null;
};

const rise = (i: number) => ({ ["--i" as string]: i }) as CSSProperties;

type Icon = ComponentType<{ className?: string }>;

/* ── Section heading ─────────────────────────────────────────────────── */

function SectionHead({
  title,
  line,
  action,
  index,
}: {
  title: string;
  line?: string;
  action?: { label: string; onClick: () => void };
  index: number;
}) {
  return (
    <div className="ds-rise mb-3 mt-10 flex items-end justify-between gap-3" style={rise(index)}>
      <div className="min-w-0">
        <h3 className="text-[16px] font-semibold tracking-[-0.012em]">{title}</h3>
        {line ? <p className="mt-0.5 text-[13px] text-muted-foreground">{line}</p> : null}
      </div>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-[var(--ds-well-bg)] hover:text-foreground max-md:h-10 max-md:px-3.5"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

/** A small pill inside a card that opens one exact format. */
function QuickPick({
  label,
  onClick,
  lock,
}: {
  label: string;
  onClick: () => void;
  lock?: PlanId | null;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative z-[1] inline-flex h-7 max-md:h-9 items-center gap-1 rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] px-3 text-[12px] font-medium text-foreground/80 transition-[background-color,border-color,color] duration-200 hover:border-foreground/20 hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98]"
    >
      {label}
      {lock ? <PlanLock plan={lock} /> : null}
    </button>
  );
}

/**
 * A card with a whole-card button behind it and its own buttons on top
 * (never a button inside a button).
 */
function LayeredCard({
  label,
  onClick,
  index,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  index: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("ds-card ds-card-hover ds-rise group relative overflow-hidden", className)}
      style={rise(index)}
    >
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="absolute inset-0 z-0 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      />
      {children}
    </div>
  );
}

/* ── Creator videos: faces and formats, previewed on the card ─────────── */

/** The playing Reel, then other kinds beside it, when no brand is known. */
const REELS = ["walk-and-talk", "cook-with-me", "subway-interview", "storytime"].map(
  (id) => `/ugc-formats/${id}.jpg`,
);

const FORMAT_COUNTS = UGC_FORMAT_GROUPS.map((g) => ({
  ...g,
  count: UGC_FORMATS.filter((f) => f.group === g.id).length,
})).filter((g) => g.count > 0);

function CreatorVideos({ create, index }: { create: HomeCreate; index: number }) {
  // Kinds of Reel that suit the brand, others tomorrow.
  const [playing, ...kinds] = useBrandPictures()?.reels ?? REELS;
  const lock = create.lockFor("ugc");
  return (
    <>
      <SectionHead index={index} title="Creator videos" line="A creator presents your product" />
      <LayeredCard
        label="Make a creator video"
        onClick={() => create.open("ugc")}
        index={index + 1}
        className="p-5 @xl:p-6"
      >
        <div className="pointer-events-none relative flex flex-col gap-5 @2xl:flex-row @2xl:items-center">
          <div className="min-w-0 flex-1">
            <h4 className="flex flex-wrap items-center gap-2 text-[19px] font-semibold tracking-[-0.018em]">
              Pick a creator, add your product
              {lock && <PlanLock plan={lock} />}
            </h4>
            <p className="mt-1 max-w-[46ch] text-[13px] leading-snug text-muted-foreground">
              Mox writes the script in your voice. You edit any line first.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {FORMAT_COUNTS.map((g) => (
                <span
                  key={g.id}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--ds-well-bg)] px-3 text-[12px] font-medium text-foreground/80"
                >
                  {g.label}
                  <span className="tabular-nums text-muted-foreground">{g.count}</span>
                </span>
              ))}
            </div>
          </div>
          {/* A Reel playing, then other kinds of Reel, side by side. */}
          <div className="flex shrink-0 items-center gap-2.5" aria-hidden>
            <CreatorPhone photo={playing} hook="Wait till you see this" />
            {kinds.map((src, i) => (
              <img
                key={src}
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                width={96}
                height={168}
                className={cn(
                  "h-[168px] w-[96px] rounded-[16px] object-cover",
                  // A phone fits three side by side.
                  i > 1 && "hidden @lg:block",
                )}
              />
            ))}
          </div>
        </div>
      </LayeredCard>
    </>
  );
}

/* ── Your brand's brain ──────────────────────────────────────────────── */

const BRAIN_ICON: Record<BrainTileId, Icon> = {
  brand: Palette,
  audience: Users,
  competitors: Target,
  market: TrendingUp,
  strategy: Compass,
};

function BrainTiles({ overview, index }: { overview?: BrainOverview | null; index: number }) {
  const tiles = brainTiles(overview);
  const openBrain = (section: BrainTileId) => emitAppEvent("open:brain", { section });
  return (
    <>
      <SectionHead
        index={index}
        title="Your brand's brain"
        line="What Mox knows and uses in every piece"
        action={{ label: "Open Brain", onClick: () => emitAppEvent("open:brain") }}
      />
      <div className="ds-rise mb-2.5 empty:hidden">
        <NeedsAndNews
          needs={homeNeeds(overview)}
          updates={latestUpdates(overview)}
          onOpen={openBrain}
        />
      </div>
      {/* One panel, one row per brain: read down it, press the one you want. */}
      <div className="ds-card ds-rise overflow-hidden" style={rise(index + 1)}>
        <div className="-mb-px grid grid-cols-1 @2xl:grid-cols-2">
          {tiles.map((t) => (
            <BrainRow
              key={t.id}
              Icon={BRAIN_ICON[t.id]}
              label={t.label}
              line={t.line}
              facts={t.facts}
              health={t.health}
              onClick={() => openBrain(t.id)}
            />
          ))}
          <BrainRow
            Icon={ImageIcon}
            label="Inspo"
            line="Pictures you love, your look and your voice"
            facts={[]}
            health={null}
            onClick={() => emitAppEvent("open:inspo")}
          />
        </div>
      </div>
    </>
  );
}

function BrainRow({
  Icon,
  label,
  line,
  facts,
  health,
  onClick,
}: {
  Icon: Icon;
  label: string;
  line: string;
  facts: string[];
  health: number | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-w-0 items-start gap-3.5 border-b border-[var(--ds-card-border)] p-4 text-left transition-colors duration-200 hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary @2xl:p-5 @2xl:odd:border-r"
    >
      <Icon className="mt-px size-5 shrink-0 text-foreground/80" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-3">
          <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold tracking-[-0.01em]">
            {label}
          </span>
          {health !== null ? (
            <GradProgress value={health} label={`${label} filled in`} className="w-14 shrink-0" />
          ) : null}
        </span>
        <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-muted-foreground">
          {line}
        </span>
        {facts.length ? (
          <span className="mt-1.5 block truncate text-[12px] font-medium text-foreground/75">
            {facts.join(" · ")}
          </span>
        ) : null}
      </span>
    </button>
  );
}

/* ── Coming up (Round 10) ────────────────────────────────────────────── */

/**
 * The next dates that fit the brand (free, pure dates). Create opens Studio
 * with a brief that offers the moment; Plan campaign opens the designer on
 * the matching kind and date. Nothing is made until a person presses Generate.
 */
function ComingUpSection({ moments, index }: { moments?: ComingUp[] | null; index: number }) {
  const cards = comingUpCards(moments);
  if (!cards.length) return null;
  return (
    <>
      <SectionHead
        index={index}
        title="Coming up"
        line="Dates your customers mark, with a way to make them yours"
        action={{ label: "Calendar", onClick: () => emitAppEvent("open:content-calendar") }}
      />
      <div className="grid grid-cols-1 gap-2.5 @2xl:grid-cols-3" data-testid="home-coming-up">
        {cards.map((c, i) => (
          <div
            key={c.id}
            style={rise(index + 1 + i)}
            className="ds-card ds-rise flex min-w-0 flex-col gap-2 p-4"
          >
            <span className="flex items-center gap-2 text-[11.5px] font-semibold text-muted-foreground">
              <CalendarDays className="size-3.5 shrink-0 text-primary-ink" />
              {c.when}
            </span>
            <span className="truncate text-[14px] font-semibold">{c.name}</span>
            <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">
              {c.line}
            </span>
            <span className="mt-auto flex flex-wrap gap-1.5 pt-1">
              <QuickPick
                label="Create"
                onClick={() =>
                  emitAppEvent("open:canvas", {
                    type: "image",
                    mode: "draft",
                    brief: c.brief,
                    ideaSource: "season",
                  })
                }
              />
              <QuickPick
                label="Plan campaign"
                onClick={() =>
                  emitAppEvent("open:campaigns", {
                    type: c.kind,
                    prefill: { name: c.name, keyDate: c.date },
                  })
                }
              />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Ask Mox ─────────────────────────────────────────────────────────── */

function AskMox({
  pulse,
  onAsk,
  index,
}: {
  pulse?: WorkspacePulse | null;
  onAsk: (text: string) => void;
  index: number;
}) {
  const asks = askPrompts(pulse);
  return (
    <>
      <SectionHead index={index} title="Ask Mox" line="Tap one to put it in the message box" />
      <div className="ds-rise grid grid-cols-1 gap-2 @xl:grid-cols-2" style={rise(index + 1)}>
        {asks.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onAsk(q)}
            className="group flex items-center gap-2.5 rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] py-2 pl-2 pr-3 text-left text-[13px] font-medium transition-colors duration-200 hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--ds-well-bg)]">
              <Brain className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1 truncate">{q}</span>
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>
    </>
  );
}

/* ── All of it ───────────────────────────────────────────────────────── */

export function HomeExplore({
  create,
  onAsk,
  brain,
  pulse,
  comingUp,
}: {
  create: HomeCreate;
  /** Puts a question in the message box; never sends it. */
  onAsk?: (text: string) => void;
  /** The free Brain overview, for real lines and numbers on the tiles. */
  brain?: BrainOverview | null;
  pulse?: WorkspacePulse | null;
  /** The next dates that fit the brand (moments.ts `comingUp`); hidden when empty. */
  comingUp?: ComingUp[] | null;
}) {
  return (
    <>
      <Reveal>
        <CreatorVideos create={create} index={0} />
      </Reveal>
      <Reveal>
        <BrainTiles overview={brain} index={0} />
      </Reveal>
      {comingUp?.length ? (
        <Reveal>
          <ComingUpSection moments={comingUp} index={0} />
        </Reveal>
      ) : null}
      {onAsk ? (
        <Reveal>
          <AskMox pulse={pulse} onAsk={onAsk} index={0} />
        </Reveal>
      ) : null}
    </>
  );
}

/**
 * A section's cards rise when it scrolls into view, not on load, so the
 * stagger is short and seen. Without IntersectionObserver it shows at once;
 * reduced motion skips the animation (the `ds-rise` rule) and just shows it.
 */
function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-shown={shown || undefined}
      className={cn(!shown && "[&_.ds-rise]:![animation:none] [&_.ds-rise]:opacity-0")}
    >
      {children}
    </div>
  );
}
