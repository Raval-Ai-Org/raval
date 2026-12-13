"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Keeps the site light on weak devices:
 *  - sections that are well off screen get data-off, which pauses their looping animations (see responsive-polish.css)
 *  - a device with little memory / few cores, a slow connection or "save data" gets html[data-lite], which drops the costliest effects
 * Nothing here changes layout or content.
 */
export default function PerfGuard() {
  const path = usePathname();

  useEffect(() => {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const weak =
      (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
      (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) ||
      !!nav.connection?.saveData ||
      /2g/.test(nav.connection?.effectiveType ?? "");
    document.querySelector<HTMLElement>(".marketing-v2")?.toggleAttribute("data-lite", weak);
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
        .querySelectorAll<HTMLElement>("main > section, main > div > section, main section[class]")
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
