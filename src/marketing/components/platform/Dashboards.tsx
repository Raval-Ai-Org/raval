import type { ReactNode } from "react";
import {
  ASSISTANTS,
  CITES,
  CITES_MAX,
  KX,
  PLOT,
  GROWTH_PCT,
  PLAT_MAX,
  REACH_MAX,
  TOTAL_REACH_M,
  axisLabels,
  FUNNEL,
  HEAT,
  MELLOX_START,
  PLATFORMS,
  REACH,
  SHARES,
  SOURCES,
  SOURCE_ROWS,
  TOP_POSTS,
  WEEKS,
  citesPath,
  platPath,
  reachArea,
  reachPath,
  smooth,
  xAt,
} from "./dash-data";

/* The two full-screen analytics scenes. Pure markup: PlatformFlow's scroll handler animates anything carrying
   data-t (kind) / data-a / data-b (the part of the scene's own 0..1 progress in which it plays). */

type Extra = Record<string, string | number>;
export const A = (t: string, a: number, b: number, extra: Extra = {}) => {
  const o: Record<string, string | number> = { "data-t": t, "data-a": a, "data-b": b };
  for (const k of Object.keys(extra)) o[`data-${k}`] = extra[k];
  return o;
};

const spark = (seed: number) => {
  const n = 14;
  const ys = Array.from(
    { length: n },
    (_, i) => 26 - (i / (n - 1)) * 17 + Math.sin(i * 1.7 + seed) * 2.2,
  );
  return smooth(
    ys.map((_, i) => (i / (n - 1)) * 100),
    ys,
  );
};

function Head({ tab }: { tab: string }) {
  const tabs = ["Overview", "Social", "AI Visibility", "Website", "Experiments"];
  return (
    <header className="dh" {...A("fade", 0, 0.08)}>
      <span className="dh-brand">
        <img
          loading="lazy"
          decoding="async"
          className="dh-logo-d"
          src="/brand/mark-lime.svg"
          alt=""
          width={30}
          height={16}
        />
        <img
          loading="lazy"
          decoding="async"
          className="dh-logo-l"
          src="/brand/mark-black.svg"
          alt=""
          width={30}
          height={16}
        />
        <b>Mellox</b>
        <i>Analytics</i>
      </span>
      <nav>
        {tabs.map((t) => (
          <span key={t} className={t === tab ? "is-on" : undefined}>
            {t}
          </span>
        ))}
      </nav>
      <span className="dh-right">
        <span className="dh-range">Last 16 weeks</span>
        <span className="dh-live">
          <i /> Live
        </span>
      </span>
    </header>
  );
}

function Kpi({
  label,
  to,
  pre = "",
  suf = "",
  dec = 0,
  delta,
  a,
  seed,
}: {
  label: string;
  to: number;
  pre?: string;
  suf?: string;
  dec?: number;
  delta: string;
  a: number;
  seed: number;
}) {
  return (
    <div className="dk" {...A("fade", a, a + 0.1)}>
      <span className="dk-l">{label}</span>
      <strong {...A("count", a, a + 0.32, { to, pre, suf, dec })}>
        {pre}0{suf}
      </strong>
      <em className="dk-d">▲ {delta}</em>
      <svg className="dk-s" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
        <path d={spark(seed)} {...A("reveal", a + 0.05, a + 0.4)} />
      </svg>
    </div>
  );
}

function Card({
  title,
  aside,
  className = "",
  a,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  a: number;
  children: ReactNode;
}) {
  return (
    <section className={`dcard ${className}`} {...A("fade", a, a + 0.14)}>
      <header>
        <h5>{title}</h5>
        {aside}
      </header>
      {children}
    </section>
  );
}

const GRID = [0.2, 0.4, 0.6, 0.8];

/** a chart box: 0..100 viewBox stretched to the card; cursor, dots and tooltip are HTML on top */
function Chart({
  id,
  children,
  rows,
  labels,
  mark,
}: {
  id: string;
  children: ReactNode;
  rows: { name: string; color: string }[];
  labels: string[];
  mark?: ReactNode;
}) {
  return (
    <div className="dc" data-chart={id}>
      <svg viewBox={`0 0 ${100 * KX} 100`} preserveAspectRatio="none" aria-hidden="true">
        {GRID.map((g) => (
          <line
            key={g}
            className="dc-grid"
            x1={PLOT.x0 * KX}
            x2={PLOT.x1 * KX}
            y1={6 + g * 84}
            y2={6 + g * 84}
          />
        ))}
        {children}
      </svg>
      <div className="dc-ylab" aria-hidden="true">
        {labels.map((l, i) => (
          <span key={l} style={{ top: `${6 + GRID[i] * 84}%` }}>
            {l}
          </span>
        ))}
      </div>
      {mark}
      <div className="dc-x" />
      {rows.map((r, i) => (
        <i key={r.name} className="dc-dot" data-dot={i} style={{ background: r.color }} />
      ))}
      <svg className="dc-cur" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M5 3l14 7.5-6.2 1.9L9.6 19 5 3z" />
      </svg>
      <div className="dc-tip">
        <b data-tip="title">Week 1</b>
        {rows.map((r, i) => (
          <div key={r.name}>
            <i style={{ background: r.color }} />
            <span>{r.name}</span>
            <strong data-tip={i}>0</strong>
          </div>
        ))}
      </div>
      <div className="dc-weeks" aria-hidden="true">
        <span>Week 1</span>
        <span>Week 8</span>
        <span>Week {WEEKS}</span>
      </div>
    </div>
  );
}

/** the Mellox logo, pinned to the week it joined, instead of a text label */
function MelloxMark({ a }: { a: number }) {
  return (
    <div className="dc-mark" style={{ left: `${xAt(MELLOX_START)}%` }} {...A("fade", a, a + 0.1)}>
      <span>
        <img loading="lazy" decoding="async" src="/brand/mark-lime.svg" alt="Mellox" width={26} height={14} />
      </span>
      <em>Mellox joins</em>
    </div>
  );
}

/* ---------------- scene 2: social performance ---------------- */
export function SocialDash() {
  return (
    <div
      className="pfx-dash pfx-d1"
      style={{ opacity: 0, visibility: "hidden" }}
      aria-label="Social analytics"
    >
      <Head tab="Social" />
      <div className="dk-row">
        <Kpi
          label="Total reach"
          to={TOTAL_REACH_M}
          suf="M"
          dec={1}
          delta={`${GROWTH_PCT}%`}
          a={0.03}
          seed={1}
        />
        <Kpi label="Impressions" to={2.6} suf="M" dec={1} delta="184%" a={0.07} seed={2} />
        <Kpi label="Engagement rate" to={6.2} suf="%" dec={1} delta="2.4 pts" a={0.11} seed={3} />
        <Kpi label="New followers" to={18.4} suf="k" dec={1} delta="96%" a={0.15} seed={4} />
        <Kpi label="Link clicks" to={112} suf="k" delta="141%" a={0.19} seed={5} />
      </div>
      <div className="dg-main">
        <Card
          className="dg-8"
          title="Reach by platform"
          a={0.08}
          aside={
            <ul className="dleg">
              {PLATFORMS.map((s) => (
                <li key={s.name}>
                  <img loading="lazy" decoding="async" src={`/llms/${s.logo}.svg`} alt="" width={14} height={14} />
                  {s.name}
                </li>
              ))}
            </ul>
          }
        >
          <Chart
            id="social"
            rows={PLATFORMS.map((s) => ({ name: s.name, color: s.color }))}
            labels={axisLabels(PLAT_MAX)}
            mark={<MelloxMark a={0.2} />}
          >
            {PLATFORMS.map((s, i) => (
              <path
                key={s.name}
                className="dc-line"
                d={platPath(s)}
                stroke={s.color}
                {...A("reveal", 0.1 + i * 0.03, 0.55 + i * 0.03)}
              />
            ))}
          </Chart>
        </Card>
        <Card className="dg-4" title="Share of reach" a={0.14}>
          <div className="dd">
            <svg viewBox="0 0 42 42" aria-hidden="true">
              <circle className="dd-base" cx="21" cy="21" r="15.9155" />
              {SHARES.map((s, i) => (
                <circle
                  key={s.name}
                  className="dd-seg"
                  cx="21"
                  cy="21"
                  r="15.9155"
                  stroke={s.color}
                  pathLength={100}
                  style={{ strokeDashoffset: -s.start, strokeDasharray: "0 100" }}
                  {...A("arc", 0.25 + i * 0.07, 0.5 + i * 0.07, { len: (s.pct - 1.2).toFixed(2) })}
                />
              ))}
            </svg>
            <div className="dd-mid">
              <strong {...A("count", 0.25, 0.6, { to: TOTAL_REACH_M, suf: "M", dec: 1 })}>
                0M
              </strong>
              <span>total reach</span>
            </div>
          </div>
          <ul className="dd-leg">
            {SHARES.map((s, i) => (
              <li key={s.name} {...A("fade", 0.3 + i * 0.06, 0.45 + i * 0.06)}>
                <i style={{ background: s.color }} />
                {s.name}
                <strong
                  {...A("count", 0.3 + i * 0.06, 0.6 + i * 0.06, { to: s.pct, suf: "%", dec: 0 })}
                >
                  0%
                </strong>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="dg-low">
        <Card
          className="dg-5"
          title="Best time to post"
          aside={<span className="dnote">Engagement by day and hour</span>}
          a={0.3}
        >
          <div className="dheat">
            {HEAT.map((row, r) =>
              row.map((v, c) => (
                <i
                  key={`${r}-${c}`}
                  {...A("op", 0.36 + c * 0.012 + r * 0.01, 0.5 + c * 0.012 + r * 0.01, {
                    max: v.toFixed(2),
                  })}
                />
              )),
            )}
          </div>
          <div className="dheat-x" aria-hidden="true">
            <span>6am</span>
            <span>12pm</span>
            <span>6pm</span>
            <span>11pm</span>
          </div>
        </Card>
        <Card
          className="dg-4"
          title="Top posts"
          aside={<span className="dnote">Engagement rate</span>}
          a={0.34}
        >
          <ul className="dposts">
            {TOP_POSTS.map((p, i) => (
              <li key={p.title} {...A("fade", 0.42 + i * 0.07, 0.55 + i * 0.07)}>
                <img loading="lazy" decoding="async" src={`/llms/${p.net}.svg`} alt="" width={16} height={16} />
                <span>{p.title}</span>
                <span className="dbar">
                  <i
                    style={{ width: `${(p.er / 10) * 100}%` }}
                    {...A("sx", 0.45 + i * 0.07, 0.75 + i * 0.07)}
                  />
                </span>
                <strong
                  {...A("count", 0.45 + i * 0.07, 0.75 + i * 0.07, { to: p.er, suf: "%", dec: 1 })}
                >
                  0%
                </strong>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="dg-3" title="Audience age" a={0.38}>
          <ul className="dages">
            {[
              ["18–24", 22],
              ["25–34", 38],
              ["35–44", 24],
              ["45+", 16],
            ].map(([k, v], i) => (
              <li key={k as string} {...A("fade", 0.46 + i * 0.06, 0.58 + i * 0.06)}>
                <span>{k}</span>
                <span className="dbar">
                  <i
                    style={{ width: `${(v as number) * 2.4}%` }}
                    {...A("sx", 0.5 + i * 0.06, 0.8 + i * 0.06)}
                  />
                </span>
                <strong
                  {...A("count", 0.5 + i * 0.06, 0.8 + i * 0.06, { to: v as number, suf: "%" })}
                >
                  0%
                </strong>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- scene 3: growth overview ---------------- */
const stackCols = SOURCE_ROWS.map((row) => {
  let acc = 0;
  return row.map((v) => {
    const o = { h: v, y: acc };
    acc += v;
    return o;
  });
});

export function GrowthDash() {
  return (
    <div
      className="pfx-dash pfx-d2"
      style={{ opacity: 0, visibility: "hidden" }}
      aria-label="Growth overview"
    >
      <Head tab="Overview" />
      <div className="dk-row">
        <Kpi
          label="Total reach"
          to={TOTAL_REACH_M}
          suf="M"
          dec={1}
          delta={`${GROWTH_PCT}%`}
          a={0.03}
          seed={6}
        />
        <Kpi label="AI citations" to={38} delta="19×" a={0.07} seed={7} />
        <Kpi label="Site visitors" to={124} suf="k" delta="167%" a={0.11} seed={8} />
        <Kpi label="Leads" to={9.4} suf="k" dec={1} delta="203%" a={0.15} seed={9} />
        <Kpi label="Engagement rate" to={4.8} suf="%" dec={1} delta="1.9 pts" a={0.19} seed={10} />
      </div>
      <div className="dg-main">
        <Card
          className="dg-8"
          title="Growth with Mellox"
          a={0.08}
          aside={
            <ul className="dleg">
              <li>
                <i style={{ background: "#23c552" }} />
                Reach
              </li>
              <li>
                <i style={{ background: "#a78bfa" }} />
                AI citations
              </li>
            </ul>
          }
        >
          <Chart
            id="growth"
            rows={[
              { name: "Reach", color: "#23c552" },
              { name: "AI citations", color: "#a78bfa" },
            ]}
            labels={axisLabels(REACH_MAX)}
            mark={<MelloxMark a={0.2} />}
          >
            <defs>
              <linearGradient id="dg-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#23c552" stopOpacity="0.32" />
                <stop offset="1" stopColor="#23c552" stopOpacity="0" />
              </linearGradient>
              <clipPath id="dg-clip">
                <rect className="dg-clip" x="0" y="0" width="0" height="100" />
              </clipPath>
            </defs>
            <path d={reachArea()} fill="url(#dg-area)" clipPath="url(#dg-clip)" />
            <path
              className="dc-line"
              d={reachPath()}
              stroke="#23c552"
              {...A("reveal", 0.1, 0.55)}
            />
            <path
              className="dc-line dc-thin"
              d={citesPath()}
              stroke="#a78bfa"
              {...A("reveal", 0.13, 0.58)}
            />
          </Chart>
        </Card>
        <Card
          className="dg-4"
          title="Cited by AI assistants"
          aside={<span className="dnote">Citations this month</span>}
          a={0.14}
        >
          <ul className="dasst">
            {ASSISTANTS.map((s, i) => (
              <li key={s.name} {...A("fade", 0.22 + i * 0.07, 0.34 + i * 0.07)}>
                <img loading="lazy" decoding="async" src={`/llms/${s.logo}.svg`} alt="" width={20} height={20} />
                <span>{s.name}</span>
                <span className="dbar">
                  <i
                    style={{ width: `${(s.v / 14) * 100}%` }}
                    {...A("sx", 0.25 + i * 0.07, 0.6 + i * 0.07)}
                  />
                </span>
                <strong {...A("count", 0.25 + i * 0.07, 0.6 + i * 0.07, { to: s.v })}>0</strong>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="dg-low">
        <Card
          className="dg-5"
          title="Where visitors come from"
          aside={
            <ul className="dleg">
              {SOURCES.map((s) => (
                <li key={s.name}>
                  <i style={{ background: s.color }} />
                  {s.name}
                </li>
              ))}
            </ul>
          }
          a={0.3}
        >
          <div className="dstack">
            {stackCols.map((col, c) => (
              <div key={c} className="dstack-col" {...A("sy", 0.36 + c * 0.03, 0.6 + c * 0.03)}>
                {col.map((seg, k) => (
                  <i key={k} style={{ height: `${seg.h}%`, background: SOURCES[k].color }} />
                ))}
              </div>
            ))}
          </div>
        </Card>
        <Card
          className="dg-4"
          title="From view to customer"
          aside={<span className="dnote">All channels</span>}
          a={0.34}
        >
          <ul className="dfun">
            {FUNNEL.map((f, i) => (
              <li key={f.label} {...A("fade", 0.42 + i * 0.07, 0.55 + i * 0.07)}>
                <span>{f.label}</span>
                <span className="dbar dbar-fun">
                  <i style={{ width: `${f.v}%` }} {...A("sx", 0.45 + i * 0.07, 0.78 + i * 0.07)} />
                </span>
                <strong>{f.n}</strong>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="dg-3" title="AI visibility score" a={0.38}>
          <div className="dgauge">
            <svg viewBox="0 0 100 60" aria-hidden="true">
              <path className="dgauge-base" d="M10 54A40 40 0 0 1 90 54" pathLength={1} />
              <path
                className="dgauge-fill"
                d="M10 54A40 40 0 0 1 90 54"
                pathLength={1}
                {...A("draw", 0.45, 0.85)}
                style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
              />
            </svg>
            <div>
              <strong {...A("count", 0.45, 0.85, { to: 87 })}>0</strong>
              <span>
                up from <b>31</b>
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/** what the cursor reads from each chart: one entry per line, with the scale it was drawn at */
export const CHARTS = {
  social: {
    series: PLATFORMS.map((s) => ({ v: s.v, max: PLAT_MAX, unit: "k" })),
    drawA: 0.1,
    drawB: 0.55,
    step: 0.03,
  },
  growth: {
    series: [
      { v: REACH, max: REACH_MAX, unit: "k" },
      { v: CITES, max: CITES_MAX, unit: "" },
    ],
    drawA: 0.1,
    drawB: 0.55,
    step: 0.03,
  },
};
