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
import { cn } from "@/lib/utils";
import { BrainMark } from "./BrainMark";

/** Full-canvas scroll area with the same padding as Brand. */
export function BrainStage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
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

/** A brain's hero: mark, title, one line, one action, then the figures. */
export function BrainHero({
  brain,
  title,
  line,
  action,
  figures,
  busy = false,
  children,
}: {
  brain: BrainId;
  title: ReactNode;
  line?: ReactNode;
  action?: ReactNode;
  figures?: BrainFigure[];
  /** Work is running here: the mark pulses. */
  busy?: boolean;
  children?: ReactNode;
}) {
  const color = BRAIN_META[brain].color;
  return (
    <section
      aria-label={BRAIN_META[brain].label}
      className="ds-card relative isolate overflow-hidden p-4 sm:p-6"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-[10%] -top-[40%] -z-10 h-[180%] w-[70%]"
        style={{
          background: `radial-gradient(45% 40% at 70% 35%, color-mix(in srgb, ${color} 16%, transparent), transparent 70%), radial-gradient(40% 35% at 95% 70%, color-mix(in srgb, ${color} 10%, transparent), transparent 70%)`,
        }}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl ring-1 sm:h-16 sm:w-16"
          style={{
            background: `color-mix(in srgb, ${color} 12%, transparent)`,
            ["--tw-ring-color" as string]: `color-mix(in srgb, ${color} 26%, transparent)`,
          }}
        >
          <BrainMark brain={brain} size={34} active={busy} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-bold leading-tight tracking-[-0.025em] sm:text-[26px]">
            {title}
          </h2>
          {line && (
            <p className="mt-1 line-clamp-2 text-[13.5px] text-muted-foreground">{line}</p>
          )}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </div>

      {figures && figures.length > 0 && (
        <div
          className={cn(
            "mt-5 grid grid-cols-2 gap-2.5",
            figures.length >= 4 ? "@3xl:grid-cols-4" : "@3xl:grid-cols-3",
          )}
        >
          {figures.map((figure, i) => (
            <Figure key={figure.label} figure={figure} color={color} index={i} />
          ))}
        </div>
      )}
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

function Figure({ figure, color, index }: { figure: BrainFigure; color: string; index: number }) {
  const Icon = figure.icon;
  const body = (
    <>
      <span className="flex items-center gap-2">
        {Icon && (
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
            style={{
              background: `color-mix(in srgb, ${color} 13%, transparent)`,
              color,
            }}
          >
            <Icon className="h-4 w-4" strokeWidth={2.2} />
          </span>
        )}
        <span className="min-w-0 truncate text-[12.5px] font-medium text-muted-foreground">
          {figure.label}
        </span>
      </span>
      <span
        className={cn(
          "mt-2.5 block truncate text-[26px] font-semibold leading-none tracking-tight tabular-nums",
          figure.attention && "text-warning",
        )}
      >
        {figure.value}
      </span>
    </>
  );
  const cls =
    "min-w-0 rounded-[var(--ds-radius-tile,20px)] bg-[var(--ds-well-bg)] px-4 py-3.5 text-left";
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="min-w-0"
    >
      {figure.onClick ? (
        <button
          type="button"
          onClick={figure.onClick}
          className={cn(
            cls,
            "block w-full transition-colors hover:bg-foreground/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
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
