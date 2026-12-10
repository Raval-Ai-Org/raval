"use client";

import { useEffect, useRef, useState } from "react";
import { STATIC_MOTION_QUERY } from "@/marketing/lib/motion";
import "./autopilot.css";

const LEAD = "Marketing on autopilot";
const TAIL = "for agencies";
// what gets typed, in order: the sentence, the switch (one keystroke), the audience
const TOTAL = LEAD.length + 1 + TAIL.length;

/* the scroll story, as fractions of the pinned distance */
const TYPE_FROM = -0.12;
const TYPE_TO = 0.34;
const FLIP_AT = 0.46; // the switch turns on, once
const DAWN_FROM = 0.56;
const DAWN_LEN = 0.16;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Text still being typed: the last three letters carry the colour, like a lit caret. */
function Typed({ text, count }: { text: string; count: number }) {
  const shown = text.slice(0, Math.max(0, count));
  if (count >= text.length || count <= 0) return <>{shown}</>;
  const cut = Math.max(0, shown.length - 3);
  return (
    <>
      {shown.slice(0, cut)}
      <span className="at-hot">{shown.slice(cut)}</span>
    </>
  );
}

/**
 * "Marketing on autopilot [switch] for agencies".
 * Desktop: the section pins on the dark page and scrolling drives it. The line types itself, the switch turns on, and the
 * screen turns to daylight with the line sitting in a pill. From there the page stays light (<html data-dawn> switches
 * night.css off); scrolling back runs it in reverse.
 * Touch and reduced-motion visitors get the finished pill, with the switch turning on as it comes into view.
 */
export default function AudienceToggle() {
  const [pinned, setPinned] = useState(false);
  const [typed, setTyped] = useState(TOTAL);
  const [on, setOn] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia(STATIC_MOTION_QUERY);
    const html = document.querySelector<HTMLElement>(".marketing-v2") ?? document.documentElement;
    let raf = 0;
    let stop = () => {};

    const scrub = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const s = total > 0 ? -r.top / total : 0;

      setTyped(Math.round(clamp01((s - TYPE_FROM) / (TYPE_TO - TYPE_FROM)) * TOTAL));
      setOn(s >= FLIP_AT);

      // daylight
      const d = smooth(clamp01((s - DAWN_FROM) / DAWN_LEN));
      el.style.setProperty("--d", d.toFixed(3));
      el.style.setProperty("--pill", clamp01(d * 3).toFixed(3));
      html.toggleAttribute("data-dawn", d >= 0.5);
    };

    // touch / reduced motion: no pinning; daylight returns once the pill has scrolled up the screen
    const still = () => {
      const top = el.getBoundingClientRect().top;
      setOn(top < window.innerHeight * 0.7);
      html.toggleAttribute("data-dawn", top < window.innerHeight * 0.25);
    };

    const sync = () => {
      stop();
      const pin = !mq.matches;
      setPinned(pin);
      const read = pin ? scrub : still;
      const onScroll = () => {
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = 0;
            read();
          });
        }
      };
      if (pin) {
        el.classList.add("is-pinned"); // apply the height now, so the first read measures the pinned layout
      } else {
        el.classList.remove("is-pinned");
        el.style.removeProperty("--d");
        el.style.removeProperty("--pill");
        setTyped(TOTAL);
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      read();
      stop = () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        cancelAnimationFrame(raf);
        raf = 0;
      };
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop();
      html.removeAttribute("data-dawn");
    };
  }, []);

  const afterLead = typed - LEAD.length;
  const tailCount = afterLead - 1;

  return (
    <section ref={root} className={`at${pinned ? " is-pinned" : ""}`} aria-label={`${LEAD} ${TAIL}`}>
      <div className="at-stick">
        <div className="at-pill" aria-hidden="true">
          <span>
            <Typed text={LEAD} count={typed} />
          </span>

          <span className={`at-switch${on ? " is-on" : ""}${afterLead > 0 ? "" : " is-waiting"}`}>
            <i />
          </span>

          {tailCount > 0 && (
            <span>
              <Typed text={TAIL} count={tailCount} />
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
