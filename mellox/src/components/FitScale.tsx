"use client";

import { useEffect } from "react";

/**
 * Writes --fit on <html>: 1 on a tall screen, shrinking to 0.6 on a short one (small laptops, 150% display scaling).
 * Pinned full-screen scenes use it (responsive-polish.css) so their content fits the height instead of being cut off.
 */
export default function FitScale() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const set = () => {
      raf = 0;
      const fit = Math.min(1, Math.max(0.6, window.innerHeight / 840));
      root.style.setProperty("--fit", fit.toFixed(3));
    };
    const onResize = () => {
      if (!raf) raf = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
