"use client";

import { useEffect, type ReactNode } from "react";
import { EB_Garamond } from "next/font/google";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/brand/Logo";
import { ArrowLeft, ArrowRight, Spinner } from "@/components/icons";
import {
  isStoryScene,
  onboardingFilm,
  STORY_SCENES,
  type StoryScene,
} from "@/lib/onboarding/films";
import { useDaylight } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { savesData, SceneFilm, useTallScreen } from "./SceneFilm";
import { Teleport, type TeleportState } from "./Teleport";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// The website headline's serif, for Mox's own lines (.ob-serif).
const garamond = EB_Garamond({
  variable: "--font-ob-serif",
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

/**
 * One screen drifts out as the next drifts in, both the way the person is
 * going, over a landscape that never cuts. Transform and opacity only.
 */
const SLIDE = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 36, scale: 0.985 }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.55, ease: EASE_OUT, opacity: { duration: 0.4, delay: 0.06 } },
  },
  // A leaving screen takes no more taps, so nothing is answered twice.
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -28,
    scale: 0.985,
    pointerEvents: "none" as const,
    transition: { duration: 0.26, ease: [0.4, 0, 0.6, 1] as const },
  }),
};
const FADE = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, pointerEvents: "none" as const, transition: { duration: 0.12 } },
};

/**
 * What sits behind the screen: Mox's world at the ends, the website's own
 * hills behind the questions, and a living scene behind each of Mox's lines.
 */
export type StageScene = "world" | "hills" | "finish" | StoryScene;

export type StageAction = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  /** A quiet pill instead of the gradient one (e.g. "Later"). */
  quiet?: boolean;
  hint?: string | null;
};

/**
 * The one-question shell: never scrolls. Header (logo · progress · Skip),
 * the answer trail, the stage (fills what's left; a screen sizes itself to
 * it) and the dock (Back · scan pill · the primary pill), so the primary
 * action is always on screen, phone or desktop.
 */
export function Stage({
  scene,
  progress,
  minutes,
  hideHeader,
  trail,
  screenKey,
  reduce,
  children,
  onBack,
  onSkip,
  skipping,
  scan,
  action,
  direction = 1,
  teleport = "idle",
  onArrived,
  freezeAt,
}: {
  scene: StageScene;
  progress: number;
  minutes?: number | null;
  hideHeader?: boolean;
  trail?: ReactNode;
  screenKey: string;
  reduce: boolean;
  children: ReactNode;
  onBack?: (() => void) | null;
  onSkip?: (() => void) | null;
  skipping?: boolean;
  scan?: ReactNode;
  action?: StageAction | null;
  /** 1 forward, -1 back: screens slide the way the person is going. */
  direction?: 1 | -1;
  /** The finish screen's press-and-hold, which plays the way into the app. */
  teleport?: TeleportState;
  onArrived?: () => void;
  /** Labs only: hold the teleport at this second. */
  freezeAt?: number;
}) {
  // It is always day in here, like on the website.
  useDaylight();
  const tall = useTallScreen();
  const wide = useTallScreen("(min-aspect-ratio: 8/5)");
  const story = isStoryScene(scene);
  const leaving = teleport === "going" || (freezeAt ?? 0) > 1.2;

  // Mox's scenes are fetched ahead, so each one is there the moment it slides in.
  useEffect(() => {
    if (savesData()) return;
    const links = STORY_SCENES.flatMap((name) => {
      const film = onboardingFilm(name, tall, wide);
      new Image().src = film.poster;
      if (reduce) return [];
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = film.src;
      document.head.appendChild(link);
      return [link];
    });
    return () => links.forEach((l) => l.remove());
  }, [tall, wide, reduce]);

  return (
    <div
      data-mellox-app
      data-ob-stage
      data-scene={scene}
      className={cn(
        garamond.variable,
        "ob-root relative grid h-dvh grid-rows-[auto_auto_minmax(0,1fr)_auto] overflow-hidden bg-background text-foreground",
      )}
    >
      {/* Backgrounds: every scene melts into the next. The hills stay mounted
          underneath, so the ground never disappears between screens. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="ob-hills absolute inset-0"
          initial={false}
          // The camera moves on a little with every answer.
          animate={{ x: reduce ? 0 : `${(0.5 - progress) * 4}%`, scale: 1.06 }}
          transition={{ duration: 1.4, ease: EASE_OUT }}
        >
          <span className="ob-hills-land absolute inset-0" />
          <img src="/Home/scene/cloud-1.webp" alt="" className="ob-cloud ob-cloud-1" />
          <img src="/Home/scene/cloud-3.webp" alt="" className="ob-cloud ob-cloud-2" />
        </motion.div>
        <span className="ob-veil absolute inset-0" />
        <AnimatePresence initial={false}>
          {scene !== "hills" && (
            <motion.div
              key={scene}
              data-scene-layer={scene}
              className="absolute inset-0"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.2 : 1, ease: EASE_OUT }}
            >
              {scene === "finish" ? (
                <Teleport
                  state={teleport}
                  reduce={reduce}
                  onArrived={onArrived}
                  freezeAt={freezeAt}
                />
              ) : story ? (
                <>
                  <SceneFilm
                    name={scene}
                    tall={tall}
                    wide={wide}
                    still={reduce}
                    className="ob-story-pic size-full"
                  />
                  <span className="ob-story-light absolute inset-0" />
                </>
              ) : (
                <div className="ob-scene-wrap absolute inset-x-0 top-0" data-side="left">
                  <SceneFilm
                    name="day"
                    still={reduce}
                    className="ob-scene size-full object-cover"
                  />
                  <span className="ob-scene-scrim absolute inset-0" />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <header
        className={cn(
          "ob-head relative z-10 grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:h-16 sm:px-6",
          hideHeader && "invisible",
        )}
      >
        <span className="justify-self-start">
          <span className="sm:hidden">
            <Logo markOnly height={26} />
          </span>
          <span className="hidden sm:block">
            <Logo height={28} />
          </span>
        </span>
        <div className="flex w-[150px] flex-col items-center gap-1 sm:w-[300px]">
          <div
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.07]"
          >
            <motion.div
              className="ds-grad-bar h-full rounded-full"
              initial={false}
              animate={{ width: `${Math.max(4, progress * 100)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 22 }}
            />
          </div>
          {minutes ? (
            <span className="text-[11px] font-medium text-muted-foreground">
              ~{minutes} min left
            </span>
          ) : (
            <span className="h-[16px]" />
          )}
        </div>
        <div className="justify-self-end">
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              disabled={skipping}
              className="ob-skip inline-flex h-10 items-center rounded-full px-2 text-[12px] sm:px-3 font-medium text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground disabled:opacity-50"
            >
              {skipping ? <Spinner className="mr-1.5 size-3.5 animate-spin" aria-hidden /> : null}
              Skip setup
            </button>
          )}
        </div>
      </header>

      <div className="ob-trail relative z-10 min-w-0 overflow-hidden">
        {trail ?? <div className="h-2" />}
      </div>

      <main className="ob-stage relative z-10 min-h-0 px-4 pb-3 pt-1 sm:px-8 sm:pb-4 sm:pt-3">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={screenKey}
            custom={direction}
            variants={reduce ? FADE : SLIDE}
            initial="enter"
            animate="center"
            exit="exit"
            className="mx-auto h-full w-full max-w-[1080px] will-change-transform"
          >
            {/* Going in: the words clear the way for the picture. */}
            <motion.div
              className={cn("h-full w-full", leaving && "pointer-events-none")}
              initial={false}
              animate={{ opacity: leaving ? 0 : 1, scale: leaving && !reduce ? 0.97 : 1 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              {children}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="ob-foot relative z-20 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:grid sm:grid-cols-[1fr_auto_1fr] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-1 sm:px-6 sm:pb-5">
        <div className="flex min-w-[44px] justify-start">
          {onBack && (
            <motion.button
              type="button"
              onClick={onBack}
              aria-label="Back"
              whileTap={{ scale: 0.9 }}
              className="ob-glass grid size-11 place-items-center rounded-full text-foreground/70 transition hover:-translate-x-0.5 hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden />
            </motion.button>
          )}
        </div>
        <div className="order-first flex w-full justify-center sm:order-none sm:w-auto">{scan}</div>
        <div className="flex min-w-[44px] flex-col items-end gap-1">
          <AnimatePresence initial={false}>
            {action && (
              <motion.span
                key="primary"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
                className="inline-flex"
              >
                {/* The website's own main button; a quiet action stays glass. */}
                <button
                  type="button"
                  onClick={action.onClick}
                  disabled={action.disabled || action.busy}
                  className={
                    action.quiet
                      ? "ob-glass inline-flex h-12 items-center gap-2 rounded-full px-5 text-[14px] font-semibold disabled:opacity-50"
                      : "mx-cta"
                  }
                >
                  {action.busy && action.quiet ? (
                    <Spinner className="size-4 animate-spin" aria-hidden />
                  ) : null}
                  {action.label}
                  {action.quiet ? (
                    !action.busy && <ArrowRight className="size-4" aria-hidden />
                  ) : (
                    <span className="mx-chip" aria-hidden>
                      {action.busy ? <Spinner className="animate-spin" /> : <ArrowRight />}
                    </span>
                  )}
                </button>
              </motion.span>
            )}
          </AnimatePresence>
          {action?.hint && (
            <p className="max-w-[220px] text-right text-[11px] leading-tight text-muted-foreground">
              {action.hint}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
