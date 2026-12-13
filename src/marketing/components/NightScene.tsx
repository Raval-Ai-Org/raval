"use client";

import { useEffect, useRef } from "react";
import { Megaphone, MessageCircle, PenLine, Search, Send } from "lucide-react";
import "./night-scene.css";

/**
 * "Mox works all day. And all night.": the short bridge from the light page into the dark one. A clock runs from
 * the morning to 2 AM while a playhead travels a timeline; a finished job (a post, a reply, an SEO check, a blog, an ad) pops up each time it passes one,
 * and the band turns from daylight to night with it. It ends on #050706, the colour the next section starts on.
 *
 * One number (`--p`, 0..1, from how far the band has scrolled up the screen) drives everything; CSS reads it.
 * Reduced-motion visitors get the finished night.
 */

const START = 9 * 60 + 41; // 9:41 AM
const END = 26 * 60 + 7; // 2:07 AM the next day

// what Mox gets done as the day goes by: not only posts
const STOPS = [
  { at: 0.08, name: "Post", done: "Published", Icon: Send },
  { at: 0.27, name: "Reply", done: "Sent", Icon: MessageCircle },
  { at: 0.46, name: "SEO", done: "Checked", Icon: Search },
  { at: 0.65, name: "Blog", done: "Written", Icon: PenLine },
  { at: 0.84, name: "Ads", done: "Created", Icon: Megaphone },
];

const TICKS = [
  { at: (12 * 60 - START) / (END - START), label: "12 PM" },
  { at: (18 * 60 - START) / (END - START), label: "6 PM" },
  { at: (24 * 60 - START) / (END - START), label: "12 AM" },
];

// what the playhead looks like as the day goes by: each takes over once `from` is reached (6 PM is about 0.5)
const SKY = [
  { from: 0, key: "morning" },
  { from: 0.13, key: "noon" },
  { from: 0.31, key: "evening" },
  { from: 0.47, key: "sunset" },
  { from: 0.6, key: "crescent" },
  { from: 0.73, key: "half" },
  { from: 0.86, key: "full" },
] as const;

const RAY_TURNS = [0, 45, 90, 135, 180, 225, 270, 315];

function Rays({ y, length }: { y: number; length: number }) {
  return (
    <g className="ns-rays">
      {RAY_TURNS.map((deg) => (
        <rect
          key={deg}
          x="18.6"
          y={y}
          width="2.8"
          height={length}
          rx="1.4"
          transform={`rotate(${deg} 20 20)`}
        />
      ))}
    </g>
  );
}

function SkyShape({ kind }: { kind: (typeof SKY)[number]["key"] }) {
  switch (kind) {
    case "morning":
      return (
        <>
          <Rays y={4.5} length={4.5} />
          <circle cx="20" cy="20" r="8.5" />
        </>
      );
    case "noon":
      return (
        <>
          <Rays y={0} length={7.5} />
          <circle cx="20" cy="20" r="10.5" />
        </>
      );
    case "evening":
      return (
        <>
          <Rays y={3} length={4} />
          <circle cx="20" cy="20" r="11.5" />
        </>
      );
    case "sunset":
      return (
        <>
          <path d="M7 23a13 13 0 0 1 26 0Z" />
          <rect x="3" y="24.5" width="34" height="2.6" rx="1.3" />
          <rect x="9" y="29.5" width="22" height="2.4" rx="1.2" />
          <rect x="15" y="34" width="10" height="2.2" rx="1.1" />
        </>
      );
    case "crescent":
      return (
        <>
          <circle className="ns-shadow" cx="20" cy="20" r="15" />
          <path
            d="M24.5 5.6a15 15 0 1 0 9.9 22.6 12 12 0 0 1-9.9-22.6Z"
            transform="rotate(180 20 20)"
          />
        </>
      );
    case "half":
      return (
        <>
          <circle className="ns-shadow" cx="20" cy="20" r="15" />
          <path d="M20 5a15 15 0 0 1 0 30Z" />
          <circle className="ns-crater" cx="27" cy="15" r="2.2" />
          <circle className="ns-crater" cx="25" cy="27" r="1.6" />
        </>
      );
    default:
      return (
        <>
          <circle cx="20" cy="20" r="15.5" />
          <circle className="ns-crater" cx="14" cy="14.5" r="3.4" />
          <circle className="ns-crater" cx="25.5" cy="17" r="2.2" />
          <circle className="ns-crater" cx="22" cy="27.5" r="3" />
          <circle className="ns-crater" cx="12.5" cy="25" r="1.6" />
          <circle className="ns-crater" cx="27" cy="9.5" r="1.3" />
        </>
      );
  }
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function clockText(p: number) {
  const m = Math.round(START + (END - START) * p) % (24 * 60);
  const h24 = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { time: `${h12}:${mm}`, ampm: h24 < 12 ? "AM" : "PM" };
}

export default function NightScene() {
  const root = useRef<HTMLElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const ampm = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const chips = Array.from(el.querySelectorAll<HTMLElement>(".ns-chip"));
    const skies = Array.from(el.querySelectorAll<SVGElement>(".ns-sky"));

    const write = (p: number) => {
      const set = (k: string, v: number) => el.style.setProperty(k, v.toFixed(4));
      set("--p", p);
      set("--n", smooth(0.3, 0.7, p)); // 0 = daylight, 1 = night
      set("--t", smooth(0.28, 0.5, p)); // text turns white a little before the sky is dark
      const c = clockText(p);
      if (time.current) time.current.textContent = c.time;
      if (ampm.current) ampm.current.textContent = c.ampm;
      chips.forEach((chip, i) => chip.classList.toggle("is-on", p >= STOPS[i].at));
      const now = SKY.reduce((at, s, i) => (p >= s.from ? i : at), 0);
      skies.forEach((sky, i) => sky.classList.toggle("is-now", i === now));
    };

    const page = document.querySelector<HTMLElement>(".marketing-v2");

    // dusk: the band sits right under the top picture, so the page stays light while that is pinned and turns
    // to night as the band comes up. The words wait (--w) so they are never grey on grey
    const paint = (d: number) => {
      el.style.setProperty("--d", d.toFixed(4));
      el.style.setProperty("--w", smooth(0.55, 0.95, d).toFixed(4));
      if (!page) return;
      const mix = (day: number, night: number) => Math.round(day + (night - day) * d);
      const dusk = d > 0 && d < 1 ? `rgb(${mix(255, 5)} ${mix(255, 7)} ${mix(255, 6)})` : "";
      page.style.backgroundColor = dusk;
      page.style.transition = dusk ? "none" : ""; // eased here already; a CSS fade on top would trail the hero's edge
      // the hero's lower edge fades into the page, so it has to know the colour the page is at
      if (dusk) page.style.setProperty("--dusk-bg", dusk);
      else page.style.removeProperty("--dusk-bg");
      page.toggleAttribute("data-night", d >= 0.5); // halfway, the sections take their night colours
    };

    // Where the scroll says the day is. The clock waits at 9:41 until the band is high on the screen, so the whole
    // day is watched, then runs to 2:07 as the band nears the top
    const aim = () => {
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      return {
        p: still ? 1 : clamp01((vh * 0.46 - top) / (vh * 0.52)),
        // long enough to see dusk fall and lift again, but done before the black section below comes into view
        // a dark-mode hero hands over to a page that is already night
        d: document.documentElement.hasAttribute("data-sky")
          ? 1
          : smooth(
              0,
              1,
              clamp01(
                (vh * 0.99 - top) / Math.min(vh * 0.46, Math.max(1, el.offsetHeight - vh * 0.01)),
              ),
            ),
      };
    };

    // What is drawn follows that, so a mouse wheel's steps don't show as jumps. The playhead and clock ride a
    // spring with no bounce: they ease away from a standstill as well as into one. The page colour stays tighter.
    const SPRING = 7; // per second; lower is softer
    const GLIDE_MS = 220;
    let { p, d } = aim();
    let speed = 0;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      const to = aim();
      const dt = Math.min(64, last ? now - last : 16) / 1000;
      last = now;
      const gap = p - to.p;
      const pull = speed + SPRING * gap;
      const decay = Math.exp(-SPRING * dt);
      p = still ? to.p : clamp01(to.p + (gap + pull * dt) * decay);
      speed = (speed - SPRING * pull * dt) * decay;
      d += (to.d - d) * (still ? 1 : 1 - Math.exp((-dt * 1000) / GLIDE_MS));
      const settled =
        Math.abs(to.p - p) < 0.0008 && Math.abs(speed) < 0.004 && Math.abs(to.d - d) < 0.002;
      if (settled) {
        ({ p, d } = to);
        speed = 0;
      }
      write(p);
      paint(d);
      raf = settled ? 0 : requestAnimationFrame(frame);
      if (settled) last = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    // the day / night switch changes the page at once (the switch cross-fades the whole screen itself)
    const onSky = () => {
      ({ d } = aim());
      paint(d);
      onScroll();
    };
    write(p);
    paint(d);
    // a reload part-way down the page must open in the right colour at once, not fade in from white
    if (page) {
      page.style.transition = "none";
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(frame);
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("mx-sky", onSky);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("mx-sky", onSky);
      page?.removeAttribute("data-night");
      if (page) page.style.backgroundColor = page.style.transition = "";
      page?.style.removeProperty("--dusk-bg");
    };
  }, []);

  return (
    <section ref={root} className="ns" aria-labelledby="ns-title">
      <div className="ns-inner">
        <h2 id="ns-title" className="ns-title">
          Mellox works all day. <span>And all night.</span>
        </h2>

        <div className="ns-clock" aria-hidden="true">
          <span ref={time} className="ns-time">
            9:41
          </span>
          <span ref={ampm} className="ns-ampm">
            AM
          </span>
        </div>

        <div className="ns-track" aria-hidden="true">
          <div className="ns-rail" />
          <div className="ns-fill" />
          {/* the playhead is the sun by day and the moon by night: morning, noon, evening, sunset, crescent, half, full */}
          <i className="ns-head">
            {SKY.map((s) => (
              <svg key={s.key} className={`ns-sky ns-${s.key}`} viewBox="0 0 40 40">
                <SkyShape kind={s.key} />
              </svg>
            ))}
          </i>
          {[
            [7, 6],
            [34, 0],
            [57, 10],
            [78, 2],
            [96, 12],
          ].map(([x, y]) => (
            <i key={x} className="ns-star" style={{ left: `${x}%`, top: y }} />
          ))}
          {TICKS.map((t) => (
            <span key={t.label} className="ns-tick" style={{ left: `${t.at * 100}%` }}>
              {t.label}
            </span>
          ))}
          {STOPS.map((s) => (
            <span key={s.name} className="ns-chip" style={{ left: `${s.at * 100}%` }}>
              <s.Icon size={15} strokeWidth={2.4} />
              <b>{s.name}</b>
              <em>{s.done}</em>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
