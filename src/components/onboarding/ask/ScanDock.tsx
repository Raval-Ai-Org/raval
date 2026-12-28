"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrainCharacter } from "@/components/app/brain/BrainCharacter";
import { Check, RefreshCw } from "@/components/icons";
import type { Discoveries } from "@/lib/brand-extract-events";
import type { BrainId } from "@/lib/brain/brain";
import { brainAtWork, foundSoFar, type ScanState } from "@/lib/onboarding/brains";
import { cn } from "@/lib/utils";
import { SCAN_PHASES } from "../phases";
import { BrandMark } from "../ui";
import { hostOf } from "../url";

/**
 * The scan, as one small glass bar at the bottom (Native's pattern), so nobody
 * waits for it. The brain at work stands inside the bar, one character at a
 * time, and hands over when the server moves on; the line beside it is the
 * server's own message. `flash` (a counter) shows "Saved for your posts" after
 * each answer. Nothing opens from it: the bar is all there is.
 */
export function ScanDock({
  url,
  status,
  pct,
  phase,
  message,
  discoveries,
  flash,
  reduce,
  onRetry,
}: {
  url: string;
  status: ScanState;
  pct: number;
  phase: number;
  message?: string;
  discoveries: Discoveries;
  flash: number;
  reduce: boolean;
  onRetry: () => void;
}) {
  const [flashing, setFlashing] = useState(false);
  useEffect(() => {
    if (!flash) return;
    setFlashing(true);
    const t = window.setTimeout(() => setFlashing(false), 1400);
    return () => window.clearTimeout(t);
  }, [flash]);

  // While the research feeds two brains, they swap places after each performance.
  const [turn, setTurn] = useState(0);
  const loading = status === "loading";
  useEffect(() => {
    if (!loading || phase !== 2) return;
    const t = window.setInterval(() => setTurn((n) => n + 1), 7600);
    return () => window.clearInterval(t);
  }, [loading, phase]);
  const atWork = brainAtWork(status, phase, turn);
  const failed = status === "error";
  const done = status === "ok";
  const site = discoveries.site;
  const name = site?.siteName || hostOf(url);
  const found = foundSoFar(discoveries);
  const line = failed
    ? "The scan didn't finish"
    : done
      ? "Your brand is ready"
      : SCAN_PHASES[Math.min(Math.max(phase, 0), SCAN_PHASES.length - 1)].label;
  const sub = flashing ? "Saved for your posts" : done ? (found ?? name) : message || found || name;

  return (
    <div className="relative">
      {/* Said once per change of step, not with every small update. */}
      <span role="status" className="sr-only">
        {line}
      </span>
      <motion.div
        layout
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: flashing && !reduce ? [1, 1.025, 1] : 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className={cn(
          "ob-glass ob-dock relative block overflow-hidden text-left",
          done
            ? "w-auto max-w-[min(92vw,360px)] rounded-full py-2 pl-2 pr-4"
            : "w-[min(92vw,440px)] rounded-[var(--ds-radius-tile)] px-3 pb-3 pt-2.5 sm:px-3.5",
          flashing && "ob-glass-flash",
        )}
      >
        <span className="flex items-center gap-3">
          <span className="relative shrink-0">
            {loading ? (
              <Handover
                brain={atWork}
                reduce={reduce}
                className="ob-dock-brain -mx-2.5 -my-2.5 w-[64px]"
              />
            ) : (
              <BrandMark
                sources={[site?.logoUrl, site?.faviconUrl]}
                name={name}
                size={done ? 32 : 38}
              />
            )}
            {done && (
              <span className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-white">
                <Check className="size-2.5" strokeWidth={3.5} aria-hidden />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold leading-tight tracking-[-0.01em] sm:text-[13.5px]">
              {line}
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={sub}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "mt-0.5 block truncate text-[11.5px] leading-tight",
                  flashing
                    ? "font-semibold text-[var(--mox-green-ink,#13803f)]"
                    : "text-muted-foreground",
                )}
              >
                {sub}
              </motion.span>
            </AnimatePresence>
          </span>
          {!done && !failed && (
            <span className="ob-dock-extra shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
              {timeLeft(pct)}
            </span>
          )}
          {failed && <span aria-hidden className="h-8 w-[84px] shrink-0" />}
        </span>
        {!done && (
          <span
            className="ob-dock-bar mt-2.5 block h-[5px] overflow-hidden rounded-full bg-foreground/[0.07]"
            aria-hidden
          >
            <motion.span
              className={cn(
                "block h-full rounded-full",
                failed ? "bg-destructive/60" : "ds-grad-bar",
              )}
              initial={false}
              animate={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
              transition={{ duration: reduce ? 0 : 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </span>
        )}
      </motion.div>
      {/* On the bar, over the room kept for it. */}
      {failed && (
        <button
          type="button"
          onClick={onRetry}
          className="absolute right-3.5 top-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 text-[12px] font-medium hover:bg-secondary"
        >
          <RefreshCw className="size-3.5" aria-hidden /> Retry
        </button>
      )}
    </div>
  );
}

/** Native's "~1 min remaining", read from the server's real progress. */
function timeLeft(pct: number) {
  if (pct >= 90) return "Almost done";
  if (pct >= 55) return "Under a minute";
  return "~1 min left";
}

/** One character leaves, the next one hops in: there is never more than one. */
function Handover({
  brain,
  reduce,
  className,
}: {
  brain: BrainId;
  reduce: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative block aspect-square", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={brain}
          className="absolute inset-0 block origin-bottom"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: "22%", scale: 0.7 }}
          animate={{ opacity: 1, y: "0%", scale: 1 }}
          exit={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.8, y: "10%", transition: { duration: 0.16 } }
          }
          transition={{ type: "spring", stiffness: 340, damping: 19, delay: reduce ? 0 : 0.1 }}
        >
          <BrainCharacter brain={brain} busy shadow={false} className="size-full" />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
