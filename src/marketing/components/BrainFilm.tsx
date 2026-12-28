"use client";

import { useEffect, useRef, useState } from "react";

export type BrainName = "brand" | "audience" | "competitors" | "market";

/**
 * A brain's character. The still is always there; while `on`, it dances, then does its own
 * work, in turn. The films are plain H.264 with the matte below the colour
 * (scripts/brain-characters.py), joined here on a small canvas, so they are see-through
 * in every browser. Weak devices, a data saver and reduced motion keep the still.
 */
export default function BrainFilm({
  name,
  on = true,
  onDone,
}: {
  name: BrainName;
  on?: boolean;
  /** One of a group: it plays once, says it is done, and the next one goes. */
  onDone?: () => void;
}) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !on || el.closest("[data-lite]")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const size = Math.min(400, Math.round((el.clientWidth || 120) * 2));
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

    const list = [`/brains/film/${name}-dance.mp4`, `/brains/film/${name}.mp4`];
    let turn = 0;
    let raf = 0;
    let rest = 0;
    let last = -1;
    let gone = false;
    let seen = false;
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
      window.clearTimeout(rest);
      if (gone || !seen || !film.paused || el.closest("[data-lite]")) return;
      film.src = list[turn++ % list.length];
      last = -1;
      film.currentTime = 0;
      film.play().then(
        () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(draw);
        },
        () => {}, // it can't play here: the still stays
      );
    };
    const onEnd = () => {
      setLive(false); // the last frame is the still
      if (done.current) done.current();
      else rest = window.setTimeout(start, 2600);
    };
    film.addEventListener("ended", onEnd);
    // the film is only fetched once the character is really on screen
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      window.clearTimeout(rest);
      if (seen) rest = window.setTimeout(start, 350);
    });
    watch.observe(el);
    return () => {
      gone = true;
      watch.disconnect();
      window.clearTimeout(rest);
      cancelAnimationFrame(raf);
      film.removeEventListener("ended", onEnd);
      film.pause();
      film.removeAttribute("src");
      film.load();
      setLive(false);
    };
  }, [name, on]);

  return (
    <span className="brain-film" aria-hidden="true">
      <img
        loading="lazy"
        decoding="async"
        src={`/brains/${name}.webp`}
        alt=""
        width={400}
        height={400}
        style={live ? { opacity: 0 } : undefined}
      />
      <canvas ref={canvas} style={live ? undefined : { opacity: 0 }} />
    </span>
  );
}
