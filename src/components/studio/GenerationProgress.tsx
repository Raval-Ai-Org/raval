"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Minus, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { duration, ease } from "@/lib/motion";
import { RATIOS } from "@/lib/studio/aspect";
import { STUDIO_FORMATS, type StudioType } from "@/lib/studio/formats";
import { isActiveJob, type StudioJobOutput } from "@/lib/studio/jobs";
import { isTextPiece, makingPictures, makingRatio } from "@/lib/studio/making";
import type { StudioSession } from "@/lib/studio/session-store";
import { MakingMark, MakingTile } from "./making/MakingTile";
import { useElapsed } from "./studio-ui";

/** Typical seconds per format: past twice this, the screen says it is slow. */
const TYPICAL_SECONDS: Record<StudioType, number> = {
  social: 20,
  carousel: 30,
  story: 30,
  image: 50,
  ad: 60,
  video: 140,
  script: 20,
  article: 45,
};

/** The words a text piece has so far, shown on its page as they are written. */
function draftWords(out: StudioJobOutput): { title?: string; line?: string } {
  const title = out.article?.title ?? out.script?.title ?? out.title;
  const line =
    out.article?.dek ??
    out.script?.hook ??
    out.variants?.[0]?.body?.split("\n").find((l) => l.trim());
  return { title, line };
}

/**
 * Generation: the piece itself, in its real shape, under a moving light until
 * each picture is ready. One line says what is being made and one says the
 * step; everything else is the picture.
 *
 * This view re-renders every second (the timer), so every swap in it is
 * enter-only: an exit animation interrupted by a re-render can strand.
 */
export function GenerationProgress({
  session,
  onCancel,
  cancelling,
  onBackground,
}: {
  session: StudioSession;
  onCancel: () => void;
  cancelling?: boolean;
  /** Leave this screen; the piece keeps being made and the corner tile follows it. */
  onBackground?: () => void;
}) {
  const format = STUDIO_FORMATS[session.type];
  const reduce = !!useReducedMotion();
  // Only a running job counts: a video made from its storyboard starts with
  // the finished storyboard job still on the session.
  const job = session.job && isActiveJob(session.job) ? session.job : null;
  const stages = format.stages;
  const stageIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === job?.stage),
  );
  const elapsed = useElapsed(job ? Date.parse(job.created_at) : session.updatedAt);
  const slow = elapsed > TYPICAL_SECONDS[session.type] * 2;
  const step = slow
    ? "Taking a little longer. You can leave this screen"
    : job
      ? (stages[stageIndex]?.label ?? "Starting")
      : "Starting";

  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => {
    if (!confirmCancel) return;
    const t = window.setTimeout(() => setConfirmCancel(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmCancel]);

  const media = job?.output?.media;
  const ratio = makingRatio(
    session.type,
    session.controls,
    media ?? session.lastGood?.output.media,
  );
  const pictures = useMemo(
    () => makingPictures(session.type, session.controls, media),
    [session.type, session.controls, media],
  );
  // A video from its storyboard: the key frames the person approved play under the light.
  const reel = useMemo(
    () =>
      session.type === "video" && session.lastGood?.output.storyboard
        ? (session.lastGood.output.media ?? [])
            .filter((m) => m.kind === "image" && m.status === "ready" && m.url)
            .map((m) => m.url!)
        : [],
    [session.type, session.lastGood],
  );
  const [scene, setScene] = useState(0);
  useEffect(() => {
    if (reduce || reel.length < 2) return;
    const t = window.setInterval(() => setScene((i) => (i + 1) % reel.length), 4200);
    return () => window.clearInterval(t);
  }, [reel.length, reduce]);

  // A set shows its newest finished picture; a press on a small one keeps it.
  const [picked, setPicked] = useState<number | null>(null);
  const newest = pictures.reduce((last, p, i) => (p.url ? i : last), 0);
  const at = picked ?? newest;
  const main = pictures[at] ?? pictures[0];
  const words = isTextPiece(session.type, session.controls) ? draftWords(job?.output ?? {}) : null;

  return (
    <div className="flex h-full min-h-[360px] flex-col items-center gap-3 px-4 pb-5 pt-4 @3xl/composer:gap-4 @3xl/composer:pb-6 @3xl/composer:pt-6">
      <h2 className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-tight text-foreground">
        <MakingMark />
        Creating your {format.noun}
      </h2>

      {/* The piece, as large as the screen allows, never scrolled. */}
      <div className="relative min-h-0 w-full flex-1 [container-type:size]">
        <div className="absolute inset-0 grid place-items-center">
          <MakingTile
            key={main.key}
            id={`${session.id}:${main.key}`}
            src={main.url}
            kind={main.kind}
            under={reel[scene % Math.max(1, reel.length)]}
            className="rounded-[clamp(16px,4cqmin,32px)]"
            style={{
              aspectRatio: `${RATIOS[ratio].w} / ${RATIOS[ratio].h}`,
              width: `min(100cqw, calc(min(100cqh, 640px) * ${RATIOS[ratio].w / RATIOS[ratio].h}))`,
            }}
          >
            {words?.title || words?.line ? (
              <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-[hsl(var(--surface-3))] via-[hsl(var(--surface-3)/0.88)] to-transparent px-[8%] pb-[8%] pt-[22%]">
                {words.title ? (
                  <span
                    key={words.title}
                    className="studio-reveal line-clamp-3 text-[clamp(16px,5.5cqmin,26px)] font-semibold leading-[1.15] tracking-tight text-foreground"
                  >
                    {words.title}
                  </span>
                ) : null}
                {words.line ? (
                  <span
                    key={words.line}
                    className="studio-reveal mt-2 line-clamp-3 text-[13px] leading-snug text-muted-foreground"
                  >
                    {words.line}
                  </span>
                ) : null}
              </span>
            ) : null}
          </MakingTile>
        </div>
      </div>

      {/* The rest of a set: small, each clearing as its own picture arrives. */}
      {pictures.length > 1 ? (
        <ul
          className="flex max-w-full shrink-0 gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]"
          aria-label={format.label}
        >
          {pictures.map((p, i) => (
            <li key={p.key} className="shrink-0">
              <button
                type="button"
                disabled={!p.url}
                aria-label={p.url ? `Show ${i + 1}` : `${i + 1} is being made`}
                aria-current={i === at ? "true" : undefined}
                onClick={() => setPicked(i)}
                className={cn(
                  "block overflow-hidden rounded-[9px] outline-offset-2 transition-opacity",
                  i === at ? "outline-2 outline-foreground" : p.url ? "hover:opacity-80" : "",
                )}
              >
                <MakingTile
                  id={`${session.id}:${p.key}:s`}
                  src={p.url}
                  kind={p.kind}
                  className="h-12 rounded-[9px] @3xl/composer:h-14"
                  style={{ aspectRatio: `${RATIOS[ratio].w} / ${RATIOS[ratio].h}` }}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex min-h-11 w-full max-w-[560px] shrink-0 items-center justify-center gap-2">
        {confirmCancel ? (
          <motion.div
            key="confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: duration.base }}
            className="flex items-center gap-1.5"
          >
            <span className="mr-1 text-[13px] text-foreground">Stop and discard?</span>
            <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(false)}>
              Keep going
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onCancel}
              loading={cancelling}
              className="text-danger"
            >
              Stop
            </Button>
          </motion.div>
        ) : (
          <>
            <p
              className="min-w-0 truncate text-[13px] text-muted-foreground"
              aria-live="polite"
              role="status"
            >
              <motion.span
                key={step}
                className="inline-block max-w-full truncate align-bottom"
                initial={reduce ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: duration.medium, ease: ease.emphasized }}
              >
                {step}
              </motion.span>
            </p>
            {onBackground ? (
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 rounded-full text-muted-foreground"
                onClick={onBackground}
                aria-label="Run in background"
                title="Run in background. You'll see it in the corner."
              >
                <Minus />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 rounded-full text-muted-foreground"
              onClick={() => setConfirmCancel(true)}
              loading={cancelling}
              aria-label="Cancel"
              title="Cancel"
            >
              <X />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
