"use client";

import { useEffect, useRef } from "react";
import "./visitor-cursor.css";

/** Mouse users only: phones, tablets and pens keep their own pointer. */
const FINE_POINTER = "(pointer: fine) and (hover: hover)";
const TEXT_FIELD =
  'input:not([type]), input[type="text"], input[type="email"], input[type="search"], input[type="url"], input[type="tel"], input[type="password"], input[type="number"], textarea, [contenteditable=""], [contenteditable="true"]';
const CLICKABLE =
  'button, [role="button"], summary, select, label, input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"], [role="switch"], [role="tab"], [role="menuitem"]';

type Mode = { label: string; color: string };
/** The visitor's own cursor is always Mellox green; only the tag's words change. The other cursors on the site are grey. */
const GREEN = "#16a34a";
const MODES = {
  idle: { label: "You", color: GREEN },
  link: { label: "Open", color: GREEN },
  external: { label: "Open ↗", color: GREEN },
  field: { label: "Type", color: GREEN }, // over a text field
  click: { label: "Click", color: GREEN },
  clicking: { label: "Clicking", color: "#14532d" },
  selecting: { label: "Selecting", color: GREEN },
  typing: { label: "Typing", color: GREEN },
  down: { label: "Scrolling ↓", color: GREEN },
  up: { label: "Scrolling ↑", color: GREEN },
} satisfies Record<string, Mode>;

const isTextField = (t: EventTarget | null): t is HTMLElement =>
  t instanceof HTMLElement && t.matches(TEXT_FIELD);

/**
 * The visitor's own cursor, drawn like the live cursors in the hero (an arrow with a name tag), and the tag says what
 * you are doing: "Scrolling ↓", "Clicking", "Open" over a link, "Click" over a button, "Selecting" while dragging across
 * text, "Typing" in a field. The browser's own pointers (hand, I-beam) never show: over a text field the arrow stays
 * until you click into it, then it becomes our own text cursor. Tags switch instantly, with no fade, and everything is
 * written straight to the DOM, so it never re-renders.
 */
export default function VisitorCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const tag = el?.querySelector("em");
    const ring = el?.querySelector("i");
    if (!el || !tag || !ring) return;
    const mq = window.matchMedia(FINE_POINTER);
    const root = document.documentElement;

    let hoverTarget: Element | null = null;
    let hover: Mode = MODES.idle;
    let scrollMode: Mode | null = null;
    let pressMode: Mode | null = null;
    let typing = false;
    let shown: Mode | null = null;
    let downAt: { x: number; y: number } | null = null;
    let scrollTimer = 0;
    let typeTimer = 0;
    let on = false;

    /** over the field you are typing in (it has focus): show our text cursor instead of the arrow */
    const overActiveField = () => {
      const field = hoverTarget?.closest(TEXT_FIELD);
      return !!field && field === document.activeElement;
    };

    const render = () => {
      const m =
        pressMode ??
        (typing ? MODES.typing : null) ??
        scrollMode ??
        (overActiveField() ? MODES.typing : hover);
      if (m !== shown) {
        shown = m;
        tag.textContent = m.label;
        el.style.setProperty("--c", m.color);
      }
      el.classList.toggle("is-text", overActiveField());
    };

    const modeFor = (t: Element | null): Mode => {
      if (!t) return MODES.idle;
      const a = t.closest<HTMLAnchorElement>("a[href]");
      if (a) return a.host && a.host !== location.host ? MODES.external : MODES.link;
      if (t.closest(CLICKABLE)) return MODES.click;
      // over a text field the arrow stays, and its tag says what a click will do
      if (t.closest(TEXT_FIELD)) return MODES.field;
      return MODES.idle;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!root.classList.contains("mx-cursor-on")) root.classList.add("mx-cursor-on");
      el.classList.remove("is-away");
      if (
        downAt &&
        pressMode === MODES.clicking &&
        (hover === MODES.idle || hover === MODES.field) &&
        Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8
      ) {
        pressMode = MODES.selecting;
        render();
      }
    };
    const onOver = (e: PointerEvent) => {
      hoverTarget = e.target instanceof Element ? e.target : null;
      hover = modeFor(hoverTarget);
      render();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      downAt = { x: e.clientX, y: e.clientY };
      pressMode = MODES.clicking;
      ring.classList.remove("is-pulse");
      void ring.offsetWidth; // restart the ripple
      ring.classList.add("is-pulse");
      render();
    };
    const onUp = () => {
      downAt = null;
      pressMode = null;
      render();
    };
    const onFocusChange = () => render(); // clicking into (or out of) a field swaps arrow and text cursor at once
    const onKey = (e: KeyboardEvent) => {
      if (!isTextField(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      typing = true;
      render();
      clearTimeout(typeTimer);
      typeTimer = window.setTimeout(() => {
        typing = false;
        render();
      }, 700);
    };
    let lastY = window.scrollY;
    const scrolled = (dir: "up" | "down") => {
      scrollMode = MODES[dir];
      render();
      clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrollMode = null;
        render();
      }, 220);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY) scrolled(e.deltaY > 0 ? "down" : "up");
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) scrolled(y > lastY ? "down" : "up");
      lastY = y;
    };
    const onLeave = () => el.classList.add("is-away");

    const listeners: [EventTarget, string, EventListener][] = [
      [window, "pointermove", onMove as EventListener],
      [window, "pointerover", onOver as EventListener],
      [window, "pointerdown", onDown as EventListener],
      [window, "pointerup", onUp],
      [window, "wheel", onWheel as EventListener],
      [window, "scroll", onScroll],
      [document, "focusin", onFocusChange],
      [document, "focusout", onFocusChange],
      [document, "keydown", onKey as EventListener],
      [root, "mouseleave", onLeave],
    ];
    const start = () => {
      if (on) return;
      on = true;
      shown = null;
      render();
      for (const [t, type, fn] of listeners) t.addEventListener(type, fn, { passive: true });
    };
    const stop = () => {
      if (!on) return;
      on = false;
      for (const [t, type, fn] of listeners) t.removeEventListener(type, fn);
      clearTimeout(scrollTimer);
      clearTimeout(typeTimer);
      root.classList.remove("mx-cursor-on");
    };

    const sync = () => (mq.matches ? start() : stop());
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return (
    <div ref={ref} className="mx-cursor is-away" aria-hidden="true">
      <i />
      {/* arrow */}
      <svg className="mx-cursor-arrow" viewBox="0 0 20 24">
        <path
          d="M3 2l12 8.4-5.4 1.1 3.2 6.5-2.7 1.3-3.2-6.5L3 16.2z"
          fill="var(--c)"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      {/* our own text cursor, shown over the field you are typing in */}
      <svg className="mx-cursor-beam" viewBox="0 0 14 26">
        <path
          d="M3 2.5h8M3 23.5h8M7 2.5v21"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M3 2.5h8M3 23.5h8M7 2.5v21"
          fill="none"
          stroke="var(--c)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <em>You</em>
    </div>
  );
}
