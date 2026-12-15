"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Mail, MousePointerClick, Search, Users } from "lucide-react";
import brandIcon from "@/assets/Favicon-updated.png";
import { ADS, EMAIL, SEARCH, SOCIAL, WIN_RATE } from "@/marketing/data/results";
import "./results-showcase.css";

/**
 * "What it looks like when marketing compounds": four report panels side by side. The open one is wide, the others
 * are slim tabs; a click (or the arrows) opens the next, its line draws itself and its figure counts up. Everything is
 * drawn here in code, with example figures (marketing/data/results.ts).
 */

const PANELS = [
  { id: "ads", title: "Ads that pay back", Icon: MousePointerClick },
  { id: "search", title: "Search that compounds", Icon: Search },
  { id: "email", title: "Email revenue on autopilot", Icon: Mail },
  { id: "social", title: "Socials that grow", Icon: Users },
] as const;

// function declarations below are hoisted, so the map can name them here
const REPORTS: Record<(typeof PANELS)[number]["id"], (props: Report) => React.JSX.Element> = {
  ads: AdsPanel,
  search: SearchPanel,
  email: EmailPanel,
  social: SocialPanel,
};

export default function ResultsShowcase() {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (i: number) => setActive((i + PANELS.length) % PANELS.length);

  return (
    <section ref={root} className={`rs${seen ? " is-seen" : ""}`} aria-labelledby="rs-title">
      <div className="rs-inner">
        <header className="rs-head">
          <h2 id="rs-title">
            Marketing that compounds. <span>More content, more winners, every single week.</span>
          </h2>
          <div className="rs-win">
            <b>
              <Count to={WIN_RATE} run={seen} />%
            </b>
            <div>
              <span className="rs-meter" aria-hidden="true">
                <i style={{ width: seen ? `${WIN_RATE}%` : 0 }} />
              </span>
              <small>Win rate (example)</small>
            </div>
          </div>
        </header>

        <div className="rs-stage">
          {PANELS.map(({ id, title, Icon }, i) => {
            const open = i === active;
            const Report = REPORTS[id];
            return (
              <article key={id} className={`rs-panel${open ? " is-open" : ""}`}>
                <button type="button" className={`rs-tab is-${id}`} onClick={() => go(i)} aria-label={`Show ${title}`} inert={open}>
                  {/* a slice of meadow that fades up into the capsule, with a cloud drifting over it */}
                  <span className="rs-scene" aria-hidden="true">
                    <i />
                    <u />
                  </span>
                  <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>{title}</span>
                </button>
                <div className="rs-body" inert={!open}>
                  <Report run={seen && open} />
                  <h3>
                    <Icon size={17} strokeWidth={2.4} aria-hidden="true" />
                    {title}
                    <small>Example data</small>
                  </h3>
                </div>
              </article>
            );
          })}
        </div>

        <div className="rs-foot">
          <div className="rs-nav">
            <button type="button" onClick={() => go(active - 1)} aria-label="Previous report">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => go(active + 1)} aria-label="Next report">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A number that counts up once `run` turns true. */
function Count({ to, run, decimals = 0, prefix = "" }: { to: number; run: boolean; decimals?: number; prefix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let raf = 0;
    const from = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - from) / 1100);
      setV(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return (
    <>
      {prefix}
      {v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </>
  );
}

/* ---------- chart pieces ---------- */

// a repeatable jagged series (same numbers on the server and in the browser)
function series(n: number, from: number, to: number, bend: number, noise: number, start = 0.3, seed = 1) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const rise = t <= start ? 0 : Math.pow((t - start) / (1 - start), bend);
    const wobble = Math.sin(i * 2.7 + seed) * 0.6 + Math.sin(i * 1.3 + seed * 3) * 0.4;
    return Math.round((from + (to - from) * rise + wobble * noise * (0.35 + rise)) * 100) / 100;
  });
}
const path = (pts: number[]) =>
  pts.map((y, i) => `${i ? "L" : "M"}${Math.round((i / (pts.length - 1)) * 10000) / 10} ${Math.round((100 - y) * 100) / 100}`).join(" ");

function Lines({ lines, at }: { lines: { pts: number[]; tone: "a" | "b"; fill?: boolean }[]; at: number }) {
  const first = lines[0].pts;
  const y = first[Math.round(at * (first.length - 1))];
  return (
    <div className="rs-plot">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        {[0, 33.3, 66.6, 100].map((g) => (
          <line key={g} className="rs-grid" x1="0" x2="1000" y1={g} y2={g} />
        ))}
        <g className="rs-draw">
          {lines.map((l) => (
            <g key={l.tone}>
              {l.fill && <path className="rs-area" d={`${path(l.pts)} L1000 100 L0 100 Z`} />}
              <path className={`rs-line is-${l.tone}`} d={path(l.pts)} />
            </g>
          ))}
        </g>
      </svg>
      <Marker x={at} y={y} />
    </div>
  );
}

/** "Started using Mellox", pinned to the point where the line turns up. */
function Marker({ x, y }: { x: number; y: number }) {
  return (
    <span className="rs-mark" style={{ left: `${x * 100}%`, bottom: `${y}%` }}>
      <em>Started using Mellox</em>
      <img loading="lazy" decoding="async" src={brandIcon.src} alt="" width={26} height={26} />
      <i />
    </span>
  );
}

const Axis = ({ labels, className = "rs-y" }: { labels: readonly string[]; className?: string }) => (
  <div className={className} aria-hidden="true">
    {labels.map((l) => (
      <span key={l}>{l}</span>
    ))}
  </div>
);

/* ---------- the four reports ---------- */

type Report = { run: boolean };

function AdsPanel({ run }: Report) {
  return (
    <div className="rs-report">
      <div className="rs-top">
        <strong>Performance overview</strong>
        <span className="rs-filters" aria-hidden="true">
          <span>
            Day <ChevronDown size={12} />
          </span>
          <span>
            Activity history: All <ChevronDown size={12} />
          </span>
        </span>
      </div>
      <div className="rs-stats is-3">
        <div className="is-boxed">
          <small>Website purchases</small>
          <b>
            <Count to={ADS.purchases} run={run} />
          </b>
        </div>
        <div>
          <small>Per purchase</small>
          <b>{ADS.perPurchase}</b>
        </div>
        <div>
          <small>Amount spent</small>
          <b>{ADS.spent}</b>
        </div>
      </div>
      <div className="rs-chart">
        <Axis labels={["100", "75", "50", "25", "0"]} />
        <Lines lines={[{ pts: series(74, 6, 94, 1.25, 5), tone: "a", fill: true }]} at={0.36} />
      </div>
      <Axis labels={ADS.dates} className="rs-x" />
    </div>
  );
}

function SearchPanel() {
  return (
    <div className="rs-report">
      <div className="rs-stats is-4">
        {SEARCH.stats.map((s) => (
          <div key={s.label} className={s.tone ? `is-fill-${s.tone}` : "is-boxed"}>
            <small>{s.label}</small>
            <b>{s.value}</b>
          </div>
        ))}
      </div>
      <div className="rs-legend">
        <span>Clicks</span>
        <span>Impressions</span>
      </div>
      <div className="rs-chart">
        <Axis labels={SEARCH.left} />
        <Lines
          lines={[
            { pts: series(70, 4, 92, 2.4, 4, 0.28, 2), tone: "a" },
            { pts: series(70, 6, 88, 2.2, 5, 0.28, 5), tone: "b" },
          ]}
          at={0.32}
        />
        <Axis labels={SEARCH.right} />
      </div>
      <Axis labels={SEARCH.dates} className="rs-x" />
    </div>
  );
}

function EmailPanel({ run }: Report) {
  const bars = Array.from({ length: 24 }, (_, i) => {
    const t = i < 9 ? 0 : (i - 8) / 15;
    return { flow: i < 9 ? 2 : Math.round((4 + Math.pow(t, 1.7) * 82) * 100) / 100, camp: i < 9 ? 3 : Math.round((3 + t * 8) * 100) / 100 };
  });
  return (
    <div className="rs-report">
      <div className="rs-top">
        <strong>Conversion summary</strong>
      </div>
      <div className="rs-email">
        <div>
          <b className="rs-big">
            <Count to={EMAIL.revenue} run={run} decimals={2} prefix="$" />
          </b>
          <small>Email attributed revenue</small>
          <p>
            <span className="rs-up">↑ {EMAIL.change}</span> vs previous period
          </p>
          <ul>
            {EMAIL.rows.map((r) => (
              <li key={r.name} className={`is-${r.tone}`}>
                <span>{r.name}</span>
                <b>{r.value}</b>
                <em>{r.share}</em>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="rs-chart">
            <div className="rs-plot rs-bars">
              {bars.map((b, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties}>
                  <i style={{ height: `${b.flow}%` }} />
                  <u style={{ height: `${b.camp}%` }} />
                </span>
              ))}
              <Marker x={0.38} y={8} />
            </div>
            <Axis labels={EMAIL.axis} />
          </div>
          <Axis labels={EMAIL.dates} className="rs-x" />
        </div>
      </div>
    </div>
  );
}

function SocialPanel({ run }: Report) {
  return (
    <div className="rs-report">
      <div className="rs-top">
        <strong>Follower growth</strong>
        <span className="rs-legend is-inline">
          <span>Follows</span>
          <span>Profile visits</span>
        </span>
      </div>
      <div className="rs-follow">
        <b className="rs-big">
          <Count to={SOCIAL.followers} run={run} />
        </b>
        <span>
          <small>Total followers</small>
          <span className="rs-up">↑ {SOCIAL.change}</span> vs previous period
        </span>
      </div>
      <div className="rs-chart">
        <Axis labels={SOCIAL.axis} />
        <Lines
          lines={[
            { pts: series(40, 8, 58, 1.1, 3, 0.22, 4), tone: "b" },
            { pts: series(40, 46, 98, 1.6, 2.4, 0.2, 7), tone: "a" },
          ]}
          at={0.26}
        />
      </div>
      <Axis labels={SOCIAL.dates} className="rs-x" />
    </div>
  );
}
