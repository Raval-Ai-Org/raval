"use client";

// Style strength as a level: one block per real step, the next step one press
// away, and a small lift when a step is finished. The score only counts what is
// saved (src/lib/inspo/strength.ts); it never promises a result.
import * as React from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronDown } from "@/components/icons";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { dsFocus, dsInkBtn } from "@/components/app/surface/buttons";
import type { InspoSection } from "@/lib/inspo/sections";
import type { StrengthStep } from "@/lib/inspo/strength";
import { celebrate } from "@/lib/celebrate";
import { cn } from "@/lib/utils";
import { EASE } from "./parts";

function Counter({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = React.useState(value);
  const from = React.useRef(value);
  React.useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value) return;
    if (reduce) return setShown(value);
    const run = animate(start, value, {
      duration: 0.7,
      ease: EASE,
      onUpdate: (n) => setShown(Math.round(n)),
    });
    return () => run.stop();
  }, [value, reduce]);
  return <span className="tabular-nums">{shown}%</span>;
}

/** Go to the block a step lives in, once its section is on screen. */
function reveal(id: string, tries = 20) {
  const el = document.querySelector<HTMLElement>(`[data-style-step="${id}"]`);
  if (!el) {
    if (tries > 0) window.setTimeout(() => reveal(id, tries - 1), 60);
    return;
  }
  // A step inside a closed drawer opens it first.
  el.querySelector<HTMLElement>(':scope > button[aria-expanded="false"]')?.click();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  el.dataset.found = "true";
  window.setTimeout(() => delete el.dataset.found, 1600);
}

export function StyleLevel({
  steps,
  strength,
  section,
  onSection,
}: {
  steps: StrengthStep[];
  strength: { score: number; level: string };
  section: InspoSection;
  onSection: (section: InspoSection) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const done = steps.filter((s) => s.done).length;
  const full = done === steps.length;
  // What is left on this page comes first.
  const next =
    steps.find((s) => !s.done && s.section === section) ?? steps.find((s) => !s.done) ?? null;

  const before = React.useRef(strength.score);
  const [gain, setGain] = React.useState<{ n: number; key: number } | null>(null);
  React.useEffect(() => {
    const n = strength.score - before.current;
    before.current = strength.score;
    if (n <= 0) return;
    setGain({ n, key: Date.now() });
    if (strength.score === 100) celebrate();
    const timer = window.setTimeout(() => setGain(null), 1500);
    return () => window.clearTimeout(timer);
  }, [strength.score]);

  const go = (step: StrengthStep) => {
    setOpen(false);
    if (step.section !== section) onSection(step.section as InspoSection);
    reveal(step.id);
  };

  return (
    <div
      data-testid="inspo-strength"
      className="mb-5 rounded-[var(--ds-radius-tile)] bg-[var(--ds-tile-bg)] p-3.5 ring-1 ring-[var(--ds-tile-border)] sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <MoxFace mood={gain ? "wow" : full ? "excited" : "happy"} size={42} />
          <div className="relative leading-tight">
            <div className="text-[19px] font-semibold tracking-tight">
              <Counter value={strength.score} />
            </div>
            <div className="text-[12px] text-muted-foreground">Style strength</div>
            <AnimatePresence>
              {gain && (
                <motion.span
                  key={gain.key}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: -6 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="absolute -top-1 left-[52px] whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
                  role="status"
                >
                  +{gain.n}%
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "order-last min-w-0 basis-full rounded-[10px] py-1 text-left hover:bg-transparent! sm:order-none sm:flex-1 sm:basis-0",
            dsFocus,
          )}
        >
          <span className="flex gap-1" aria-hidden>
            {steps.map((s) => (
              <span
                key={s.id}
                className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--ds-well-bg-hover)]"
              >
                <motion.span
                  className="block h-full origin-left rounded-full [background:var(--mox-gradient)]"
                  initial={false}
                  animate={{ scaleX: s.done ? 1 : 0 }}
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                />
              </span>
            ))}
          </span>
          <span className="mt-1.5 flex items-center gap-1 text-[12px] text-muted-foreground">
            {done} of {steps.length} done
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform duration-200", open && "rotate-180")}
            />
          </span>
        </button>

        {next ? (
          <button
            type="button"
            onClick={() => go(next)}
            className={cn(
              dsInkBtn,
              "ml-auto h-9 max-w-full px-4 text-[13px] max-[419px]:order-last max-[419px]:basis-full",
            )}
          >
            <span className="truncate">
              <span className="max-sm:sr-only">Next: </span>
              {next.label}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        ) : (
          <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-semibold">
            <Check className="h-4 w-4" /> All done
          </span>
        )}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            className="overflow-hidden"
          >
            <ul className="grid gap-1.5 pt-3.5 sm:grid-cols-3">
              {steps.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(s)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-[var(--ds-well-bg)]",
                      s.done ? "text-muted-foreground" : "font-medium",
                      dsFocus,
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full",
                        s.done
                          ? "bg-foreground text-background"
                          : "ring-1 ring-inset ring-foreground/25",
                      )}
                    >
                      {s.done && <Check className="size-3" />}
                    </span>
                    <span className="min-w-0 truncate">{s.label}</span>
                    <span className="sr-only">{s.done ? ", done" : ", to do"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
