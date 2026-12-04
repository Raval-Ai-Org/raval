"use client";
// BrainStage — the one layout every brain uses, so Brand, Audience,
// Competitors and Market read as one place.
//
// The stage fills the canvas (like Brand's tile grid), scrolls on its own and
// lays out by its own width (`@container`), never the window's. A brain opens
// on `BrainHero`: Autopilot's hero card with the brain's own mark and colour
// wash, one title, one short line, one action, and a row of big figures. What
// follows are big cards, not paragraphs.
import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import { BRAIN_META, type BrainId } from "@/lib/brain/brain";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";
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
 * title (`BrainWord` paints the brain's word in its gradient), at most one
 * short line, big bare numbers, the action, and the brain's art on the right:
 * its mark on a floating tile with rings and the brain's own things orbiting
 * (group faces, competitor icons, keywords).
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
  /** Work is running here: the mark pulses and the rings turn. */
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
          background: `radial-gradient(60% 90% at 88% 40%, color-mix(in srgb, ${color} 22%, transparent), transparent 70%), radial-gradient(40% 60% at 70% 110%, color-mix(in srgb, ${color} 12%, transparent), transparent 70%), linear-gradient(180deg, transparent, color-mix(in srgb, ${color} 4%, transparent))`,
        }}
      />
      <div className="grid items-center gap-4 p-5 sm:p-7 @2xl/hero:grid-cols-[minmax(0,1fr)_280px] @4xl/hero:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ds-card-bg)]/80 py-1 pl-1.5 pr-3 text-[12px] font-semibold shadow-sm ring-1 ring-[var(--ds-card-border)] backdrop-blur">
            <BrainMark brain={brain} size={16} active={busy} />
            {BRAIN_META[brain].label} brain
          </span>
          <h2 className="mt-3 text-[30px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[38px]">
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

/** The brain's own word in its gradient, for the hero title. */
export function BrainWord({ brain, children }: { brain: BrainId; children: ReactNode }) {
  const color = BRAIN_META[brain].color;
  return (
    <span
      className="bg-clip-text text-transparent"
      style={{
        backgroundImage: `linear-gradient(100deg, ${color}, color-mix(in srgb, ${color} 55%, #22d3a6))`,
      }}
    >
      {children}
    </span>
  );
}

const ORBIT_SPOTS = [
  "left-[4%] top-[14%]",
  "right-[2%] top-[8%]",
  "right-[6%] bottom-[10%]",
  "left-[8%] bottom-[6%]",
];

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
  const color = BRAIN_META[brain].color;
  const ring = (pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
  return (
    <div
      aria-hidden
      className="relative mx-auto hidden h-[220px] w-full max-w-[340px] @2xl/hero:block"
    >
      {/* Rings */}
      {[200, 150, 104].map((size, i) => (
        <span
          key={size}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border"
          style={{
            width: size,
            height: size,
            borderColor: ring(i === 0 ? 14 : i === 1 ? 22 : 30),
            background: i === 2 ? ring(10) : undefined,
          }}
        />
      ))}
      <motion.span
        className="absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background: `conic-gradient(from 0deg, transparent 0 70%, ${ring(60)}, transparent 90%)`,
          WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)",
          mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 0)",
        }}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: busy ? 3 : 14, repeat: Infinity, ease: "linear" }}
      />
      {/* The mark on its floating tile */}
      <motion.span
        className="absolute left-1/2 top-1/2 grid h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[26px] bg-[var(--ds-card-bg)]"
        style={{
          boxShadow: `0 18px 40px -14px ${ring(55)}, 0 2px 6px hsl(160 20% 10% / 0.06)`,
        }}
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <BrainMark brain={brain} size={46} active={busy} />
      </motion.span>
      {/* The brain's own things, floating */}
      {orbit.slice(0, 4).map((item, i) => (
        <motion.span
          key={i}
          className={cn("absolute", ORBIT_SPOTS[i])}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={
            reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, i % 2 ? 5 : -5, 0] }
          }
          transition={{
            opacity: { duration: 0.4, delay: 0.15 + i * 0.08 },
            scale: { duration: 0.4, delay: 0.15 + i * 0.08 },
            y: { duration: 3.6 + i * 0.5, repeat: Infinity, ease: "easeInOut" },
          }}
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
    <span className="inline-flex max-w-[150px] items-center gap-1.5 rounded-full bg-[var(--ds-card-bg)] py-1 pl-1 pr-3 text-[12px] font-semibold shadow-[0_8px_22px_-10px_hsl(160_30%_12%/0.35)] ring-1 ring-[var(--ds-card-border)]">
      {children}
    </span>
  );
}

function Figure({ figure, index, first }: { figure: BrainFigure; index: number; first: boolean }) {
  const body = (
    <>
      <span
        className={cn(
          "block text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[36px]",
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
                    "min-w-[18px] rounded-full px-1 text-center text-[10.5px] font-bold tabular-nums leading-[18px]",
                    item.highlight
                      ? "bg-primary text-primary-foreground"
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

/** A big, friendly empty card: the brain's mark, one line, the buttons. */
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
  const color = BRAIN_META[brain].color;
  return (
    <div className="mt-4 flex flex-col items-center rounded-[var(--ds-radius-tile,20px)] border border-dashed border-border/70 px-6 py-12 text-center">
      <span
        className="grid h-20 w-20 place-items-center rounded-3xl"
        style={{ background: `color-mix(in srgb, ${color} 10%, transparent)` }}
      >
        <BrainMark brain={brain} size={44} muted />
      </span>
      <p className="mt-4 text-[17px] font-semibold">{title}</p>
      {line && <p className="mt-1 max-w-[46ch] text-[13.5px] text-muted-foreground">{line}</p>}
      {children && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>
      )}
    </div>
  );
}
