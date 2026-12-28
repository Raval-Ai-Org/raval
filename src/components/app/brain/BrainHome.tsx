"use client";
// BrainHome — the four brains feeding one strategy, at a glance.
// Presentational: everything it shows comes in as props (BrainOverview), so
// /brain-lab can render it with sample data.
//
// Layout note: blocks here are <div>s, not <section>s — the app's global
// rhythm rule adds a gap between sibling sections, which breaks a grid.
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, ChevronRight, Lock } from "@/components/icons";
import { dsFocus, dsGhostBtn, dsPrimaryBtn } from "@/components/app/surface/buttons";
import {
  BRAINS,
  BRAIN_META,
  ago,
  type BrainCard,
  type BrainId,
  type BrainOverview,
  type BrainSection,
  type BrainUpdate,
} from "@/lib/brain/brain";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { BrainCharacter } from "./BrainCharacter";
import { BrainIcon, BrainMark } from "./BrainMark";
import { GoalCard } from "./home/GoalCard";
import { useTurns } from "./use-turns";

const EASE = [0.16, 1, 0.3, 1] as const;

export type BrainHomeProps = {
  overview: BrainOverview;
  /** Updates per brain this person hasn't seen yet. */
  news: Record<BrainId | "strategy", number>;
  /** Plan that unlocks a brain, when the current plan doesn't include it. */
  locked?: Partial<Record<BrainId, string>>;
  onOpen: (section: BrainSection) => void;
  /** Open Brand → Goal. Absent in places that only show the goal. */
  onEditGoal?: () => void;
};

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-foreground px-1 text-[11px] font-semibold leading-none text-background">
      {count > 9 ? "9+" : count}
    </span>
  );
}

/**
 * One brain: its character standing in its own colour, then its name, how much
 * it knows and one line of news. Pointing at the card makes the character act.
 */
function BrainTile({
  brain,
  card,
  news,
  lockedPlan,
  index,
  turn,
  onOpen,
}: {
  brain: BrainId;
  card: BrainCard;
  news: number;
  lockedPlan?: string;
  index: number;
  /** Goes up when it is this character's turn to act. */
  turn: number;
  onOpen: () => void;
}) {
  const reduce = useReducedMotionSafe();
  const [cue, setCue] = useState(0);
  const meta = BRAIN_META[brain];
  const line = lockedPlan ? `${lockedPlan} plan` : card.headline;
  const value = lockedPlan ? 0 : Math.max(0, Math.min(100, card.health));
  const tone = (pct: number) => `color-mix(in srgb, ${meta.color} ${pct}%, var(--ds-card-bg))`;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      onPointerEnter={() => setCue((n) => n + 1)}
      onFocus={() => setCue((n) => n + 1)}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: EASE }}
      whileHover={reduce ? undefined : { y: -3 }}
      aria-label={`${meta.label}: ${line}${news ? `, ${news} new` : ""}`}
      className={cn("ds-tile group relative flex h-full flex-col p-2 text-left", dsFocus)}
    >
      <span
        className="relative grid h-[124px] grid-cols-1 place-items-center overflow-hidden rounded-[16px] @3xl:h-[156px]"
        style={{ background: `linear-gradient(180deg, ${tone(7)}, ${tone(26)})` }}
      >
        <BrainCharacter
          brain={brain}
          rest="cue"
          cue={cue + turn}
          muted={!card.ready || !!lockedPlan}
          className="w-[124px] max-w-full transition-transform duration-500 ease-out group-hover:scale-[1.05] @3xl:w-[156px]"
        />
        {(news > 0 || lockedPlan) && (
          <span className="absolute right-2 top-2">
            {lockedPlan ? (
              <span className="grid size-6 place-items-center rounded-full bg-[var(--ds-card-bg)] shadow-sm">
                <Lock className="size-3.5" />
              </span>
            ) : (
              <Badge count={news} />
            )}
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col px-1.5 pb-2 pt-3 @sm:px-2">
        <span className="flex items-baseline justify-between gap-1 @sm:gap-2">
          <span className="truncate text-[13.5px] font-semibold leading-5 tracking-tight @sm:text-[15px]">
            {meta.label}
          </span>
          {!lockedPlan && card.ready && (
            <span className="text-[12px] font-semibold tabular-nums @sm:text-[13px]">{value}%</span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 min-h-10 text-[12.5px] leading-5 text-muted-foreground">
          {line}
        </span>
        <span className="mt-auto block pt-2.5" aria-hidden>
          <span
            className="block h-1.5 overflow-hidden rounded-full"
            style={{ background: tone(16) }}
          >
            <motion.span
              className="block h-full rounded-full"
              style={{ background: meta.color }}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${value}%` }}
              transition={{ duration: 0.9, delay: 0.2 + index * 0.07, ease: EASE }}
            />
          </span>
        </span>
      </span>
    </motion.button>
  );
}

/**
 * One stem down from each brain, a rail joining them, and a drop into the
 * strategy, with Mox on it: how much Mellox knows overall. Plain boxes on the
 * same grid as the cards, so every line sits exactly under a card's centre.
 */
function Flow({ shown, lit, known }: { shown: BrainId[]; lit: boolean[]; known: number }) {
  const columns = shown.length === 4 ? "grid-cols-4" : "grid-cols-3";
  return (
    <div className="relative hidden h-[72px] @2xl:block">
      <div className={cn("grid h-4 gap-3", columns)}>
        {lit.map((on, i) => (
          <span key={i} className="flex justify-center">
            <motion.span
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.3, delay: 0.25 + i * 0.06, ease: EASE }}
              className="h-full w-px origin-top"
              style={{ background: on ? BRAIN_META[shown[i]].color : "var(--ds-tile-border)" }}
            />
          </span>
        ))}
      </div>
      {/* The rail runs between the first and last card centres. */}
      <div className={cn("grid gap-3", columns)}>
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.45, delay: 0.45, ease: EASE }}
          className="col-span-full h-px bg-[var(--ds-tile-border)]"
          style={{
            marginInline: `calc((100% - ${(lit.length - 1) * 0.75}rem) / ${lit.length * 2})`,
          }}
        />
      </div>
      <motion.span
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.3, delay: 0.7, ease: EASE }}
        className="absolute bottom-0 left-1/2 top-4 w-px origin-top -translate-x-1/2 bg-primary/60"
      />
      <motion.span
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.6 }}
        style={{ x: "-50%" }}
        className="absolute left-1/2 top-[22px] inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--ds-card-bg)] pl-1.5 pr-3.5 text-[13px] font-semibold tabular-nums shadow-[var(--ds-card-shadow)] ring-1 ring-[var(--ds-card-border)]"
      >
        <MoxFace mood={known >= 60 ? "happy" : "thinking"} size={26} />
        {known}% known
      </motion.span>
    </div>
  );
}

/** Shares are counted things: ink, one step lighter each. */
const tint = (i: number) => `hsl(var(--foreground) / ${Math.max(0.16, 0.9 - i * 0.22)})`;

function StrategyBar({
  strategy,
  news,
  onOpen,
}: {
  strategy: BrainOverview["strategy"];
  news: number;
  onOpen: () => void;
}) {
  const has = !!strategy.status;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.3, ease: EASE }}
      className="ds-tile h-full p-5"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex h-5 items-center gap-2">
            <h3 className="text-[15px] font-semibold leading-none tracking-tight">Strategy</h3>
            {strategy.status === "confirmed" && (
              <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[var(--ds-well-bg)] px-2 text-[11px] font-medium leading-none">
                <Check className="h-3 w-3" /> In use
              </span>
            )}
            {strategy.status === "draft" && (
              <span className="inline-flex h-5 items-center rounded-full bg-warning-surface px-2 text-[11px] font-medium leading-none text-warning">
                Draft
              </span>
            )}
            <Badge count={news} />
          </div>
          {has && <p className="mt-1.5 line-clamp-2 text-[14px]">{strategy.headline}</p>}
        </div>
        <button
          type="button"
          onClick={onOpen}
          className={cn(has ? dsGhostBtn : dsPrimaryBtn, "h-9 shrink-0 px-4 text-[13px]")}
        >
          {has ? (strategy.status === "draft" ? "Review" : "Open") : "Create"}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {strategy.pillars.length > 0 && (
        <div className="mt-4">
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {strategy.pillars.map((p, i) => (
              <motion.span
                key={p.title}
                className="h-full rounded-full"
                style={{ background: tint(i) }}
                initial={{ width: 0 }}
                animate={{ width: `${p.share}%` }}
                transition={{ duration: 0.7, delay: 0.45 + i * 0.08, ease: EASE }}
                title={`${p.title} ${p.share}%`}
              />
            ))}
          </div>
          <ul className="mt-3 divide-y divide-[var(--ds-card-border)]">
            {strategy.pillars.map((p, i) => (
              <li key={p.title} className="flex items-center gap-2.5 py-2.5 text-[13px] last:pb-0">
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: tint(i) }}
                />
                <span className="min-w-0 flex-1 truncate font-medium">{p.title}</span>
                <span className="font-semibold tabular-nums">{p.share}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!has && (
        // The outline of what will stand here once it is written.
        <div aria-hidden className="mt-4">
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {[35, 25, 20, 20].map((share, i) => (
              <span
                key={i}
                className="h-full rounded-full bg-[var(--ds-well-bg)]"
                style={{ width: `${share}%` }}
              />
            ))}
          </div>
          <div className="mt-3 divide-y divide-[var(--ds-card-border)]">
            {["w-2/5", "w-1/3", "w-1/2", "w-1/4"].map((width) => (
              <div key={width} className="flex items-center gap-2.5 py-3">
                <span className="size-2 rounded-full bg-[var(--ds-well-bg)]" />
                <span className={cn("h-2.5 rounded-full bg-[var(--ds-well-bg)]", width)} />
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function UpdateRow({
  update,
  fresh,
  onOpen,
  index = 0,
}: {
  update: BrainUpdate;
  fresh?: boolean;
  onOpen: () => void;
  index?: number;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index, 8) * 0.035, ease: EASE }}
      className="grid grid-cols-[minmax(0,1fr)_28px] items-center"
    >
      <button
        type="button"
        onClick={onOpen}
        title={update.detail || undefined}
        className={cn(
          "grid min-h-11 grid-cols-[28px_minmax(0,1fr)_32px] items-center gap-2 rounded-[14px] px-2 py-1.5 text-left transition-colors hover:bg-[var(--ds-well-bg)]",
          dsFocus,
        )}
      >
        <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-[var(--ds-well-bg)]">
          {update.brain === "strategy" ? (
            <BrainIcon size={16} />
          ) : (
            <BrainMark brain={update.brain} size={22} active={fresh} />
          )}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              "block truncate text-[14px] leading-5",
              fresh ? "font-semibold" : "font-medium",
            )}
          >
            {update.title}
          </span>
          {update.detail && <span className="sr-only">{update.detail}</span>}
        </span>
        <span className="text-right text-[11px] tabular-nums text-muted-foreground">
          {ago(update.at)}
        </span>
      </button>
      {update.url ? (
        <a
          href={update.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label="Open the source"
          title="Source"
          className={cn(
            "grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground",
            dsFocus,
          )}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      ) : (
        <span aria-hidden />
      )}
    </motion.li>
  );
}

function ColumnTitle({ children, count }: { children: string; count?: number }) {
  return (
    <div className="mb-2 flex h-6 items-center gap-2 px-2">
      <h3 className="ds-label">{children}</h3>
      {!!count && <span className="text-[11px] tabular-nums text-muted-foreground">{count}</span>}
    </div>
  );
}

export function BrainHome({ overview, news, locked = {}, onOpen, onEditGoal }: BrainHomeProps) {
  const shown = BRAINS.filter((b) => overview.brains[b].enabled);
  const known = Math.round(
    shown.reduce((sum, b) => sum + overview.brains[b].health, 0) / Math.max(1, shown.length),
  );
  // With no goal yet, what to do next fills the space beside the strategy.
  const beside = !overview.goal;
  const next = (
    <div role="region" aria-label="Next">
      <ColumnTitle count={overview.needs.length}>Next</ColumnTitle>
      {overview.needs.length ? (
        <ul className="space-y-2">
          {overview.needs.map((need, i) => (
            <motion.li
              key={need.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 + i * 0.05, ease: EASE }}
            >
              <button
                type="button"
                onClick={() => onOpen(need.brain)}
                className={cn(
                  "ds-tile ds-tile-hover grid min-h-[52px] w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2 text-left",
                  dsFocus,
                )}
              >
                <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-[var(--ds-well-bg)]">
                  {need.brain === "strategy" ? (
                    <BrainIcon size={16} />
                  ) : (
                    <BrainMark brain={need.brain} size={22} />
                  )}
                </span>
                <span className="min-w-0 text-[13px] font-medium leading-snug">{need.label}</span>
                <span className="rounded-full bg-[var(--ds-well-bg)] px-2.5 text-[12px] font-semibold leading-6 text-foreground">
                  {need.cta}
                </span>
              </button>
            </motion.li>
          ))}
        </ul>
      ) : (
        <div className="ds-tile grid min-h-[52px] grid-cols-[28px_minmax(0,1fr)] items-center gap-2.5 px-3 py-2">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--ds-well-bg)] text-foreground">
            <Check className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-medium">All set</span>
        </div>
      )}
    </div>
  );
  // One character acts at a time; an empty or locked brain waits.
  const turns = useTurns(shown.map((b) => overview.brains[b].ready && !locked[b]));
  return (
    // Laid out by its own width, not the screen's: the sidebar takes a share of it.
    <div className="@container mx-auto w-full max-w-[1040px] px-4 pb-10 pt-5 sm:px-6">
      <div
        className={cn(
          "grid auto-rows-fr grid-cols-2 gap-3",
          shown.length === 4 ? "@2xl:grid-cols-4" : "@2xl:grid-cols-3",
        )}
      >
        {shown.map((brain, i) => (
          <BrainTile
            key={brain}
            brain={brain}
            card={overview.brains[brain]}
            news={news[brain]}
            lockedPlan={locked[brain]}
            index={i}
            turn={turns[i] ?? 0}
            onOpen={() => onOpen(brain)}
          />
        ))}
      </div>
      <Flow shown={shown} lit={shown.map((b) => overview.brains[b].ready)} known={known} />
      <div className="h-3 @2xl:hidden" />

      <div className="grid gap-3 @3xl:grid-cols-2">
        <StrategyBar
          strategy={overview.strategy}
          news={news.strategy}
          onOpen={() => onOpen("strategy")}
        />
        {overview.goal ? <GoalCard goal={overview.goal} onEdit={onEditGoal} /> : next}
      </div>

      <div
        className={cn(
          "mt-6 grid items-start gap-6",
          !beside && "@3xl:grid-cols-[minmax(0,1fr)_300px]",
        )}
      >
        <div role="region" aria-label="What's new">
          <ColumnTitle count={overview.updates.length}>What's new</ColumnTitle>
          {overview.updates.length ? (
            <ul className="space-y-0.5">
              {overview.updates.slice(0, 8).map((update, i) => (
                <UpdateRow
                  key={update.id}
                  update={update}
                  index={i}
                  onOpen={() => onOpen(update.brain)}
                />
              ))}
            </ul>
          ) : (
            <p className="ds-well mx-2 rounded-[16px] px-4 py-6 text-center text-[13px] text-muted-foreground">
              Nothing new yet.
            </p>
          )}
        </div>

        {!beside && next}
      </div>
    </div>
  );
}
