"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

const HOLD_MS = 1200;
const RING = 2 * Math.PI * 15;

/**
 * Onboarding's last button (Mellox 2.0, Holo's finish): press and hold to go
 * in. A ring and the pill fill over 1.2 s; letting go early drains them.
 * Space or Enter held works the same; a click from assistive tech (no press)
 * goes straight in. `onProgress` lets the page react while it fills. With
 * `autoAfterMs`, nobody pressing means it fills by itself and goes in (Holo);
 * "Stay here" or Escape stops that, and a press starts the wait again.
 */
export function HoldToEnter({
  onDone,
  onProgress,
  onHoldChange,
  autoAfterMs,
  onHoverChange,
  label = "Hold to enter",
  className,
  still,
}: {
  onDone: () => void;
  onProgress?: (value: number) => void;
  /** The press began (or began by itself), or was let go early. */
  onHoldChange?: (holding: boolean) => void;
  /** Go in by itself after this long without a press. */
  autoAfterMs?: number;
  /** The pointer is over the button (the page can react). */
  onHoverChange?: (over: boolean) => void;
  label?: string;
  className?: string;
  /** Reduced motion: the button only fills. */
  still?: boolean;
}) {
  const [fill, setFill] = useState(0);
  const [auto, setAuto] = useState(false);
  const autoRef = useRef(false);
  const holding = useRef(false);
  const pressed = useRef(false);
  const fired = useRef(false);
  const value = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const [stay, setStay] = useState(false);
  const [touched, setTouched] = useState(0);
  const waits = !!autoAfterMs && !stay && !auto;

  const tick = (t: number) => {
    const dt = last.current ? t - last.current : 16;
    last.current = t;
    const next = holding.current
      ? Math.min(1, value.current + dt / HOLD_MS)
      : Math.max(0, value.current - dt / (HOLD_MS / 2.5));
    value.current = next;
    setFill(next);
    onProgress?.(next);
    if (next >= 1 && !fired.current) {
      fired.current = true;
      onDone();
      return;
    }
    if (holding.current || next > 0) raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (fired.current) return;
    if (!holding.current) onHoldChange?.(true);
    holding.current = true;
    pressed.current = true;
    last.current = 0;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };
  const end = () => {
    // Letting go never stops the automatic entry.
    if (!holding.current || autoRef.current) return;
    holding.current = false;
    onHoldChange?.(false);
    last.current = 0;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
    setTouched((n) => n + 1);
  };
  const change = useRef(onHoldChange);
  change.current = onHoldChange;
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      // Left half-way: the picture behind must not go on by itself.
      if (holding.current && !fired.current) change.current?.(false);
    },
    [],
  );
  useEffect(() => {
    if (!autoAfterMs || stay) return;
    let timer = 0;
    const go = () => {
      if (fired.current || holding.current) return;
      // Somebody in another tab is not here to be taken in: wait for them.
      if (document.hidden) {
        timer = window.setTimeout(go, 1000);
        return;
      }
      autoRef.current = true;
      setAuto(true);
      holding.current = true;
      onHoldChange?.(true);
      last.current = 0;
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(tick);
    };
    timer = window.setTimeout(go, autoAfterMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAfterMs, stay, touched]);
  useEffect(() => {
    if (!waits) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setStay(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [waits]);

  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      begin();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      end();
    }
  };

  const words = auto ? "Opening Mellox" : fill > 0 ? "Keep holding" : label;
  const button = (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        begin();
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => {
        onHoverChange?.(false);
        end();
      }}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onClick={(e) => {
        // Screen readers activate with a click and no press.
        if (e.detail === 0 && !pressed.current && !fired.current) {
          fired.current = true;
          onDone();
        }
        pressed.current = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "mx-cta mx-hold touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--mox-ink)]",
        className,
      )}
      style={still ? undefined : { transform: `scale(${1 + fill * 0.05})` }}
    >
      <span aria-hidden className="mx-hold-fill" style={{ width: `${fill * 100}%` }} />
      {/* A ring that closes as you hold. */}
      <svg aria-hidden viewBox="0 0 36 36" className="size-9 -rotate-90">
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          strokeWidth="3"
          className="stroke-current opacity-35"
        />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - fill)}
        />
      </svg>
      <span className="relative">{words}</span>
    </button>
  );
  return (
    <div>
      {button}
      {autoAfterMs ? (
        <p className="mx-hold-note" data-quiet={!waits || fill > 0 || undefined}>
          <span role="status">{auto ? "Opening Mellox" : waits ? "Opens by itself." : ""}</span>{" "}
          {waits && (
            <button type="button" onClick={() => setStay(true)}>
              Stay here
            </button>
          )}
        </p>
      ) : null}
    </div>
  );
}
