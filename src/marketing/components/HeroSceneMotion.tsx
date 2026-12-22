"use client";

import { useEffect } from "react";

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
 * It only writes one CSS custom property (0..1) on each layer; hero-scene.css turns them into transforms.
 * The value is eased towards the real scroll position, and the loop sleeps when nothing is moving.
 * Visitors who asked for reduced motion get the flat layout from CSS and no script work at all.
 */
export default function HeroSceneMotion() {
  useEffect(() => {
    const scene = document.querySelector<HTMLElement>(".sky-scene");
    if (!scene) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let target = 0;
    let current = 0;
    let raf = 0;
    let last = 0;
    let running = false;

    // each value goes straight to the layers that use it. The properties don't inherit (hero-scene.css), so moving the
    // app window never makes the browser re-check the thousand little parts inside it
    const layers = (
      [
        ["--p-copy", ".sky-copy, .sky-sun", 0, 0.3],
        ["--p-cloud", ".sky-cloud, .sky-curs", 0, 0.62],
        ["--p-hills", ".sky-hills", 0.02, 0.5],
        ["--p-meadow", ".sky-meadow, .sky-mist", 0.04, 0.7],
        ["--p-dash", ".sky-dash", 0, 0.74],
      ] as const
    ).map(([key, find, from, to]) => ({
      key,
      from,
      to,
      els: Array.from(scene.querySelectorAll<HTMLElement>(find)),
      now: "",
    }));

    const apply = (p: number) => {
      for (const l of layers) {
        const v = phase(l.from, l.to, p).toFixed(4);
        if (v === l.now) continue;
        l.now = v;
        for (const el of l.els) el.style.setProperty(l.key, v);
      }
      // once the copy has gone, take it out of the tab order and the accessibility tree's way
      scene.classList.toggle("is-copy-gone", phase(0, 0.3, p) > 0.98);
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
      current = clamp(current + (target - current) * (1 - Math.exp(-dt / 0.05)));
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
      for (const l of layers) {
        l.now = "";
        for (const el of l.els) el.style.removeProperty(l.key);
      }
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
