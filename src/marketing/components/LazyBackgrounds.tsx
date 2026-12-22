"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import "./lazy-backgrounds.css";

/** The large painted backgrounds below the first screen. CSS pictures have no `loading="lazy"` of their own. */
const DEFERRED = ".cc, .fb-media, .tm, .rs-scene, .tr-sky, .tr-hills, .ct-hello";

/** Runs before the first paint: marks the page as the website (.mx-site, globals.css) and holds the pictures back.
    Without JavaScript it never runs, so every picture still shows. */
export const DEFER_BACKGROUNDS_SCRIPT =
  "document.documentElement.classList.add('mx-site');if('IntersectionObserver' in window)document.documentElement.classList.add('mx-defer-bg')";

/** Lets each one load when it is about two screens away. */
export default function LazyBackgrounds() {
  const path = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-bg", "");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "1400px 0px" },
    );
    const watch = () =>
      document
        .querySelectorAll(`.marketing-v2 :is(${DEFERRED}):not([data-bg])`)
        .forEach((n) => io.observe(n));
    watch();
    const t = window.setTimeout(watch, 1500); // sections that mount after the page does
    return () => {
      window.clearTimeout(t);
      io.disconnect();
    };
  }, [path]);

  return null;
}
