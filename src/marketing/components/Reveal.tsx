"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scroll reveals: headings and cards that are still below the fold fade and rise as they arrive.
 *
 * - Added by script only, so a crawler or a visitor without JavaScript always sees the full page.
 * - Only things that start below the fold are hidden, and a check a few times a second shows anything the
 *   observer missed once it is on or above the screen, so nothing can stay hidden. Things further down keep waiting.
 * - Uses `translate` (not `transform`), so it never fights an element's own transform animation.
 * - Skips the pinned, scroll-driven scenes (they animate themselves) and visitors who prefer reduced motion.
 */
const TARGETS =
  "main h2, main .fc-bento > *, main [class*='-card']:not(.st-card):not(.tm-card), main .pz-sec-pill, main [class$='-pill']";
const SKIP = ".sky-scene, .ba, .at, .pt, .fb, .st, .tm, .gm, nav, header, [data-no-reveal]";

export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    )
      return;

    const seen = new WeakSet<Element>();
    const hidden: HTMLElement[] = [];
    const show = (el: HTMLElement) => {
      el.classList.add("rv-in");
      io.unobserve(el);
      // once it has arrived, give the element back its own transitions (hover lifts and so on)
      window.setTimeout(() => el.classList.remove("rv", "rv-in"), 1600);
    };
    const io: IntersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          show(e.target as HTMLElement);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const scan = () => {
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (seen.has(el) || el.closest(SKIP)) return;
        seen.add(el);
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.95 || r.height === 0) return; // already on screen: leave it alone
        const sibling = Array.from(el.parentElement?.children ?? []).indexOf(el);
        el.style.setProperty("--rv-d", `${Math.min(Math.max(sibling, 0), 5) * 70}ms`);
        el.classList.add("rv");
        hidden.push(el);
        io.observe(el);
      });
    };

    const t0 = window.setTimeout(scan, 120);
    const t1 = window.setTimeout(scan, 1200); // content that mounts a little later
    // a safety net, never a deadline: it only touches what a person can already see (a very fast jump down the page)
    const safety = window.setInterval(() => {
      if (document.hidden) return;
      const vh = window.innerHeight;
      for (const el of hidden)
        if (
          el.classList.contains("rv") &&
          !el.classList.contains("rv-in") &&
          el.getBoundingClientRect().top < vh * 0.7
        )
          show(el);
    }, 1500);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearInterval(safety);
      io.disconnect();
      hidden.forEach((el) => el.classList.remove("rv", "rv-in"));
    };
  }, [pathname]);

  return null;
}
