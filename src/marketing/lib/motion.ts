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
  };
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  return (
    wasSlow() ||
    memory <= 2 ||
    cores <= 2 ||
    (memory <= 4 && cores <= 4) ||
    savesData()
  );
}

/** "Save data" is on, or the connection is 2G: films stay on their still picture instead of downloading megabytes. */
export function savesData(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c?.saveData || /2g/.test(c?.effectiveType ?? "");
}

/** Sent on window when PerfGuard finds this computer can't keep up (see below). */
export const LITE_EVENT = "mx-lite";
const LITE_KEY = "mx-lite";

/** Found slow earlier in this visit: start light at once instead of finding out again on every page. */
export function wasSlow(): boolean {
  try {
    return sessionStorage.getItem(LITE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSlow() {
  try {
    sessionStorage.setItem(LITE_KEY, "1");
  } catch {
    // private mode: it is measured again on the next page
  }
  window.dispatchEvent(new Event(LITE_EVENT));
}

export function isTouchFirst(): boolean {
  return typeof window !== "undefined" && window.matchMedia(COARSE_QUERY).matches;
}
