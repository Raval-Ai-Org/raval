"use client";

// Mox acting: a real 3D performance per mood (laughing, looking around, amazed,
// worried, nodding off), cut out so he can stand on anything. The still shows
// at once; the film plays over it, ends on that same still, rests, and plays
// again now and then or when `cue` changes. The film is ordinary H.264 with its
// matte underneath, put together here on a small canvas, so it is see-through
// in every browser. Reduced motion, a data saver or a film that can't play
// simply leaves the still. Films: scripts/mox-moods.py.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MoxMoodName } from "@/lib/billing/gauge";
import { savesData } from "@/lib/saves-data";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "./MoxFace";

/** How long Mox rests between two performances. */
const REST_MS: Record<MoxMoodName, number> = {
  full: 9000,
  calm: 7000,
  wow: 1500,
  low: 6000,
  empty: 4000,
};

export function MoxMood({
  mood,
  cue = 0,
  className,
}: {
  mood: MoxMoodName;
  /** Change it to make Mox act now (a hover, a new balance). */
  cue?: number;
  className?: string;
}) {
  return (
    <span aria-hidden data-mood={mood} className={cn("relative block select-none", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={mood}
          className="absolute inset-0 block origin-bottom"
          initial={{ opacity: 0, scale: 0.9, y: "6%" }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ type: "spring", stiffness: 260, damping: 20, opacity: { duration: 0.2 } }}
        >
          <Film mood={mood} cue={cue} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Film({ mood, cue }: { mood: MoxMoodName; cue: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<() => void>(() => {});
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el || prefersReducedMotion() || savesData()) return;
    const box = el.clientWidth || 96;
    const size = Math.min(288, Math.round(box * Math.min(3, window.devicePixelRatio || 1)));
    el.width = size;
    el.height = size;
    const out = el.getContext("2d");
    const pad = document.createElement("canvas");
    pad.width = size;
    pad.height = size * 2;
    const ctx = pad.getContext("2d", { willReadFrequently: true });
    if (!out || !ctx) return;

    const film = document.createElement("video");
    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.src = `/brand/mox/moods/${mood}.mp4`;

    let frame = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;
    let last = -1;
    let gone = false;

    const draw = () => {
      if (gone) return;
      if (film.readyState >= 2 && film.currentTime !== last) {
        last = film.currentTime;
        ctx.drawImage(film, 0, 0, size, size * 2);
        const colour = ctx.getImageData(0, 0, size, size);
        const matte = ctx.getImageData(0, size, size, size).data;
        for (let i = 0; i < matte.length; i += 4) colour.data[i + 3] = matte[i];
        out.putImageData(colour, 0, 0);
        setLive(true);
      }
      if (!film.paused && !film.ended) frame = requestAnimationFrame(draw);
    };
    const start = () => {
      if (gone || !film.paused) return;
      clearTimeout(rest);
      film.currentTime = 0;
      film.play().then(
        () => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(draw);
        },
        () => {
          // It couldn't start: the still stays, and he tries again later.
          if (!gone) rest = setTimeout(start, REST_MS[mood] * 2);
        },
      );
    };
    const onEnd = () => {
      // The last frame is the still, so nothing moves when it takes over.
      setLive(false);
      rest = setTimeout(() => {
        if (document.hidden) document.addEventListener("visibilitychange", start, { once: true });
        else start();
      }, REST_MS[mood]);
    };
    film.addEventListener("ended", onEnd);
    play.current = start;
    // The page's own work first.
    rest = setTimeout(start, 500);
    return () => {
      gone = true;
      play.current = () => {};
      clearTimeout(rest);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", start);
      film.removeEventListener("ended", onEnd);
      film.pause();
      film.removeAttribute("src");
      film.load();
    };
  }, [mood]);

  useEffect(() => {
    if (cue) play.current();
  }, [cue]);

  return (
    <>
      <img
        src={`/brand/mox/moods/${mood}.webp`}
        alt=""
        draggable={false}
        decoding="async"
        className={cn("absolute inset-0 size-full object-contain", live && "opacity-0")}
      />
      <canvas
        ref={canvas}
        data-live={live}
        className={cn("absolute inset-0 size-full", !live && "opacity-0")}
      />
    </>
  );
}
