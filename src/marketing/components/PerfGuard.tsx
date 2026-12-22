"use client";

import { useEffect } from "react";
import { isWeakDevice, markSlow } from "@/marketing/lib/motion";
import { usePathname } from "next/navigation";

/**
 * Keeps the site light on weak devices:
 *  - sections that are well off screen get data-off, which pauses their looping animations (see responsive-polish.css)
 *  - a device with little memory / few cores, a slow connection or "save data" gets html[data-lite], which drops the costliest effects
 *  - a computer that looks fine on paper but draws fewer than about 38 frames a second while scrolling is measured and gets
 *    the same light version for the rest of the visit; smooth scrolling hands back to the browser too (SmoothScroll.tsx)
 * Nothing here changes layout or content.
 */
export default function PerfGuard() {
  const path = usePathname();

  useEffect(() => {
    const site = document.querySelector<HTMLElement>(".marketing-v2");
    const weak = isWeakDevice();
    site?.toggleAttribute("data-lite", weak);
    if (weak) return;

    // frame times, counted only while the page is really scrolling and once loading is over
    const gaps: number[] = [];
    let raf = 0;
    let last = 0;
    let until = 0;
    const ready = performance.now() + 3500;
    const stop = () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const tick = (now: number) => {
      if (last && !document.hidden && now - last < 1000) gaps.push(now - last);
      last = now;
      if (gaps.length >= 90) {
        const middle = [...gaps].sort((a, b) => a - b)[45];
        if (middle > 26) {
          stop();
          site?.setAttribute("data-lite", "");
          return markSlow();
        }
        gaps.splice(0, 45); // keep an eye on it: a laptop can slow down when it gets warm
      }
      raf = now < until ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const onScroll = () => {
      const now = performance.now();
      if (now < ready) return;
      until = now + 120;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return stop;
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          (e.target as HTMLElement).toggleAttribute("data-off", !e.isIntersecting);
      },
      { rootMargin: "800px 0px 800px 0px" },
    );
    const watch = () =>
      document
        .querySelectorAll<HTMLElement>(
          "main > section, main > div > section, main section[class], footer",
        )
        .forEach((s) => io.observe(s));
    watch();
    const t = window.setTimeout(watch, 1200);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
      document.querySelectorAll("[data-off]").forEach((n) => n.removeAttribute("data-off"));
    };
  }, [path]);

  return null;
}
