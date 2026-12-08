"use client";

import { useEffect } from "react";
import { STATIC_MOTION_QUERY } from "@/marketing-v2/lib/motion";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** smoothstep between a and b: 0 before a, 1 after b, eased in between */
const phase = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Scroll driver for the home hero scene (.sky-scene). The scene is a tall section with a sticky, full-screen stage;
 * scrolling through it plays one shot: the copy lifts away, the clouds part, the hills sink out of frame,
 * the meadow rises into view and the app window grows to centre stage.
 *
 * It only writes CSS custom properties (0..1 per layer) on the scene; hero-scene.css turns them into transforms.
 * The value is eased towards the real scroll position, and the loop sleeps when nothing is moving.
 * Static visitors (reduced motion, touch-first) get the flat layout from CSS and no script work at all.
 */
export default function HeroSceneMotion() {
  useEffect(() => {
    const scene = document.querySelector<HTMLElement>(".sky-scene");
    if (!scene) return;
    const mq = window.matchMedia(STATIC_MOTION_QUERY);

    let target = 0;
    let current = 0;
    let raf = 0;
    let last = 0;
    let running = false;

    const apply = (p: number) => {
      const s = scene.style;
      const copy = phase(0, 0.3, p);
      s.setProperty("--p", p.toFixed(4));
      s.setProperty("--p-copy", copy.toFixed(4));
      s.setProperty("--p-cloud", phase(0, 0.62, p).toFixed(4));
      s.setProperty("--p-hills", phase(0.02, 0.5, p).toFixed(4));
      s.setProperty("--p-meadow", phase(0.04, 0.7, p).toFixed(4));
      s.setProperty("--p-dash", phase(0, 0.74, p).toFixed(4));
      // once the copy has gone, take it out of the tab order and the accessibility tree's way
      scene.classList.toggle("is-copy-gone", copy > 0.98);
    };

    const measure = () => {
      const r = scene.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      target = run > 0 ? clamp(-r.top / run) : 0;
    };

    const frame = (now: number) => {
      // rAF's timestamp is the frame start, which can be earlier than the performance.now() taken in onScroll:
      // never let a zero or negative step through, or the easing below overshoots and diverges
      const step = (now - last) / 1000;
      const dt = step > 0 ? Math.min(0.05, step) : 0.016;
      last = Math.max(last, now);
      current = clamp(current + (target - current) * (1 - Math.exp(-dt / 0.09)));
      if (Math.abs(target - current) < 0.0004) {
        current = target;
        raf = 0;
      } else {
        raf = requestAnimationFrame(frame);
      }
      apply(current);
    };

    const onScroll = () => {
      measure();
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      measure();
      current = target;
      apply(current);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      raf = 0;
      for (const k of ["--p", "--p-copy", "--p-cloud", "--p-hills", "--p-meadow", "--p-dash"])
        scene.style.removeProperty(k);
      scene.classList.remove("is-copy-gone");
    };

    const sync = () => (mq.matches ? stop() : start());
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return null;
}
