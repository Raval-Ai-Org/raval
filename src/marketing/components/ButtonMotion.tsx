"use client";

import { useEffect } from "react";

const BUTTONS = ".ft-go, .ft-mail, .fq-cta, .tm-cta, .tr-cta, .fc-btn, .hero-start button, .mx-cta";

/**
 * Glossy buttons: on hover the arrow circle slides out right and comes back in on the left (pure CSS). Moving away should play
 * that in reverse, which CSS alone cannot do (it cannot tell "just left" from "never touched"), so this adds an .mx-out class
 * for the length of the reverse animation.
 */
export default function ButtonMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const find = (t: EventTarget | null) => (t instanceof Element ? (t.closest(BUTTONS) as HTMLElement | null) : null);
    const leave = (e: MouseEvent | FocusEvent) => {
      const b = find(e.target);
      if (!b || (e.relatedTarget instanceof Node && b.contains(e.relatedTarget))) return;
      b.classList.add("mx-out");
    };
    const enter = (e: Event) => find(e.target)?.classList.remove("mx-out");
    const done = (e: AnimationEvent) => {
      if (e.animationName === "mx-chip-back") find(e.target)?.classList.remove("mx-out");
    };
    document.addEventListener("mouseout", leave);
    document.addEventListener("focusout", leave);
    document.addEventListener("mouseover", enter);
    document.addEventListener("focusin", enter);
    document.addEventListener("animationend", done);
    return () => {
      document.removeEventListener("mouseout", leave);
      document.removeEventListener("focusout", leave);
      document.removeEventListener("mouseover", enter);
      document.removeEventListener("focusin", enter);
      document.removeEventListener("animationend", done);
    };
  }, []);
  return null;
}
