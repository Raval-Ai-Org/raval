"use client";

import { useEffect, useRef, useState } from "react";
import { STATIC_MOTION_QUERY } from "@/marketing/lib/motion";
import { scrollToY } from "@/marketing/lib/smooth-scroll";
import "./before-after.css";
import "./night.css";

type Side = "before" | "after";

type Icon = { name: string; src: string };
type Point = { text: string; icons?: Icon[] };
type Panel = {
  title: string;
  points: Point[];
  stats: { big: string; small: string; icons?: Icon[] }[];
  note?: string;
};

const ic = (name: string, file: string): Icon => ({ name, src: `/llms/${file}.svg` });
const SOCIAL = [
  ic("Instagram", "instagram"),
  ic("TikTok", "tiktok"),
  ic("YouTube", "youtube"),
  ic("LinkedIn", "linkedin"),
];
const PUBLISH = [
  ic("Facebook", "facebook"),
  ic("X", "x"),
  ic("Threads", "threads"),
  ic("Pinterest", "pinterest"),
];
const AI = [ic("ChatGPT", "openai"), ic("Gemini", "gemini"), ic("Perplexity", "perplexity")];

const PANELS: Record<Side, Panel> = {
  before: {
    title: "Showing up every day is a full-time job",
    points: [
      { text: "Ideas, captions, designs, videos, schedules. It never stops" },
      { text: "The world scrolls fast, and one quiet week costs you reach" },
      { text: "Every post starts from a blank page, rarely on-brand" },
      { text: "You’re building the business and running the feed. You’re tired" },
    ],
    stats: [
      { big: "7 days", small: "a week your feed needs you" },
      { big: "10+ hrs", small: "a week on posts and replies" },
    ],
    note: "And every day you skip, someone else shows up.",
  },
  after: {
    title: "Meet Mellox, your social media on Autopilot",
    points: [
      { text: "Drop in your website. Mellox learns your look, voice and customers" },
      { text: "Posts, carousels, stories, videos, campaigns", icons: SOCIAL },
      { text: "Published on Autopilot, all day, all night", icons: PUBLISH },
      { text: "Found in AI answers, not just feeds", icons: AI },
    ],
    stats: [
      { big: "24/7", small: "learning what your audience loves, making more of it" },
      {
        big: "1 Mellox",
        small: "your whole social team",
        icons: [...SOCIAL.slice(0, 3), PUBLISH[0]],
      },
    ],
    note: "While you build the business, Mellox grows it.",
  },
};

function Icons({ list }: { list: Icon[] }) {
  return (
    <span className="ba-icons">
      {list.map((i) => (
        <span key={i.name} className="ba-ico" title={i.name}>
          <img loading="lazy" decoding="async" src={i.src} alt={i.name} width={16} height={16} />
        </span>
      ))}
    </span>
  );
}

/** The dial's pointer rests at -TURN (before) and +TURN (after) degrees from straight up. */
const TURN = 56;
/** Gauge ticks: every 6° across the top half, a longer one every 30°. Centre (70, 70) in the svg. */
const TICKS = Array.from({ length: 31 }, (_, i) => {
  const deg = -90 + i * 6;
  const long = i % 5 === 0;
  const rad = (deg * Math.PI) / 180;
  const r1 = long ? 56 : 59.5;
  const r2 = 66;
  const sx = Math.sin(rad),
    cy = -Math.cos(rad);
  // rounded, so the server and the browser print the same numbers
  const n = (v: number) => Math.round(v * 100) / 100;
  return {
    deg,
    x1: n(70 + sx * r1),
    y1: n(70 + cy * r1),
    x2: n(70 + sx * r2),
    y2: n(70 + cy * r2),
    long,
  };
});

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Before / after Mellox: two folder tabs either side of a dial, over one card that swaps between a pale "before" and a
 * dark meadow "after". On desktop the section pins while you scroll through it: the dial turns with the scroll and the
 * card flips to "after" halfway. Tabs and the dial scroll to the matching point. Touch and reduced-motion visitors get a
 * plain section where the tabs and the dial just switch.
 */
export default function BeforeAfter() {
  const [side, setSide] = useState<Side>("before");
  const [pinned, setPinned] = useState(false);
  const root = useRef<HTMLElement>(null);
  const gauge = useRef<SVGSVGElement>(null);

  /** turn the pointer to `deg` and light the ticks it has swept past (red to the left, green to the right) */
  const turnTo = (deg: number) => {
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--ba-turn", `${deg}deg`);
    const lines = gauge.current?.children;
    if (!lines) return;
    TICKS.forEach((t, i) => {
      const lit = t.deg < 0 ? t.deg >= deg - 0.5 : t.deg > 0 ? t.deg <= deg + 0.5 : false;
      lines[i].setAttribute("class", lit ? (t.deg < 0 ? "is-red" : "is-green") : "");
    });
  };

  // "After Mellox" turns the whole page dark (night.css); scrolling back to "before" turns the light on again
  useEffect(() => {
    document
      .querySelector<HTMLElement>(".marketing-v2")
      ?.toggleAttribute("data-night", side === "after");
  }, [side]);
  useEffect(
    () => () => document.querySelector<HTMLElement>(".marketing-v2")?.removeAttribute("data-night"),
    [],
  );

  // scroll-driven on desktop, plain toggle elsewhere
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mq = window.matchMedia(STATIC_MOTION_QUERY);
    let raf = 0;
    let current: Side | null = null;

    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? clamp01(-r.top / total) : 0;
      // hold each side for a stretch at either end, turn in the middle
      const t = clamp01((p - 0.28) / 0.44);
      const eased = t * t * (3 - 2 * t);
      turnTo(-TURN + 2 * TURN * eased);
      const next: Side = eased >= 0.5 ? "after" : "before";
      if (next !== current) {
        current = next;
        setSide(next);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    const sync = () => {
      const on = !mq.matches;
      setPinned(on);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (on) {
        el.classList.add("is-pinned"); // apply the height now, so the first read measures the pinned layout
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        read();
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // static mode: the dial follows the chosen side
  useEffect(() => {
    if (!pinned) turnTo(side === "before" ? -TURN : TURN);
  }, [side, pinned]);

  const pick = (s: Side) => {
    const el = root.current;
    if (pinned && el) {
      // scroll to the resting point of that side; the scroll handler does the rest
      const top = el.getBoundingClientRect().top + window.scrollY;
      const total = el.offsetHeight - window.innerHeight;
      scrollToY(top + total * (s === "before" ? 0.14 : 0.86), 1.1);
    } else {
      setSide(s);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") pick("before");
    else if (e.key === "ArrowRight") pick("after");
    else return;
    e.preventDefault();
  };

  return (
    <section
      ref={root}
      aria-labelledby="ba-title"
      className={`ba is-${side}${pinned ? " is-pinned" : ""}`}
    >
      <div className="ba-stick">
        <h2 id="ba-title" className="ba-title">
          Show up every day,
          <span> without the full-time job</span>
        </h2>

        <div className="ba-frame">
          <div
            className="ba-head"
            role="tablist"
            aria-label="Before and after Mellox"
            onKeyDown={onKey}
          >
            <button
              type="button"
              role="tab"
              id="ba-tab-before"
              aria-controls="ba-panel"
              aria-selected={side === "before"}
              tabIndex={side === "before" ? 0 : -1}
              className="ba-tab ba-tab-before"
              onClick={() => pick("before")}
            >
              Before Mellox
            </button>

            <button
              type="button"
              className="ba-dial"
              aria-label={side === "before" ? "Switch to after Mellox" : "Switch to before Mellox"}
              onClick={() => pick(side === "before" ? "after" : "before")}
            >
              <svg ref={gauge} className="ba-gauge" viewBox="0 0 140 72" aria-hidden="true">
                {TICKS.map((t) => (
                  <line
                    key={t.deg}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    strokeWidth={t.long ? 2.2 : 1.4}
                  />
                ))}
              </svg>
              <span className="ba-knob" aria-hidden="true">
                <span className="ba-core ba-core-before" />
                <span className="ba-core ba-core-after">
                  <img loading="lazy" decoding="async" src="/brand/mark-white.svg" alt="" width={44} height={23} />
                </span>
              </span>
              <span className="ba-pointer" aria-hidden="true" />
            </button>

            <button
              type="button"
              role="tab"
              id="ba-tab-after"
              aria-controls="ba-panel"
              aria-selected={side === "after"}
              tabIndex={side === "after" ? 0 : -1}
              className="ba-tab ba-tab-after"
              onClick={() => pick("after")}
            >
              After Mellox
            </button>
          </div>

          <div id="ba-panel" role="tabpanel" aria-labelledby={`ba-tab-${side}`} className="ba-card">
            <div className="ba-night" aria-hidden="true" />
            {(Object.keys(PANELS) as Side[]).map((s) => {
              const p = PANELS[s];
              return (
                <div
                  key={s}
                  className={`ba-pane ba-pane-${s}`}
                  aria-hidden={s !== side}
                  inert={s !== side}
                >
                  <div className="ba-copy">
                    <h3>{p.title}</h3>
                    <ul>
                      {p.points.map((pt) => (
                        <li key={pt.text}>
                          <span className="ba-mark" aria-hidden="true">
                            {s === "before" ? "✕" : "✓"}
                          </span>
                          <span className="ba-pt">
                            {pt.text}
                            {pt.icons && <Icons list={pt.icons} />}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="ba-stats">
                    {p.stats.map((st) => (
                      <div key={st.big} className="ba-stat">
                        <b>{st.big}</b>
                        <span>
                          {st.icons && <Icons list={st.icons} />}
                          {st.small}
                        </span>
                      </div>
                    ))}
                  </div>
                  {p.note && <p className="ba-note">{p.note}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
