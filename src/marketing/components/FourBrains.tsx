"use client";

import { useEffect, useRef, useState } from "react";
import "./four-brains.css";
import BrainFilm, { type BrainName } from "./BrainFilm";
import FloatCursors, { DULL, type FloatCursor } from "./FloatCursors";
import {
  BrandScreen,
  CompetitorScreen,
  CustomerScreen,
  MarketScreen,
  StrategyScreen,
} from "./BrainScreens";

// the coded screen for each brain, in the same order as BRAINS below
const SCREENS = [BrandScreen, CustomerScreen, MarketScreen, CompetitorScreen, StrategyScreen];

// two muted teammate cursors per brain
const CURS: FloatCursor[][] = [
  [
    { name: "Maya", color: DULL.violet, path: 1 },
    { name: "Sam", color: DULL.clay, path: 2 },
  ],
  [
    { name: "Ava", color: DULL.sage, path: 2 },
    { name: "Leo", color: DULL.blue, path: 3 },
  ],
  [
    { name: "Sam", color: DULL.clay, path: 3 },
    { name: "Maya", color: DULL.violet, path: 1 },
  ],
  [
    { name: "Leo", color: DULL.blue, path: 1 },
    { name: "Ava", color: DULL.sage, path: 3 },
  ],
  [
    { name: "Maya", color: DULL.violet, path: 2 },
    { name: "Sam", color: DULL.slate, path: 1 },
  ],
];

type Brain = {
  key: string;
  title: string;
  text: string;
  film?: BrainName;
  color: string;
  tags: string[];
  points: string[];
  ms?: number;
};

// The same order as the Brains navigation in the app: each brain has its own colour and its own screen.
const BRAINS: Brain[] = [
  {
    key: "brand",
    title: "Brand Brain",
    text: "Learns your voice, colours and rules from your website, so every post sounds like you.",
    film: "brand",
    color: "#ff5c38",
    tags: ["Voice", "Colours", "Rules"],
    points: [
      "Reads your site and pulls out your colours and fonts",
      "Learns your tone: bold, warm, precise",
      "Keeps every post on brand, automatically",
    ],
  },
  {
    key: "customer",
    title: "Customer Brain",
    text: "Knows who you write for: what they want, what they struggle with and what makes them act.",
    film: "audience",
    color: "#f5349a",
    tags: ["Audience", "Pain points", "Triggers"],
    points: [
      "Maps what your audience wants and struggles with",
      "Finds what makes them act",
      "Checks every post against these people",
    ],
  },
  {
    key: "market",
    title: "Market Brain",
    text: "Reads recent coverage of your market and turns it into your next marketing move.",
    film: "market",
    color: "#5cb013",
    tags: ["Coverage", "Trends", "Next move"],
    points: [
      "Scans recent coverage across your market",
      "Spots rising topics with a trend score",
      "Suggests the post to make next",
    ],
  },
  {
    key: "competitor",
    title: "Competitor Brain",
    text: "Tracks the brands you compete with and flags what changed, so nothing catches you off guard.",
    film: "competitors",
    color: "#b53bea",
    tags: ["Rivals", "Changes", "Alerts"],
    points: [
      "Finds and profiles the brands you compete with",
      "Flags pricing and page changes as they happen",
      "Tells you before it catches you off guard",
    ],
  },
  {
    key: "strategy",
    title: "Your strategy",
    text: "All four brains combined into one plan: what to say, to whom, where and how often.",
    color: "#22c55e",
    tags: ["What to say", "To whom", "Where", "How often"],
    points: [
      "Combines all four brains into one plan",
      "Sets the goal and what to post about",
      "Picks the channels and how often to post",
    ],
    ms: 12500,
  },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const CAST: BrainName[] = ["brand", "audience", "competitors", "market"];
/** The brain's character; the strategy shows all four together. */
const cast = (b: Brain, on: boolean) =>
  b.film ? <BrainFilm name={b.film} on={on} /> : <Together on={on} />;

/** Side by side, they take turns: one dances, the other three stand and wait. */
function Together({ on }: { on: boolean }) {
  const [turn, setTurn] = useState(0);
  return CAST.map((n, i) => (
    <BrainFilm
      key={n}
      name={n}
      on={on && turn === i}
      onDone={() => setTurn((t) => (t + 1) % CAST.length)}
    />
  ));
}

/**
 * The four brains as a split story, pinned for the length of the section. Left: a hillside with the brain’s screen. Right:
 * what that brain does. Scrolling moves both as one: they rise in together, rest for a moment, then leave through the top
 * together as the next pair arrives. On narrow screens the picture sits above the text.
 */
export default function FourBrains() {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const blocks = useRef<(HTMLElement | null)[]>([]);

  // the 720 px screens, scaled so the tallest one fits the picture whole; each card is as tall as its own screen
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const screens = Array.from(el.querySelectorAll<HTMLElement>(".fb-scale"));
    const fit = () => {
      const heights = screens.map((sc) => sc.offsetHeight || 600);
      const k = Math.min(
        (el.clientWidth * 0.86) / 720,
        (el.clientHeight * 0.84) / Math.max(...heights),
      );
      el.style.setProperty("--s", String(k));
      el.style.setProperty("--sw", `${720 * k}px`);
      heights.forEach((h, i) => cards.current[i]?.style.setProperty("--sh", `${h * k}px`));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    screens.forEach((sc) => ro.observe(sc));
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const last = BRAINS.length - 1;
    let raf = 0;
    let shown = -1; // what is on screen, as a fractional brain number; it glides after the scroll

    // where the scroll says we should be: each brain rests for a stretch, then hands over
    const target = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? clamp01(-r.top / total) : 0;
      const at = Math.max(0, Math.min(last, p * BRAINS.length - 0.5));
      const i = Math.floor(at);
      const f = clamp01((at - i - 0.2) / 0.6);
      const q = i + f * f * (3 - 2 * f);
      return calm.matches ? Math.round(q) : q;
    };

    const draw = () => {
      cards.current.forEach((card, i) => {
        const block = blocks.current[i];
        if (!card || !block) return;
        const d = Math.max(-1, Math.min(1, i - shown));
        const move = `translate3d(0, ${(d * 100).toFixed(3)}%, 0)`;
        // the card’s holder and the text block are both exactly one window tall, so they travel in step
        card.parentElement!.style.transform = move;
        card.parentElement!.style.visibility = Math.abs(d) >= 0.999 ? "hidden" : "visible";
        block.style.transform = move;
        block.style.opacity = String(clamp01(1 - Math.abs(d) * 1.25));
      });
      setActive(Math.round(shown));
    };

    let before = 0;
    const tick = (now: number) => {
      const to = target();
      // eased by the time that has passed, so a slow computer lands on the next brain as soon as a fast one
      const dt = Math.min(100, before ? Math.max(0, now - before) : 16);
      before = now;
      shown =
        shown < 0 || calm.matches || Math.abs(to - shown) < 0.002
          ? to
          : shown + (to - shown) * (1 - Math.exp(-dt / 110));
      draw();
      raf = shown === to ? 0 : requestAnimationFrame(tick);
      if (!raf) before = 0;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick(performance.now());
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="brains" aria-labelledby="fb-title" className="fb relative z-[1]">
      <div className="fb-head">
        <h2 id="fb-title">Four brains. One strategy.</h2>
        <p>Brand, Customer, Market and Competitor intelligence, combined into a plan.</p>
      </div>

      <div className="fb-track" ref={track} style={{ "--n": BRAINS.length } as React.CSSProperties}>
        <div className="fb-split">
          <div className="fb-media" aria-hidden="true">
            <div className="fb-stage" ref={stage}>
              {BRAINS.map((b, i) => {
                const Screen = SCREENS[i];
                return (
                  <div
                    key={b.key}
                    className="fb-slide"
                    style={{ visibility: i ? "hidden" : "visible" }}
                  >
                    <div
                      ref={(el) => {
                        cards.current[i] = el;
                      }}
                      className="fb-card"
                    >
                      {/* a screen plays when it arrives, and keeps its finished state once it has left */}
                      <div className={`fb-win${i <= active ? " is-on" : ""}`}>
                        <div className="fb-scale">
                          <Screen />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <FloatCursors items={CURS[active]} />
            </div>
          </div>

          <div className="fb-story">
            {BRAINS.map((b, i) => (
              <article
                key={b.key}
                ref={(el) => {
                  blocks.current[i] = el;
                }}
                className="fb-block"
                style={{ "--c": b.color, opacity: i ? 0 : 1 } as React.CSSProperties}
              >
                <div className="fb-copy">
                  <div className="fb-top">
                    <div className={`fb-cast${b.film ? "" : " is-all"}`} aria-hidden="true">
                      {cast(b, i === active)}
                    </div>
                    <span className="fb-num" aria-hidden="true">
                      0{i + 1} / 0{BRAINS.length}
                    </span>
                  </div>
                  <h3>{b.title}</h3>
                  <p>{b.text}</p>
                  <ul className="fb-points">
                    {b.points.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
