"use client";

import { useEffect } from "react";

/**
 * Arriving at /features#something from another page: the flow above grows to its full height just after the page mounts,
 * so the browser's first jump lands short. Jump again once it has settled, unless the visitor has started scrolling.
 */
export default function HashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const timers = [120, 500, 1100].map((ms) => window.setTimeout(jump, ms));
    const stop = () => timers.forEach((t) => window.clearTimeout(t));
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
    return () => {
      stop();
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, []);
  return null;
}
