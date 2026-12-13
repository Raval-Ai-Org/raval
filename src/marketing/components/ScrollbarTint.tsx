"use client";

import { useEffect, useRef } from "react";

/**
 * A slim website scrollbar that takes the colour of the band beside it: its track matches that band, so it melts into
 * the page, and the handle turns light over dark bands and dark over light ones. Only full-width backgrounds are read,
 * so a card near the edge never changes it. The rules live here, not in a stylesheet, because they style <html> itself
 * and must go away when a person leaves the website.
 */

type RGB = [number, number, number];

const css = (track: string, thumb: string, hover: string) => `
html { scrollbar-width: auto !important; scrollbar-color: auto !important; background-color: ${track}; }
html::-webkit-scrollbar { width: 9px; height: 9px; }
html::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
html::-webkit-scrollbar-track { background: ${track}; }
html::-webkit-scrollbar-thumb { min-height: 48px; border: 2px solid ${track}; border-radius: 99px; background: ${thumb}; }
html::-webkit-scrollbar-thumb:hover { background: ${hover}; }
@supports not selector(::-webkit-scrollbar) {
  html { scrollbar-width: thin !important; scrollbar-color: ${thumb} ${track} !important; }
}`;

export default function ScrollbarTint() {
  const style = useRef<HTMLStyleElement>(null);

  useEffect(() => {
    const sheet = style.current;
    // any CSS colour (oklab, color-mix results) becomes plain numbers by painting one pixel with it
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!sheet || !ctx) return;

    const read = (color: string): [number, number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgba(0,0,0,0)";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };

    /** The solid colour of an element's background at height `y`, or null when it is see-through there. */
    const paintOf = (el: Element, y: number): RGB | null => {
      const s = getComputedStyle(el);
      if (s.backgroundImage.startsWith("linear-gradient")) {
        const stops = (s.backgroundImage.match(/(?:rgba?|oklab|oklch|color)\([^()]*\)/g) ?? []).map(read);
        if (stops.length) {
          const box = el.getBoundingClientRect();
          const at = Math.min(1, Math.max(0, (y - box.top) / (box.height || 1))) * (stops.length - 1);
          const a = stops[Math.floor(at)];
          const b = stops[Math.ceil(at)];
          const k = at - Math.floor(at);
          if (a[3] > 0.5 && b[3] > 0.5) return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as RGB;
        }
      }
      const c = read(s.backgroundColor);
      return c[3] > 0.5 ? [c[0], c[1], c[2]] : null;
    };

    const bandAt = (): RGB => {
      const w = document.documentElement.clientWidth;
      const y = window.innerHeight / 2;
      for (const el of document.elementsFromPoint(w - 4, y)) {
        if (el === document.documentElement || el === document.body || el.getBoundingClientRect().width < w * 0.8) continue;
        const paint = paintOf(el, y);
        if (paint) return paint;
      }
      return [255, 255, 255];
    };

    let now: RGB | null = null;
    let goal: RGB = [255, 255, 255];
    let frame = 0;
    let written = "";

    const write = (c: RGB) => {
      const [r, g, b] = c.map(Math.round);
      const dark = 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
      const ink = dark ? "255 255 255" : "13 17 20";
      const next = css(`rgb(${r} ${g} ${b})`, `rgb(${ink} / ${dark ? 0.26 : 0.2})`, `rgb(${ink} / ${dark ? 0.45 : 0.38})`);
      if (next !== written) sheet.textContent = written = next;
    };

    // ease towards the new colour instead of snapping
    const step = () => {
      frame = 0;
      const from: RGB = now ?? goal;
      const mixed = from.map((v, i) => v + (goal[i] - v) * 0.22) as RGB;
      const done = mixed.every((v, i) => Math.abs(goal[i] - v) < 2);
      now = done ? goal : mixed;
      write(now);
      if (!done) frame = requestAnimationFrame(step);
    };

    let queued = 0;
    const check = () => {
      queued = 0;
      goal = bandAt();
      if (!frame) frame = requestAnimationFrame(step);
    };
    const later = () => {
      if (!queued) queued = requestAnimationFrame(check);
    };

    check();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    // bands also change colour without a scroll (day turning to night, a new page)
    const timer = window.setInterval(later, 500);
    return () => {
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      window.clearInterval(timer);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
    };
  }, []);

  return <style ref={style} />;
}
