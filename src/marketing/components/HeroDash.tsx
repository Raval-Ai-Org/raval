"use client";

import { useEffect, useRef } from "react";
import AppMock from "@/marketing/components/hero/AppMock";
import "./hero-background.css"; // the headline lines, caret and the app window live here

/**
 * The Mellox app home, coded (see hero/AppMock). It is drawn at 1540 x 1040 and scaled to the panel width: CSS works the
 * scale out for the first paint (hero-scene.css), and this writes the same number for browsers without tan(atan2()).
 */
export default function HeroDash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--ui-s", String(el.clientWidth / 1540));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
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
