"use client";

import { useEffect, useRef } from "react";

/**
 * The website's scrollbar: no track at all, so the sky and the hills run to the very edge of the window, and a small
 * floating handle that can still be dragged. A painted track can only be one colour, and beside a sky that fades from
 * blue to white it read as a cut strip.
 *
 * The rules live here, not in a stylesheet, because they style <html> itself and must go away when a person leaves the
 * website. Without JavaScript the browser's own scrollbar stays.
 */
const HIDE = `
html { scrollbar-width: none !important; }
html::-webkit-scrollbar { width: 0; height: 0; display: none; }`;

export default function ScrollbarTint() {
  const thumb = useRef<HTMLDivElement>(null);
  const style = useRef<HTMLStyleElement>(null);

  useEffect(() => {
    const el = thumb.current;
    const sheet = style.current;
    if (!el || !sheet) return;
    // phones and tablets draw their own thin bar while a finger scrolls; a second one beside it only looks like a fault
    if (window.matchMedia("(pointer: coarse)").matches) return;
    sheet.textContent = HIDE;

    let frame = 0;
    let page = 0; // the page's height, read again only when it changes: reading it on every scroll step forces a layout
    const place = () => {
      frame = 0;
      const view = window.innerHeight;
      if (!page) page = document.documentElement.scrollHeight;
      if (page <= view + 4) {
        el.style.display = "none";
        return;
      }
      const height = Math.max(48, (view / page) * view);
      const top = (window.scrollY / (page - view)) * (view - height - 8) + 4;
      el.style.display = "block";
      el.style.height = `${height}px`;
      el.style.transform = `translate3d(0, ${top}px, 0)`;
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const resized = () => {
      page = 0;
      later();
    };

    // dragging the handle moves the page by the same share of its length
    const grab = (down: PointerEvent) => {
      down.preventDefault();
      const from = down.clientY;
      const start = window.scrollY;
      const ratio =
        (document.documentElement.scrollHeight - window.innerHeight) /
        Math.max(1, window.innerHeight - el.offsetHeight - 8);
      el.setPointerCapture(down.pointerId);
      const move = (e: PointerEvent) => window.scrollTo(0, start + (e.clientY - from) * ratio);
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    };

    place();
    el.addEventListener("pointerdown", grab);
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", resized);
    // the page grows as pictures and sections arrive
    const grow = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resized);
    grow?.observe(document.body);
    return () => {
      el.removeEventListener("pointerdown", grab);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", resized);
      grow?.disconnect();
      cancelAnimationFrame(frame);
      sheet.textContent = "";
    };
  }, []);

  return (
    <>
      <style ref={style} />
      <div
        ref={thumb}
        aria-hidden="true"
        style={{
          display: "none",
          position: "fixed",
          top: 0,
          right: 3,
          width: 6,
          zIndex: 2147483000,
          borderRadius: 99,
          // grey with a light rim reads on the blue sky, on white and on the night alike
          background: "rgb(120 130 140 / 0.6)",
          boxShadow: "0 0 0 1px rgb(255 255 255 / 0.45)",
          cursor: "grab",
          touchAction: "none",
        }}
      />
    </>
  );
}
