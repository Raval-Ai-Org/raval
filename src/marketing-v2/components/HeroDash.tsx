"use client";

import { useEffect, useRef } from "react";
import AppMock from "@/marketing-v2/components/hero/AppMock";
import { prefersStaticMotion } from "@/marketing-v2/lib/motion";
import "./hero-background.css"; // the headline lines, caret and the app window live here

/**
 * The Mellox app home, coded (see hero/AppMock). It is drawn at 1540 x 1040 and scaled to the panel width.
 *  - Scroll reveal: it fades from dim to full strength as it scrolls into view (--rv, 0..1, eased) by a time-smoothed rAF
 *    loop that sleeps when nothing is moving. There is no tilt.
 */
export default function HeroDash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const slot = el?.parentElement; // untransformed wrapper, used to measure scroll progress
    if (!el || !slot) return;

    const reduce = prefersStaticMotion();

    const t = { p: 0 };
    const c = { p: 0 };
    let raf = 0;
    let last = 0;

    const measure = () => {
      const vh = window.innerHeight;
      const top = slot.getBoundingClientRect().top;
      // 0 when the panel's top is near the bottom of the screen, 1 once it has risen to ~30% down
      t.p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.95 - top) / (vh * 0.65)));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const reveal = 1 - Math.exp(-dt / 0.14);

      c.p += (t.p - c.p) * reveal;

      el.style.setProperty("--rv", c.p.toFixed(4));

      const resting = Math.abs(t.p - c.p) < 0.0005;
      raf = resting ? 0 : requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const onScroll = () => {
      measure();
      kick();
    };

    measure();
    c.p = t.p;
    el.style.setProperty("--rv", c.p.toFixed(4));

    // scale the 1540px-wide app to whatever width the panel has
    const fit = () => el.style.setProperty("--ui-s", String(el.clientWidth / 1540));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="hero-dash relative"
      role="img"
      aria-label="The Mellox workspace: your brand, your content pipeline and Autopilot in one app"
    >
      <div className="hero-dash-ui">
        <AppMock />
      </div>
    </div>
  );
}
