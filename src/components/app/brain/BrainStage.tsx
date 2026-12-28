"use client";
// BrainStage — the one layout every brain uses, so Brand, Audience,
// Competitors and Market read as one place.
//
// The stage fills the canvas (like Brand's tile grid), scrolls on its own and
// lays out by its own width (`@container`), never the window's. A brain opens
// on `BrainHero`: Autopilot's hero card with the brain's own character and
// colour wash, one title, one short line, one action, and a row of big figures. What
// follows are big cards, not paragraphs.
import { useState, type ComponentType, type ReactNode } from "react";
import { motion } from "framer-motion";
import { BRAIN_META, type BrainId } from "@/lib/brain/brain";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
import { BrainCharacter } from "./BrainCharacter";
import { BrainMark } from "./BrainMark";

/** Full-canvas scroll area with the same padding as Brand. */
export function BrainStage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="h-full min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin [scrollbar-gutter:stable]">
      <div
        className={cn(
          "@container mx-auto w-full max-w-[1480px] px-4 pb-12 pt-4 sm:px-6 sm:pt-5",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export type BrainFigure = {
  label: string;
  value: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** Draws the figure in the warning colour (something waits). */
  attention?: boolean;
  onClick?: () => void;
};

/**
 * A brain's hero, Holo style: a coloured card with a small badge, one big
 * title, at most one
 * short line, big bare numbers, the action, and the brain's art on the right:
 * its character, acting, with the brain's own things floating around it (group
 * faces, competitor icons, keywords).
 */
export function BrainHero({
  brain,
  title,
  line,
  action,
  figures,
  orbit,
  busy = false,
  figuresTestId,
  children,
}: {
  brain: BrainId;
  title: ReactNode;
  line?: ReactNode;
  action?: ReactNode;
  figures?: BrainFigure[];
  /** Up to four small things that float around the art (faces, icons, words). */
  orbit?: ReactNode[];
  /** Work is running here: the character keeps acting and a light turns. */
  busy?: boolean;
  /** A test hook on the row of figures. */
  figuresTestId?: string;
  children?: ReactNode;
}) {
  const color = BRAIN_META[brain].color;
  return (
    <section
      aria-label={BRAIN_META[brain].label}
      className="ds-card @container/hero relative isolate overflow-hidden"
    >
      {/* The wash: the brain's colour, brightest behind the art. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(46% 120% at 84% 46%, color-mix(in srgb, ${color} 15%, transparent), transparent 72%)`,
        }}
      />
      <div className="grid items-center gap-x-4 gap-y-1 p-5 sm:p-7 @2xl/hero:grid-cols-[minmax(0,1fr)_320px] @4xl/hero:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ds-card-bg)]/80 py-1 pl-1.5 pr-3 text-[12px] font-semibold shadow-sm ring-1 ring-[var(--ds-card-border)] backdrop-blur">
            <BrainMark brain={brain} size={16} active={busy} />
            {BRAIN_META[brain].label} brain
          </span>
          <h2 className="mt-3 text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] sm:text-[30px]">
            {title}
          </h2>
          {line && <p className="mt-2 line-clamp-1 text-[14px] text-muted-foreground">{line}</p>}

          {figures && figures.length > 0 && (
            <div
              data-testid={figuresTestId}
              className="mt-6 flex flex-wrap items-stretch gap-x-2 gap-y-3"
            >
              {figures.map((figure, i) => (
                <Figure key={figure.label} figure={figure} index={i} first={i === 0} />
              ))}
            </div>
          )}
          {action && <div className="mt-6 flex flex-wrap items-center gap-2">{action}</div>}
        </div>

        <BrainArt brain={brain} orbit={orbit} busy={busy} />
      </div>
      {children && <div className="px-5 pb-5 sm:px-7 sm:pb-7">{children}</div>}
    </section>
  );
}

const ORBIT_SPOTS = [
  "left-0 top-[12%]",
  "right-0 top-[4%]",
  "right-0 bottom-[16%]",
  "left-0 bottom-[8%]",
];

/** The character on a soft disc of its own colour. It acts when pointed at. */
function BrainArt({
  brain,
  orbit = [],
  busy,
}: {
  brain: BrainId;
  orbit?: ReactNode[];
  busy: boolean;
}) {
  const reduce = useReducedMotionSafe();
  const [cue, setCue] = useState(0);
  const color = BRAIN_META[brain].color;
  const tone = (pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
  return (
    <div
      aria-hidden
      onPointerEnter={() => setCue((n) => n + 1)}
      className="relative order-first mx-auto h-[140px] w-full max-w-[380px] @2xl/hero:order-none @2xl/hero:h-[208px]"
    >
      <span
        className="absolute left-1/2 top-1/2 aspect-square h-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: `linear-gradient(180deg, ${tone(6)}, ${tone(24)})` }}
      />
      {busy && (
        <motion.span
          className="absolute left-1/2 top-1/2 aspect-square h-[90%] rounded-full"
          style={{
            x: "-50%",
            y: "-50%",
            background: `conic-gradient(from 0deg, transparent 0 45%, ${tone(80)} 72%, transparent 100%)`,
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)",
          }}
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
      )}
      <motion.span
        className="absolute inset-y-0 left-1/2 aspect-square"
        style={{ x: "-50%" }}
        initial={reduce ? false : { opacity: 0, y: 18, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
      >
        <BrainCharacter brain={brain} cue={cue} busy={busy} className="size-full" />
      </motion.span>
      {/* The brain's own things, floating */}
      {orbit.slice(0, 4).map((item, i) => (
        <motion.span
          key={i}
          className={cn("absolute hidden @2xl/hero:block", ORBIT_SPOTS[i])}
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.12 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
        >
          {item}
        </motion.span>
      ))}
    </div>
  );
}

/** A floating pill for the art: an icon or face, and a word or two. */
export function OrbitChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-[128px] items-center gap-1.5 rounded-full bg-[var(--ds-card-bg)] py-1 pl-1 pr-3 text-[12px] font-semibold shadow-[0_8px_22px_-10px_hsl(160_30%_12%/0.35)] ring-1 ring-[var(--ds-card-border)]">
      {children}
    </span>
  );
}

function Figure({ figure, index, first }: { figure: BrainFigure; index: number; first: boolean }) {
  const body = (
    <>
      <span
        className={cn(
          "block text-[32px] font-bold leading-none tracking-[-0.02em] sm:text-[36px]",
          figure.attention && "text-warning",
        )}
      >
        {figure.value}
      </span>
      <span className="mt-1.5 block truncate text-[12.5px] font-medium text-muted-foreground">
        {figure.label}
      </span>
    </>
  );
  const cls = cn("min-w-[84px] px-3 py-1 text-left", !first && "border-l border-border/60");
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className={cn("min-w-0", first && "-ml-3")}
    >
      {figure.onClick ? (
        <button
          type="button"
          onClick={figure.onClick}
          className={cn(
            cls,
            "block rounded-xl transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          )}
        >
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </motion.div>
  );
}

/** The brain's own pill tabs, under the hero (Home's segmented control). */
export function BrainTabs<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: Array<{
    id: T;
    label: string;
    icon?: ComponentType<{ className?: string }>;
    count?: number;
    highlight?: boolean;
  }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="mt-5 flex justify-center">
      <div
        role="tablist"
        aria-label={label}
        className="ds-well inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => {
          const active = item.id === value;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-all duration-200 sm:min-w-[120px]",
                active
                  ? "bg-[var(--ds-tile-bg)] text-foreground shadow-sm ring-1 ring-primary/30"
                  : "text-muted-foreground hover:text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              )}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {item.label}
              {!!item.count && (
                <span
                  className={cn(
                    "min-w-[18px] rounded-full px-1 text-center text-[11px] font-bold tabular-nums leading-[18px]",
                    item.highlight
                      ? "bg-foreground text-background"
                      : "bg-foreground/[0.07] text-muted-foreground",
                  )}
                >
                  {item.count > 99 ? "99+" : item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A short heading above a group of cards. */
export function BrainLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-[15px] font-semibold tracking-tight">{children}</h3>
      {action}
    </div>
  );
}

/** A big, friendly empty card: the brain's character, one line, the buttons. */
export function BrainEmpty({
  brain,
  title,
  line,
  children,
}: {
  brain: BrainId;
  title: string;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mt-4 flex flex-col items-center rounded-[var(--ds-radius-tile,20px)] border border-dashed border-border/70 px-6 py-10 text-center">
      <BrainCharacter brain={brain} className="w-[148px]" />
      <p className="mt-2 text-[17px] font-semibold">{title}</p>
      {line && <p className="mt-1 max-w-[46ch] text-[13.5px] text-muted-foreground">{line}</p>}
      {children && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>
      )}
    </div>
  );
}
