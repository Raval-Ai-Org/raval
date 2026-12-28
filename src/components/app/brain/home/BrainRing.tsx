"use client";

// The four brains as one wheel: Brand, Audience, Competitors and Market are
// the quarters, Mox sits in the middle with how much Mellox knows overall. The
// thin line around each quarter fills with that brain's own score. Pointing at
// a quarter eases it outward and shows its score in the middle; pressing opens
// that brain. Presentational, like BrainHome. The brains keep their own colours.

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Lock } from "@/components/icons";
import { dsFocus } from "@/components/app/surface/buttons";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { BRAINS, BRAIN_META, type BrainId, type BrainOverview } from "@/lib/brain/brain";
import { cn } from "@/lib/utils";
import { BrainMark } from "../BrainMark";

const EASE = [0.16, 1, 0.3, 1] as const;
/** One soft settle for everything that answers the pointer. */
const SETTLE = { type: "spring", stiffness: 210, damping: 26, mass: 0.9 } as const;

// The drawing is 400 wide with its centre at 0,0; every quarter is the top
// right one, turned. The corners are rounded by a round-joined outline.
const OUTER = 186;
const INNER = 80;
const HALF_GAP = 3.5;
const CORNER = 11;
const SCORE = 195;

const n = (value: number) => value.toFixed(2);
const along = (radius: number, inset: number) => Math.sqrt(radius ** 2 - inset ** 2);

const QUARTER = (() => {
  const inset = HALF_GAP + CORNER;
  const outer = OUTER - CORNER;
  const inner = INNER + CORNER;
  return [
    `M ${n(inset)} ${n(-along(outer, inset))}`,
    `A ${outer} ${outer} 0 0 1 ${n(along(outer, inset))} ${n(-inset)}`,
    `L ${n(along(inner, inset))} ${n(-inset)}`,
    `A ${inner} ${inner} 0 0 0 ${n(inset)} ${n(-along(inner, inset))}`,
    "Z",
  ].join(" ");
})();

const SCORE_LINE = (() => {
  const from = (4 * Math.PI) / 180;
  const x = SCORE * Math.sin(from);
  const y = SCORE * Math.cos(from);
  return `M ${n(x)} ${n(-y)} A ${SCORE} ${SCORE} 0 0 1 ${n(y)} ${n(-x)}`;
})();

const PLACE: Record<BrainId, { turn: number; box: string; out: [number, number] }> = {
  brand: { turn: 270, box: "left-0 top-0 rounded-tl-full", out: [-1, -1] },
  audience: { turn: 0, box: "right-0 top-0 rounded-tr-full", out: [1, -1] },
  market: { turn: 90, box: "bottom-0 right-0 rounded-br-full", out: [1, 1] },
  competitors: { turn: 180, box: "bottom-0 left-0 rounded-bl-full", out: [-1, 1] },
};

export function BrainRing({
  overview,
  news,
  locked = {},
  onOpen,
}: {
  overview: BrainOverview;
  news: Record<BrainId | "strategy", number>;
  locked?: Partial<Record<BrainId, string>>;
  onOpen: (brain: BrainId) => void;
}) {
  const reduce = useReducedMotion();
  const [hot, setHot] = useState<BrainId | null>(null);
  const known = Math.round(
    BRAINS.reduce((sum, b) => sum + overview.brains[b].health, 0) / BRAINS.length,
  );
  /** How far a pointed-at quarter moves out from the middle. */
  const shift = (brain: BrainId, by: number) =>
    hot === brain && !reduce
      ? { x: PLACE[brain].out[0] * by, y: PLACE[brain].out[1] * by }
      : { x: 0, y: 0 };

  return (
    <motion.div
      className="relative mx-auto aspect-square w-full max-w-[344px]"
      initial={reduce ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <svg
        viewBox="-200 -200 400 400"
        className="absolute inset-0 size-full overflow-visible"
        fill="none"
        aria-hidden
      >
        {BRAINS.map((brain, i) => {
          const { color } = BRAIN_META[brain];
          const { health } = overview.brains[brain];
          const on = hot === brain;
          const fill = `color-mix(in srgb, ${color} ${on ? 21 : 12}%, var(--ds-card-bg))`;
          return (
            <motion.g key={brain} initial={false} animate={shift(brain, 4)} transition={SETTLE}>
              <g transform={`rotate(${PLACE[brain].turn})`} strokeLinecap="round">
                <path
                  d={QUARTER}
                  strokeWidth={CORNER * 2}
                  strokeLinejoin="round"
                  style={{ fill, stroke: fill, transition: "fill 320ms ease, stroke 320ms ease" }}
                />
                <path d={SCORE_LINE} stroke={color} strokeWidth={3} strokeOpacity={0.18} />
                {health > 0 && (
                  <motion.path
                    d={SCORE_LINE}
                    stroke={color}
                    strokeWidth={3}
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: Math.min(100, health) / 100 }}
                    transition={{ duration: 1.1, delay: 0.2 + i * 0.08, ease: EASE }}
                  />
                )}
              </g>
            </motion.g>
          );
        })}
      </svg>

      {BRAINS.map((brain) => {
        const meta = BRAIN_META[brain];
        const card = overview.brains[brain];
        const plan = locked[brain];
        const count = news[brain];
        const line = plan ? `${plan} plan` : card.headline;
        return (
          <button
            key={brain}
            type="button"
            onClick={() => onOpen(brain)}
            onPointerEnter={() => setHot(brain)}
            onPointerLeave={() => setHot(null)}
            onFocus={() => setHot(brain)}
            onBlur={() => setHot(null)}
            aria-label={`${meta.label}: ${line}${count ? `, ${count} new` : ""}`}
            className={cn("absolute grid size-1/2 place-items-center", PLACE[brain].box, dsFocus)}
          >
            <motion.span
              className="flex flex-col items-center"
              initial={false}
              animate={shift(brain, 4)}
              transition={SETTLE}
            >
              <span className="relative">
                <BrainMark brain={brain} size={24} active={count > 0} muted={!card.ready} />
                {count > 0 && (
                  <span className="absolute -right-3.5 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-foreground px-1 text-[11px] font-semibold leading-none text-background">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </span>
              <span
                data-ring-label
                className="mt-2 text-[14px] font-semibold leading-5 tracking-[-0.01em]"
              >
                {meta.label}
              </span>
              <span className="inline-flex max-w-[104px] items-center gap-1 text-center text-[12px] leading-4 tabular-nums text-foreground/65">
                {plan ? (
                  <>
                    <Lock className="size-3 shrink-0" aria-hidden /> {plan} plan
                  </>
                ) : card.ready ? (
                  `${card.health}%`
                ) : (
                  card.headline
                )}
              </span>
            </motion.span>
          </button>
        );
      })}

      {/* Mox in the middle, with one slow light around the edge. */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 grid aspect-square w-[36%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--ds-card-bg)] shadow-[var(--ds-card-shadow)]">
        <span
          aria-hidden
          className="mox-orbit absolute inset-0 rounded-full opacity-70"
          style={{ animationDuration: "14s", filter: "none" }}
        />
        <span className="relative flex flex-col items-center">
          <MoxFace mood={known >= 60 ? "happy" : "thinking"} size={46} track />
          <span className="mt-0.5 text-[22px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
            {hot ? overview.brains[hot].health : known}%
          </span>
          <span className="mt-1 text-[11px] leading-none text-muted-foreground">known</span>
        </span>
      </div>
    </motion.div>
  );
}
