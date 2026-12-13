"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { STATIC_MOTION_QUERY } from "@/marketing/lib/motion";
import "./autopilot.css";

const LEAD = "Marketing on autopilot";
/* who Mellox is for: once the line is typed and the switch is on, the last word rolls through these */
const AUDIENCES = [
  "agencies",
  "e-commerce",
  "cafés",
  "startups",
  "restaurants",
  "clinics",
  "salons",
  "gyms",
  "real estate",
  "coaches",
  "dentists",
  "law firms",
  "boutiques",
  "SaaS",
  "hotels",
  "bakeries",
  "creators",
  "local shops",
  "schools",
  "in-house teams",
] as const;
const TAIL = `for ${AUDIENCES[0]}`;
const ROTATE_MS = 2200; // how long each audience stays up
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
 * "Marketing on autopilot [switch] for agencies", then the last word rolls through AUDIENCES.
 * Desktop: the section pins on the dark page and scrolling drives it. The line types itself, the switch turns on, and the
 * screen turns to daylight with the line sitting in a pill. From there the page stays light (<html data-dawn> switches
 * night.css off); scrolling back runs it in reverse. The dark theme stays dark instead.
 * Touch and reduced-motion visitors get the finished pill, with the switch turning on as it comes into view.
 */
export default function AudienceToggle() {
  const [pinned, setPinned] = useState(false);
  const [typed, setTyped] = useState(TOTAL);
  const [on, setOn] = useState(false);
  const root = useRef<HTMLElement>(null);
  const [word, setWord] = useState(0);
  const [prevWord, setPrevWord] = useState<number | null>(null);
  const [slotW, setSlotW] = useState<number | null>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const wordRef = useRef(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia(STATIC_MOTION_QUERY);
    const html = document.querySelector<HTMLElement>(".marketing-v2") ?? document.documentElement;
    // in the dark theme daylight never comes back: the page stays dark to the foot
    const dawn = (day: boolean) => html.toggleAttribute("data-dawn", day && !document.documentElement.hasAttribute("data-sky"));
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
      dawn(d >= 0.5);
    };

    // touch / reduced motion: no pinning; daylight returns once the pill has scrolled up the screen
    const still = () => {
      const top = el.getBoundingClientRect().top;
      setOn(top < window.innerHeight * 0.7);
      dawn(top < window.innerHeight * 0.25);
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
    window.addEventListener("mx-sky", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("mx-sky", sync);
      stop();
      html.removeAttribute("data-dawn");
    };
  }, []);

  const afterLead = typed - LEAD.length;
  const tailCount = afterLead - 1;
  const rolling = on && tailCount >= TAIL.length;

  // roll the audience word while the line is finished and the switch is on; back to "agencies" when it un-types
  useEffect(() => {
    if (!rolling) {
      wordRef.current = 0;
      setWord(0);
      setPrevWord(null);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const w = wordRef.current;
      wordRef.current = (w + 1) % AUDIENCES.length;
      setPrevWord(w);
      setWord(wordRef.current);
      window.clearTimeout(id);
      id = window.setTimeout(() => setPrevWord(null), 900); // the outgoing word has left by now
    }, ROTATE_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(id);
    };
  }, [rolling]);

  // the word slot eases to the width of the incoming word, so the pill grows and shrinks smoothly
  useLayoutEffect(() => {
    const read = () => setSlotW(measure.current ? measure.current.offsetWidth : null);
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [word, rolling, pinned]);

  return (
    <section ref={root} className={`at${pinned ? " is-pinned" : ""}`} aria-label={`${LEAD} for ${AUDIENCES.slice(0, -1).join(", ")} and ${AUDIENCES[AUDIENCES.length - 1]}`}>
      <div className="at-stick">
        <div className="at-pill" aria-hidden="true">
          <span>
            <Typed text={LEAD} count={typed} />
          </span>

          <span className={`at-switch${on ? " is-on" : ""}${afterLead > 0 ? "" : " is-waiting"}`}>
            <i />
          </span>

          {rolling ? (
            <span className="at-tail">
              for
              <span className="at-rot" style={slotW ? { width: slotW } : undefined}>
                <span ref={measure} className="at-measure">
                  {AUDIENCES[word]}
                </span>
                {prevWord !== null && (
                  <span key={`o${prevWord}-${word}`} className="at-word is-out">
                    {AUDIENCES[prevWord]}
                  </span>
                )}
                <span key={`i${word}`} className={`at-word${prevWord !== null ? " is-in" : ""}`}>
                  {AUDIENCES[word]}
                </span>
              </span>
            </span>
          ) : (
            tailCount > 0 && (
              <span>
                <Typed text={TAIL} count={tailCount} />
              </span>
            )
          )}
        </div>
      </div>
    </section>
  );
}
