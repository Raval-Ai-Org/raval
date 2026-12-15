// One definition of "this visitor gets a static site", shared by the JS gates and mirrored in CSS.
//
// Static = prefers-reduced-motion, or a touch-first device (phones, tablets: primary pointer is coarse / cannot hover).
// "Static" is about layout: no pinned, scroll-driven scenes. Loops and transitions still run there; only
// prefers-reduced-motion stops them.
// Desktops, laptops and touchscreen laptops (primary pointer is a mouse/trackpad) keep the full animated experience.
// CSS mirrors this exact list in `@media (prefers-reduced-motion: reduce), (pointer: coarse), (hover: none)`.

export const STATIC_MOTION_QUERY =
  "(prefers-reduced-motion: reduce), (pointer: coarse), (hover: none)";
export const COARSE_QUERY = "(pointer: coarse), (hover: none)";

export function prefersStaticMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(STATIC_MOTION_QUERY).matches;
}

/** For loops and timers that move on their own: they run on phones too, and stop only on request. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * A device or connection that should get the lighter site: little memory or few cores, or "save data" / 2G.
 * PerfGuard drops the costliest effects for it and SmoothScroll leaves scrolling to the browser.
 */
export function isWeakDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  return (
    memory <= 2 ||
    cores <= 2 ||
    (memory <= 4 && cores <= 4) ||
    !!nav.connection?.saveData ||
    /2g/.test(nav.connection?.effectiveType ?? "")
  );
}

export function isTouchFirst(): boolean {
  return typeof window !== "undefined" && window.matchMedia(COARSE_QUERY).matches;
}
