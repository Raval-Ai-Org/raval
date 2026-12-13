"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import "./preloader.css";
import { isTouchFirst, prefersStaticMotion } from "@/marketing/lib/motion";

/* cloud bank: left clouds leave to the left, right clouds to the right */
const CLOUDS: { src: string; side: "l" | "r"; style: CSSProperties }[] = [
  { src: "/Home/scene/cloud-1.webp", side: "l", style: { left: "-14vw", top: "-6vh", width: "52vw", ["--d" as string]: "19s" } },
  { src: "/Home/scene/cloud-3.webp", side: "r", style: { right: "-16vw", top: "4vh", width: "50vw", ["--d" as string]: "16s" } },
  { src: "/Home/scene/cloud-3.webp", side: "l", style: { left: "-10vw", bottom: "-12vh", width: "58vw", ["--d" as string]: "22s" } },
  { src: "/Home/scene/cloud-1.webp", side: "r", style: { right: "-12vw", bottom: "-16vh", width: "60vw", ["--d" as string]: "18s" } },
  { src: "/Home/scene/cloud-1.webp", side: "l", style: { left: "18vw", top: "62vh", width: "26vw", ["--d" as string]: "14s", opacity: 0.7 } },
  { src: "/Home/scene/cloud-3.webp", side: "r", style: { right: "20vw", top: "-4vh", width: "22vw", ["--d" as string]: "24s", opacity: 0.6 } },
];
const STORAGE_KEY = "mx-preloaded";
const MIN_MS = 1500; // shortest time the intro stays up, so the animation always finishes
const MAX_MS = 5000; // never hold the site hostage on a slow connection
const EXIT_MS = 1100;

/**
 * Branded intro, shown once per browser session (first page of the visit only).
 * - The pre-hydration script in layout.tsx hides it instantly for returning visitors (no flash).
 * - <noscript> hides it when JavaScript is off, so content is never blocked.
 * - Reduced motion gets a quick, calm fade instead of the full sequence.
 */
export default function Preloader() {
  const [mounted, setMounted] = useState(true);
  const [done, setDone] = useState(false);
  const [pct, setPct] = useState(0);
  const pctRef = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    // Returning visitor: the head script already set data-preloaded, and CSS hides the overlay.
    if (root.hasAttribute("data-preloaded")) return;
    // Touch-first devices get a static site: no intro animation at all.
    if (isTouchFirst()) {
      root.setAttribute("data-preloaded", "1"); // CSS hides the overlay
      return;
    }

    const reduce = prefersStaticMotion();
    const minMs = reduce ? 500 : MIN_MS;
    root.classList.add("mx-lock");

    const start = performance.now();
    let ready = document.readyState === "complete";
    let fontsReady = false;
    let raf = 0;
    let finished = false;
    const timers: number[] = [];

    const onLoad = () => {
      ready = true;
    };
    if (!ready) window.addEventListener("load", onLoad, { once: true });
    document.fonts?.ready.then(() => {
      fontsReady = true;
    });
    if (!document.fonts) fontsReady = true;

    const finish = () => {
      if (finished) return;
      finished = true;
      setDone(true);
      try {
        sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {}
      timers.push(
        window.setTimeout(() => {
          root.classList.remove("mx-lock");
          root.setAttribute("data-preloaded", "1");
          setMounted(false);
        }, reduce ? 450 : EXIT_MS),
      );
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const loaded = ready && fontsReady;
      // glide toward 88% while things load, then to 100% once ready and the minimum time has passed
      const timeTarget = Math.min(100, (elapsed / minMs) * 100);
      const target = loaded ? Math.min(100, timeTarget) : Math.min(88, timeTarget);
      pctRef.current += (target - pctRef.current) * 0.12;
      const shown = Math.min(100, Math.round(pctRef.current));
      setPct((p) => (p === shown ? p : shown));

      if ((loaded && elapsed >= minMs && pctRef.current > 99) || elapsed >= MAX_MS) {
        pctRef.current = 100;
        setPct(100);
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // safety net that does not depend on animation frames (throttled in background tabs)
    timers.push(window.setTimeout(finish, MAX_MS + 400));

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("load", onLoad);
      root.classList.remove("mx-lock");
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`mx-pre ${done ? "is-done" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={done ? "Mellox is ready" : "Loading Mellox"}
    >
      {/* the same sky as the home hero, so the intro hands straight into the page */}
      <div className="mx-pre-sky" aria-hidden="true" />
      <div className="mx-pre-sun" aria-hidden="true" />

      {/* a cloud bank that parts to the sides on exit */}
      <div className="mx-pre-clouds" aria-hidden="true">
        {CLOUDS.map((c, i) => (
          <span key={i} className={`mx-pre-cloud ${c.side}`} style={c.style}>
            <img src={c.src} alt="" width={1185} height={689} decoding="async" />
          </span>
        ))}
      </div>

      <div className="mx-pre-center">

        <div className="mx-pre-foot" aria-hidden="true">
          <span className="mx-pre-bar">
            <span style={{ transform: `scaleX(${pct / 100})` }} />
          </span>
          <span className="mx-pre-count">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
