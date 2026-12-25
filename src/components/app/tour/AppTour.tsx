"use client";

// AppTour — the look around the app a new person gets, once.
//
// Presentational: it is given the stops (src/lib/tour/steps.ts) and finds each
// one's control on the page by its `data-tour` name. The page behind is dimmed
// and cannot be clicked; the control a stop is about is lit. Mox guides: the
// light glides from control to control and the card follows. Arrow keys,
// Enter, Escape and a sideways swipe all work.
// A stop whose
// control isn't on screen is shown centred, so a layout change never breaks
// the tour. It starts nothing and saves nothing by itself: the last card's
// buttons are a person's own click, handed to `onClose`.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { BrainIcon } from "@/components/app/brain/BrainMark";
import { dsGhostBtn, dsIconBtn, dsPrimaryBtn } from "@/components/app/surface/buttons";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CalendarIcon,
  MessageCircle,
  PanelRightOpen,
  Settings,
  Share2,
  Wand,
  X,
  type LucideIcon,
  Palette,
  Gauge,
  Radio,
} from "@/components/icons";
import {
  TOUR_FINISH,
  placeCard,
  type TourFinishAction,
  type TourIcon,
  type TourRect,
  type TourStop,
} from "@/lib/tour/steps";
import { cn } from "@/lib/utils";

const ICONS: Record<TourIcon, LucideIcon> = {
  chat: MessageCircle,
  autopilot: Bot,
  studio: PanelRightOpen,
  library: BookOpen,
  brain: BrainIcon,
  analytics: BarChart3,
  calendar: CalendarIcon,
  visibility: Radio,
  settings: Settings,
  share: Share2,
  inspo: Palette,
  credits: Gauge,
};

/** Room between a lit control and the edge of its light. */
const HALO = 6;
/** How long the tour takes to fade away. */
const LEAVE_MS = 150;
/** A sideways finger move at least this long turns the page. */
const SWIPE = 48;
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

function reducedMotion(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.chatMotion === "reduced"
  );
}

type Lit = { rect: TourRect; radius: number };
type Scene = { lit: Lit | null; vw: number; vh: number };

/** The first control with one of these names that is really drawn. */
function findAnchor(names: string[]): HTMLElement | null {
  for (const name of names) {
    const found = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
    for (const el of found) {
      const r = el.getBoundingClientRect();
      // A control that is there but hidden counts as not on screen.
      const hidden = el.checkVisibility?.({ visibilityProperty: true }) === false;
      if (r.width > 0 && r.height > 0 && !hidden) return el;
    }
  }
  return null;
}

function sameScene(a: Scene, b: Scene): boolean {
  if (a.vw !== b.vw || a.vh !== b.vh || !a.lit !== !b.lit) return false;
  if (!a.lit || !b.lit) return true;
  const [x, y] = [a.lit.rect, b.lit.rect];
  return (
    Math.abs(x.left - y.left) < 0.5 &&
    Math.abs(x.top - y.top) < 0.5 &&
    Math.abs(x.width - y.width) < 0.5 &&
    Math.abs(x.height - y.height) < 0.5 &&
    a.lit.radius === b.lit.radius
  );
}

export function AppTour({
  stops,
  name,
  initialStep = -1,
  onStop,
  onClose,
}: {
  stops: TourStop[];
  /** The person's first name, for the welcome. */
  name?: string;
  /** -1 is the welcome, `stops.length` the last card. */
  initialStep?: number;
  /** The stop now showing (null on the welcome and the last card). */
  onStop?: (stop: TourStop | null) => void;
  /** Closed: skipped, finished, or one of the last card's first steps. */
  onClose: (action?: TourFinishAction) => void;
}) {
  const [step, setStep] = useState(initialStep);
  const [scene, setScene] = useState<Scene>({ lit: null, vw: 0, vh: 0 });
  const [cardSize, setCardSize] = useState<{ width: number; height: number } | null>(null);
  // The card appears in place; only later moves are animated.
  const [settled, setSettled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef(0);
  const returnFocus = useRef<Element | null>(null);

  const stop = step >= 0 && step < stops.length ? stops[step] : null;
  const phase = step < 0 ? "welcome" : stop ? "stop" : "finish";
  const anchors = stop?.anchors;

  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Fade away, then hand over. A second press does nothing.
  const close = useCallback((action?: TourFinishAction) => {
    if (leaveTimer.current) return;
    setLeaving(true);
    leaveTimer.current = window.setTimeout(
      () => onCloseRef.current(action),
      reducedMotion() ? 0 : LEAVE_MS,
    );
  }, []);
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  useEffect(() => {
    returnFocus.current = document.activeElement;
    setMounted(true);
    return () => {
      const el = returnFocus.current;
      if (el instanceof HTMLElement && el.isConnected) el.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    onStopRef.current?.(stop);
  }, [stop]);

  // Follow the lit control every frame: sidebars slide, windows resize. It is
  // also read at once and on a slow timer, because a window that isn't being
  // drawn gets no frames.
  useEffect(() => {
    let frame = 0;
    let broughtIntoView: HTMLElement | null = null;
    let radiusOf: HTMLElement | null = null;
    let radius = 0;
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const el = anchors ? findAnchor(anchors) : null;
      let lit: Lit | null = null;
      if (el) {
        let r = el.getBoundingClientRect();
        // Brought into view once, also inside a list that scrolls on its own.
        // Not while a drawer is still sliding in from the side.
        if (broughtIntoView !== el && r.left >= 0 && r.right <= vw) {
          broughtIntoView = el;
          const off = r.bottom > vh || r.top < 0;
          el.scrollIntoView({ block: off ? "center" : "nearest", inline: "nearest" });
          r = el.getBoundingClientRect();
        }
        if (radiusOf !== el) {
          radiusOf = el;
          radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
        }
        const onScreen = r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
        if (onScreen) {
          const height = r.height + HALO * 2;
          lit = {
            rect: {
              left: r.left - HALO,
              top: r.top - HALO,
              width: r.width + HALO * 2,
              height,
            },
            radius: Math.min(radius + HALO, height / 2),
          };
        }
      }
      const next: Scene = { lit, vw, vh };
      setScene((current) => (sameScene(current, next) ? current : next));
    };
    const tick = () => {
      measure();
      frame = requestAnimationFrame(tick);
    };
    measure();
    frame = requestAnimationFrame(tick);
    const timer = window.setInterval(measure, 250);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [anchors]);

  // The card's natural size, even while it is held shorter, so placing it
  // never flips back and forth.
  useLayoutEffect(() => {
    const card = cardRef.current;
    const scroll = scrollRef.current;
    if (!card || !scroll) return;
    const measure = () => {
      const width = card.offsetWidth;
      const height = card.offsetHeight + Math.max(0, scroll.scrollHeight - scroll.clientHeight);
      setCardSize((current) =>
        current?.width === width && current.height === height ? current : { width, height },
      );
    };
    scroll.scrollTop = 0;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    if (scroll.firstElementChild) observer.observe(scroll.firstElementChild);
    return () => observer.disconnect();
  }, [mounted, step]);

  const placed = cardSize && scene.vw > 0;
  useEffect(() => {
    if (!placed) return;
    const timer = window.setTimeout(() => setSettled(true), 60);
    return () => window.clearTimeout(timer);
  }, [placed]);

  // Each card takes focus as it arrives, so the keyboard and a screen reader
  // are on the tour and not on the page behind it.
  useEffect(() => {
    if (!mounted) return;
    const timer = window.setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 40);
    return () => window.clearTimeout(timer);
  }, [mounted, step]);

  const last = stops.length;
  const go = (to: number) => setStep(Math.max(-1, Math.min(to, last)));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const card = cardRef.current;
      if (!card) return;
      // The tour owns these keys while it shows: nothing behind it reacts.
      const take = () => {
        event.preventDefault();
        event.stopPropagation();
      };
      if (event.key === "Escape") {
        take();
        close();
      } else if (
        event.key === "ArrowRight" ||
        (event.key === "Enter" && document.activeElement === card)
      ) {
        take();
        setStep((current) => Math.min(current + 1, last));
      } else if (event.key === "ArrowLeft") {
        take();
        setStep((current) => Math.max(current - 1, -1));
      } else if (event.key === "Tab") {
        // Keep the keyboard inside the card.
        const items = Array.from(card.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (!items.length) return;
        const at = items.indexOf(document.activeElement as HTMLElement);
        take();
        const next = event.shiftKey
          ? at <= 0
            ? items.length - 1
            : at - 1
          : at === items.length - 1
            ? 0
            : at + 1;
        items[next].focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [last, close]);

  // Swipe left for next, right for back. The touches stop here, so the app's
  // own drawer swipe never moves under the tour.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let from: { x: number; y: number } | null = null;
    const onStart = (event: TouchEvent) => {
      event.stopPropagation();
      const t = event.touches[0];
      from = event.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
    };
    const onEnd = (event: TouchEvent) => {
      event.stopPropagation();
      const t = event.changedTouches[0];
      if (!from || !t) return;
      const dx = t.clientX - from.x;
      const dy = t.clientY - from.y;
      from = null;
      if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      setStep((current) => Math.max(-1, Math.min(current + (dx < 0 ? 1 : -1), last)));
    };
    root.addEventListener("touchstart", onStart, { passive: true });
    root.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      root.removeEventListener("touchstart", onStart);
      root.removeEventListener("touchend", onEnd);
    };
  }, [mounted, last]);

  if (!mounted) return null;

  const lit = stop ? scene.lit : null;
  const position = placed
    ? placeCard(
        lit?.rect ?? null,
        cardSize,
        { width: scene.vw, height: scene.vh },
        stop?.side ?? "top",
      )
    : null;
  const hole = lit?.rect ?? {
    left: scene.vw / 2,
    top: scene.vh / 2,
    width: 0,
    height: 0,
  };
  const titleId = `tour-title-${phase === "stop" ? stop?.id : phase}`;
  const Icon = stop ? ICONS[stop.icon] : null;

  return createPortal(
    <div
      ref={rootRef}
      data-mellox-app
      data-testid="app-tour"
      data-step={phase === "stop" ? stop?.id : phase}
      data-lit={lit ? "true" : "false"}
      // `pointer-events-auto`: a window behind may have switched them off on
      // <body>, and the tour must still be usable.
      className={cn(
        "pointer-events-auto fixed inset-0 z-[90] text-foreground",
        "transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none",
        leaving && "opacity-0",
      )}
    >
      {/* Nothing behind the tour can be clicked while it shows. */}
      <div aria-hidden className="absolute inset-0 touch-none" />

      {/* One box: its shadow is the dim, the box itself is the light. */}
      <div
        aria-hidden
        data-testid="tour-light"
        className={cn(
          "pointer-events-none absolute",
          settled &&
            cn(
              "transition-[left,top,width,height,border-radius] duration-[280ms] motion-reduce:transition-none",
              EASE,
            ),
        )}
        style={{
          left: hole.left,
          top: hole.top,
          width: hole.width,
          height: hole.height,
          borderRadius: lit ? lit.radius : 0,
          boxShadow: "0 0 0 200vmax rgb(0 0 0 / 0.6)",
        }}
      >
        <span
          className={cn(
            "absolute inset-0 rounded-[inherit] transition-opacity duration-200",
            lit ? "opacity-100" : "opacity-0",
          )}
          style={{
            boxShadow:
              "0 0 0 2px hsl(var(--primary) / 0.9), 0 0 28px 4px hsl(var(--primary) / 0.28)",
          }}
        />
      </div>

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "ds-window ds-glow absolute left-0 top-0 flex flex-col overflow-hidden rounded-[var(--ds-radius-tile)] outline-none",
          phase === "stop" ? "w-[min(360px,calc(100vw-24px))]" : "w-[min(440px,calc(100vw-24px))]",
          settled &&
            cn(
              "transition-[transform,opacity] duration-[280ms] motion-reduce:transition-none",
              EASE,
            ),
        )}
        style={{
          transform: position ? `translate3d(${position.left}px, ${position.top}px, 0)` : undefined,
          opacity: position ? 1 : 0,
          maxHeight: position?.maxHeight ?? "calc(100dvh - 24px)",
        }}
      >
        {phase === "stop" && stop && Icon && (
          <div className="shrink-0 px-5 pt-4">
            <div className="flex items-center gap-3">
              <span className="relative shrink-0">
                <MoxFace mood="happy" size={40} />
                <span className="absolute -bottom-1 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-foreground text-background">
                  <Icon className="h-3 w-3" aria-hidden />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold leading-tight">
                  {stop.chapter}
                </span>
                <span
                  data-testid="tour-count"
                  className="block text-[11.5px] tabular-nums leading-tight text-muted-foreground"
                >
                  {step + 1} of {stops.length}
                </span>
              </span>
              <button
                type="button"
                onClick={() => close()}
                aria-label="Close the tour"
                className={cn(dsIconBtn, "-mr-1.5 h-10 w-10 sm:h-8 sm:w-8")}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-foreground/10">
              <div
                className={cn(
                  "ds-grad-bar h-full w-full origin-left transition-transform duration-[280ms] motion-reduce:transition-none",
                  EASE,
                )}
                style={{ transform: `scaleX(${(step + 1) / stops.length})` }}
              />
            </div>
          </div>
        )}

        <div ref={scrollRef} className="min-h-0 overflow-y-auto overscroll-contain">
          {phase === "welcome" && (
            <div
              key="welcome"
              className="ds-enter flex flex-col items-center px-6 pb-6 pt-8 text-center"
            >
              <span className="mox-float">
                <MoxFace mood="happy" size={72} track />
              </span>
              <h2 id={titleId} className="mt-3 text-[22px] font-bold tracking-[-0.02em]">
                Welcome to Mellox{name ? `, ${name}` : ""}
              </h2>
              <p className="mt-2 max-w-[340px] text-[14px] leading-relaxed text-muted-foreground">
                I&apos;m Mox. I learn your brand and make your marketing. Let me show you around.
              </p>
              <div className="mt-5 grid w-full grid-cols-3 gap-2">
                {(
                  [
                    [Wand, "Create"],
                    [CalendarIcon, "Plan"],
                    [BarChart3, "Grow"],
                  ] as const
                ).map(([PillarIcon, label]) => (
                  <div
                    key={label}
                    className="ds-tile flex flex-col items-center gap-1.5 px-2 py-3 text-[12.5px] font-medium"
                  >
                    <PillarIcon className="h-[18px] w-[18px] text-primary-ink" aria-hidden />
                    {label}
                  </div>
                ))}
              </div>
              <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={() => go(0)}
                  className="mx-cta mx-cta-sm justify-center sm:flex-1"
                >
                  Start the tour
                  <span className="mx-chip" aria-hidden>
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => close()}
                  className={cn(dsGhostBtn, "h-11 px-5 text-[13.5px] sm:h-10 sm:flex-1")}
                >
                  Skip
                </button>
              </div>
              <p className="mt-4 text-[12px] text-muted-foreground">
                You can take it again from your account menu.
              </p>
            </div>
          )}

          {phase === "stop" && stop && (
            <div key={stop.id} className="ds-enter px-5 pt-3" aria-live="polite">
              <h2 id={titleId} className="text-[17px] font-bold leading-snug tracking-[-0.015em]">
                {stop.title}
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                {stop.body}
              </p>
              {stop.tip && (
                <p className="ds-well mt-3 px-3 py-2 text-[12.5px] leading-snug text-foreground/80">
                  {stop.tip}
                </p>
              )}
            </div>
          )}

          {phase === "finish" && (
            <div key="finish" className="ds-enter flex flex-col px-6 pb-6 pt-8">
              <span className="mox-float mx-auto">
                <MoxFace mood="excited" size={72} />
              </span>
              <h2
                id={titleId}
                className="mt-3 text-center text-[22px] font-bold tracking-[-0.02em]"
              >
                You&apos;re ready
              </h2>
              <p className="mt-2 text-center text-[14px] text-muted-foreground">
                Pick a first step.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                {TOUR_FINISH.map((action) => {
                  const ActionIcon = ICONS[action.icon];
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => close(action.id)}
                      className="ds-tile ds-tile-hover group flex items-center gap-3 px-3.5 py-3 text-left text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/12 text-primary-ink">
                        <ActionIcon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">{action.label}</span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => go(step - 1)}
                  className={cn(dsGhostBtn, "h-10 px-4 text-[13px] sm:h-9")}
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => close()}
                  className={cn(dsGhostBtn, "h-10 px-4 text-[13px] sm:h-9")}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Outside the scrolling part, so Next is always there. */}
        {phase === "stop" && (
          <div className="flex shrink-0 items-center gap-2 px-5 pb-4 pt-4">
            <span className="min-w-0 flex-1 text-[11.5px] leading-tight text-muted-foreground">
              <span className="pointer-coarse:hidden">Arrow keys work too</span>
              <span className="hidden pointer-coarse:inline">Or swipe</span>
            </span>
            <button
              type="button"
              onClick={() => go(step - 1)}
              className={cn(dsGhostBtn, "h-10 px-4 text-[13px] sm:h-9")}
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => go(step + 1)}
              className={cn(dsPrimaryBtn, "h-10 min-w-[84px] px-4 text-[13px] sm:h-9")}
            >
              {step === stops.length - 1 ? "Finish" : "Next"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
