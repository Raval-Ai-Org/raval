"use client";

// The pieces Social accounts and Connectors share, so the two pages look and
// move the same: one line on what is connected, a group of app tiles, and the
// opened view with its back button. All presentational.
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import { ConnectionStatus } from "./ConnectionCard";

export const EASE = [0.16, 1, 0.3, 1] as const;

/** "unknown": its status couldn't be read. */
export type TileTone = "on" | "attention" | "off" | "unknown";

/** The top of the page: what is connected, at a glance. */
export function ConnectHero({
  title,
  count,
  attention,
  unknown = false,
}: {
  /** Some statuses couldn't be read, so "None yet" can't be claimed. */
  unknown?: boolean;
  title: string;
  count: number;
  attention: number;
}) {
  const on = count > 0;
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 px-1">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">{title}</h2>
      <ConnectionStatus
        tone={attention ? "attention" : on ? "connected" : "off"}
        text={
          attention
            ? `${attention} to reconnect`
            : on
              ? `${count} connected`
              : unknown
                ? "Couldn't check"
                : "None yet"
        }
      />
    </div>
  );
}

/** A heading and a grid of logo tiles. Same columns on both pages. */
export function TileGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="contents">
      {label && (
        <h3 className="mb-3 mt-7 px-1 text-[12px] font-semibold text-muted-foreground">{label}</h3>
      )}
      <ul
        data-app-list
        className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:gap-2.5 md:grid-cols-3"
      >
        {children}
      </ul>
    </section>
  );
}

const TONE_LINE: Record<TileTone, string> = {
  on: "Connected",
  attention: "Reconnect",
  off: "Connect",
  unknown: "Couldn't check",
};

/** One app: its real logo, its name, and where it stands in plain words. */
export function LogoTile({
  index,
  logo,
  name,
  tone,
  badge,
  onOpen,
}: {
  index: number;
  logo: ReactNode;
  name: string;
  tone: TileTone;
  /** How many accounts are connected, when it is more than one. */
  badge?: string;
  onOpen: () => void;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE, delay: Math.min(index, 12) * 0.02 }}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${name}${tone === "on" ? ", connected" : tone === "attention" ? ", reconnect needed" : tone === "unknown" ? ", couldn't check" : ""}`}
        className={cn(
          "group flex h-full w-full items-center gap-3 rounded-[var(--ds-radius-tile)] border p-3 text-left",
          "border-[var(--ds-tile-border)] bg-[var(--ds-tile-bg)] transition-colors duration-200",
          "hover:border-[var(--ds-tile-border-hover)] hover:bg-[var(--ds-well-bg)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        )}
      >
        <span className="shrink-0">{logo}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words text-[14px] font-semibold leading-tight text-foreground">
            {name}
          </span>
          <span
            className={cn(
              "mt-1 flex items-center gap-1.5 text-[12px] leading-tight",
              tone === "on"
                ? "text-success"
                : tone === "attention"
                  ? "text-warning"
                  : "text-muted-foreground",
            )}
          >
            {(tone === "on" || tone === "attention") && (
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
            )}
            {tone === "on" && badge ? `${badge} connected` : TONE_LINE[tone]}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground"
        />
      </button>
    </motion.li>
  );
}

/** The opened view: back to the grid, then the content. */
export function OpenedView({
  backLabel,
  onBack,
  children,
}: {
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 inline-flex h-10 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <ChevronLeft className="size-4" aria-hidden />
        {backLabel}
      </button>
      {children}
    </div>
  );
}

/** Slides between the grid and an opened item. */
export const slide = (dir: 1 | -1) => ({
  initial: { opacity: 0, x: 20 * dir },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 * dir },
  transition: { duration: 0.26, ease: EASE },
});
