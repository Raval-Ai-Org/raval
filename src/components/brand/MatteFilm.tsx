"use client";

// A see-through film that plays in every browser: ordinary H.264 with the
// colour on top and its matte below, put together here on a small canvas. The
// still shows at once; the film plays over it, ends on that same still, rests,
// and plays again now and then or when `cue` changes. It waits while it is off
// screen. Reduced motion, a data saver or a film that can't play simply leaves
// the still. Used by Mox's moods and the four brain characters.

import { useEffect, useRef, useState } from "react";
import { savesData } from "@/lib/saves-data";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "./mox/MoxFace";

export function MatteFilm({
  film: src,
  still,
  frame: native,
  restMs,
  delayMs = 500,
  cue = 0,
}: {
  /** One film, or several it plays in turn: each performance is the next one. */
  film: string | readonly string[];
  /** The same picture as the film's first and last frame. */
  still: string;
  /** Side of one square frame in the file. */
  frame: number;
  /** Rest between two performances. Null: it plays only when `cue` changes. */
  restMs: number | null;
  /** Before the first one: the page's own work comes first. */
  delayMs?: number;
  /** Change it to play now. */
  cue?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<() => void>(() => {});
  const [live, setLive] = useState(false);
  const films = typeof src === "string" ? src : src.join("|");

  useEffect(() => {
    const el = canvas.current;
    if (!el || prefersReducedMotion() || savesData(true)) return;
    const box = el.clientWidth || 96;
    // At least twice its size on screen: a small character stays smooth at 1x.
    const sharp = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    const size = Math.min(native, Math.round(box * sharp));
    el.width = size;
    el.height = size;
    const out = el.getContext("2d");
    const pad = document.createElement("canvas");
    pad.width = size;
    pad.height = size * 2;
    const ctx = pad.getContext("2d", { willReadFrequently: true });
    if (!out || !ctx) return;
    ctx.imageSmoothingQuality = "high";

    const film = document.createElement("video");
    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";

    const list = films.split("|");
    let turn = 0;
    let raf = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;
    let last = -1;
    let gone = false;
    let seen = true;
    let waiting = false;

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
      if (!film.paused && !film.ended) raf = requestAnimationFrame(draw);
    };
    const start = () => {
      if (gone || !film.paused) return;
      clearTimeout(rest);
      if (!seen) {
        // On its own time it plays when it comes into view; a missed turn is missed.
        waiting = restMs !== null;
        return;
      }
      waiting = false;
      if (list.length > 1 || !film.src) film.src = list[turn++ % list.length];
      film.currentTime = 0;
      last = -1;
      film.play().then(
        () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(draw);
        },
        () => {
          // It couldn't start: the still stays, and it tries again later.
          if (!gone && restMs !== null) rest = setTimeout(start, restMs * 2);
        },
      );
    };
    const onEnd = () => {
      // The last frame is the still, so nothing moves when it takes over.
      setLive(false);
      if (restMs === null) return;
      rest = setTimeout(() => {
        if (document.hidden) document.addEventListener("visibilitychange", start, { once: true });
        else start();
      }, restMs);
    };
    film.addEventListener("ended", onEnd);
    play.current = start;
    const watch =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            seen = entry.isIntersecting;
            if (seen && waiting) start();
          });
    watch?.observe(el);
    if (restMs !== null) rest = setTimeout(start, delayMs);
    return () => {
      gone = true;
      play.current = () => {};
      watch?.disconnect();
      clearTimeout(rest);
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", start);
      film.removeEventListener("ended", onEnd);
      film.pause();
      film.removeAttribute("src");
      film.load();
    };
  }, [films, native, restMs, delayMs]);

  useEffect(() => {
    if (cue) play.current();
  }, [cue]);

  return (
    <>
      <img
        src={still}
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
