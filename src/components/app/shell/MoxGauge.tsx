"use client";

// The bottom of the sidebar: Mox standing in a cradle that fills with the
// month's credits. This is the one place the balance shows (the top bar has
// only the plan). Mox feels what is left (gaugeView): full of energy, calm,
// worried when it runs low, nodding off when it is empty. While something is
// being set up (the "credits:preview" event, sent by an announcing CostChip in
// Studio) he is amazed, the slice it would take lights up and the line says
// what stays. Credits that leave float away beside the number. A click opens
// Plan & billing.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MoxMood } from "@/components/brand/mox/MoxMood";
import { RollingNumber } from "@/components/ui/rolling-number";
import { useAppEvent } from "@/hooks/use-app-event";
import { emitAppEvent, type AppEventMap } from "@/lib/app-events";
import { gaugeView, type GaugeInput } from "@/lib/billing/gauge";
import { walletView } from "@/lib/billing/present";
import { useEntitlements } from "@/lib/billing/use-entitlements";
import { cn } from "@/lib/utils";

type Preview = NonNullable<AppEventMap["credits:preview"]>;

// The cradle: 230 degrees of a circle, open at the top where Mox's head is.
const R = 45;
const SWEEP = 230;
const at = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(50 + R * Math.cos(a)).toFixed(2)} ${(50 + R * Math.sin(a)).toFixed(2)}`;
};
const PATH = `M${at(90 + SWEEP / 2)} A${R} ${R} 0 1 0 ${at(90 - SWEEP / 2)}`;

export function MoxGauge({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { data } = useEntitlements();
  const [preview, setPreview] = useState<Preview | null>(null);
  useAppEvent("credits:preview", (e) => setPreview(e.detail ?? null));
  return (
    <MoxGaugeView
      wallet={data ? walletView(data) : null}
      preview={preview}
      compact={compact}
      className={className}
    />
  );
}

/** Presentational: `/home-lab?scene=credits` shows every state. */
export function MoxGaugeView({
  wallet,
  preview = null,
  compact = false,
  className,
}: {
  wallet: Omit<GaugeInput, "preview"> | null;
  preview?: GaugeInput["preview"];
  compact?: boolean;
  className?: string;
}) {
  const [cue, setCue] = useState(0);
  const [change, setChange] = useState<{ id: number; by: number } | null>(null);
  const before = useRef<number | null>(null);
  const shown = wallet?.shown ?? null;

  // Credits that left (or arrived) float beside the number, and Mox reacts.
  useEffect(() => {
    if (shown === null) return;
    const was = before.current;
    before.current = shown;
    if (was === null || was === shown) return;
    setChange({ id: Date.now(), by: shown - was });
    setCue((n) => n + 1);
    const t = setTimeout(() => setChange(null), 1800);
    return () => clearTimeout(t);
  }, [shown]);

  const v = wallet ? gaugeView({ ...wallet, preview }) : null;

  return (
    <button
      type="button"
      data-tour="credits"
      data-tone={v?.tone ?? "ok"}
      data-compact={compact || undefined}
      onClick={() => emitAppEvent("open:usage")}
      onPointerEnter={() => setCue((n) => n + 1)}
      aria-label={
        !wallet
          ? "Plan & billing"
          : v?.cost
            ? `This will use ${v.cost}. Open Plan & billing`
            : `${wallet.shown.toLocaleString("en-US")} credits left. Open Plan & billing`
      }
      className={cn("mox-gauge group", className)}
    >
      <span className="mox-gauge-stage">
        <span className="mox-gauge-glow" />
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 size-full">
          <defs>
            <linearGradient id="mox-gauge-ok" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#D9F53A" />
              <stop offset="0.5" stopColor="#2EE66B" />
              <stop offset="1" stopColor="#19D6C8" />
            </linearGradient>
          </defs>
          <path d={PATH} pathLength={100} className="mox-gauge-track" />
          {v?.takeTo != null && (
            <path
              d={PATH}
              pathLength={100}
              className="mox-gauge-take"
              strokeDasharray={`${Math.max(2, v.takeTo * 100)} 200`}
            />
          )}
          {v && v.fill > 0 && (
            <path
              d={PATH}
              pathLength={100}
              className="mox-gauge-fill"
              strokeDasharray={`${Math.max(2, v.fill * 100)} 200`}
            />
          )}
          {/* A light that runs along what is left. */}
          {v && v.fill > 0.12 && !v.cost && (
            <path
              key={cue}
              d={PATH}
              pathLength={100}
              className="mox-gauge-light"
              style={{ "--to": `${-(v.fill * 100 - 7)}` } as React.CSSProperties}
            />
          )}
        </svg>
        <span className="mox-gauge-mox">
          <MoxMood mood={v?.mood ?? "calm"} cue={cue} className="mox-gauge-film" />
        </span>
      </span>

      {!compact && (
        <span className="mox-gauge-words">
          <span className="relative inline-flex">
            {v ? (
              <RollingNumber value={v.number} className="mox-gauge-number" />
            ) : (
              <span className="mox-gauge-number opacity-30">0</span>
            )}
            <AnimatePresence>
              {v?.cost ? (
                <motion.span
                  key="cost"
                  initial={{ opacity: 0, x: -6, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="mox-gauge-chip"
                  data-short={v.short || undefined}
                >
                  −{v.cost.replace(/ credits?$/, "")}
                </motion.span>
              ) : change ? (
                <motion.span
                  key={change.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: [0, 1, 1, 0], y: [6, 0, -4, -14] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.7, times: [0, 0.15, 0.7, 1] }}
                  className="mox-gauge-chip"
                  data-plus={change.by > 0 || undefined}
                >
                  {change.by > 0 ? "+" : "−"}
                  {Math.abs(change.by).toLocaleString("en-US")}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </span>
          <span className="mox-gauge-line">{v?.line ?? "credits"}</span>
        </span>
      )}
    </button>
  );
}
