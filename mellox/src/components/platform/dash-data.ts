// Illustration data for the full-screen analytics scenes. Every number is made up and deterministic
// (no randomness), so server and client always draw the same thing.

export const WEEKS = 16;
export const MELLOX_START = 3; // week index where Mellox joins

/** plot area inside a 0..100 chart box */
export const PLOT = { x0: 4, x1: 98, y0: 6, y1: 90 };

/** the chart svg is KX times wider than tall, so lines keep an even weight; HTML overlays use xAt (percent) */
export const KX = 3.4;
export const xAt = (i: number) => PLOT.x0 + (i / (WEEKS - 1)) * (PLOT.x1 - PLOT.x0);
export const yAt = (v: number, max: number) => PLOT.y1 - (v / max) * (PLOT.y1 - PLOT.y0);

/** smooth cubic path through points (Catmull-Rom to Bezier) */
export function smooth(xs: number[], ys: number[]) {
  let d = `M${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i - 1] ?? xs[i];
    const y0 = ys[i - 1] ?? ys[i];
    const x1 = xs[i];
    const y1 = ys[i];
    const x2 = xs[i + 1];
    const y2 = ys[i + 1];
    const x3 = xs[i + 2] ?? x2;
    const y3 = ys[i + 2] ?? y2;
    d += `C${(x1 + (x2 - x0) / 6).toFixed(2)} ${(y1 + (y2 - y0) / 6).toFixed(2)} ${(x2 - (x3 - x1) / 6).toFixed(2)} ${(y2 - (y3 - y1) / 6).toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  return d;
}

export type Series = { name: string; logo: string; color: string; v: number[] };

const grow = (base: number, k: number, ph: number) =>
  Array.from({ length: WEEKS }, (_, i) => {
    const lift = i < MELLOX_START ? 0 : Math.pow(i - MELLOX_START + 1, 1.32);
    return +(base * (1 + k * lift) * (1 + 0.07 * Math.sin(i * 1.3 + ph))).toFixed(2);
  });

/** reach per platform, in thousands */
export const PLATFORMS: Series[] = [
  { name: "Instagram", logo: "instagram", color: "#e1306c", v: grow(9, 0.075, 0.4) },
  { name: "TikTok", logo: "tiktok", color: "#14b8a6", v: grow(7, 0.065, 1.7) },
  { name: "LinkedIn", logo: "linkedin", color: "#2f7de1", v: grow(5, 0.045, 2.6) },
  { name: "YouTube", logo: "youtube", color: "#ef4444", v: grow(4, 0.04, 0.9) },
];
export const PLAT_MAX = Math.ceil(Math.max(...PLATFORMS.flatMap((s) => s.v)) * 1.1);

/** total reach (k) and AI citations per week */
export const REACH: number[] = Array.from({ length: WEEKS }, (_, i) => +PLATFORMS.reduce((a, s) => a + s.v[i], 0).toFixed(1));
export const CITES: number[] = Array.from({ length: WEEKS }, (_, i) =>
  i < MELLOX_START ? 1 + (i % 2) : Math.round(2 + 36 * Math.pow((i - MELLOX_START) / (WEEKS - 1 - MELLOX_START), 1.7)),
);
export const REACH_MAX = Math.ceil(Math.max(...REACH) * 1.08);
export const CITES_MAX = 44;

export const platPath = (s: Series) => smooth(s.v.map((_, i) => xAt(i) * KX), s.v.map((v) => yAt(v, PLAT_MAX)));
export const reachPath = () => smooth(REACH.map((_, i) => xAt(i) * KX), REACH.map((v) => yAt(v, REACH_MAX)));
export const citesPath = () => smooth(CITES.map((_, i) => xAt(i) * KX), CITES.map((v) => yAt(v, CITES_MAX)));
export const reachArea = () => `${reachPath()}L${PLOT.x1 * KX} ${PLOT.y1}L${PLOT.x0 * KX} ${PLOT.y1}Z`;

/** linear interpolation of a series at a fractional week */
export function at(v: number[], f: number) {
  const i = Math.min(WEEKS - 1, Math.max(0, f));
  const a = Math.floor(i);
  const b = Math.min(WEEKS - 1, a + 1);
  return v[a] + (v[b] - v[a]) * (i - a);
}

export const fmtK = (v: number) => (v >= 100 ? `${Math.round(v)}k` : `${v.toFixed(1)}k`);

/** donut: share of reach by platform at the last week */
export const SHARES = (() => {
  const last = PLATFORMS.map((s) => s.v[WEEKS - 1]);
  const sum = last.reduce((a, b) => a + b, 0);
  let acc = 0;
  return PLATFORMS.map((s, i) => {
    const pct = (last[i] / sum) * 100;
    const out = { name: s.name, color: s.color, pct, start: acc };
    acc += pct;
    return out;
  });
})();

/** best time to post: 7 days x 12 two-hour slots, 0..1 */
export const HEAT: number[][] = Array.from({ length: 7 }, (_, d) =>
  Array.from({ length: 12 }, (_, h) => {
    const peak1 = Math.exp(-Math.pow((h - 4) / 1.6, 2)) * (d > 4 ? 0.7 : 1);
    const peak2 = Math.exp(-Math.pow((h - 9) / 1.4, 2)) * (0.6 + 0.4 * Math.sin(d));
    return Math.min(1, 0.08 + 0.75 * peak1 + 0.7 * peak2);
  }),
);

export const TOP_POSTS = [
  { title: "Spring launch reel", net: "instagram", er: 9.4 },
  { title: "Founder story carousel", net: "linkedin", er: 7.8 },
  { title: "Behind the scenes", net: "tiktok", er: 7.1 },
  { title: "How-to: set up in 5 min", net: "youtube", er: 5.6 },
];

export const ASSISTANTS = [
  { name: "ChatGPT", logo: "openai", v: 14 },
  { name: "Gemini", logo: "gemini", v: 9 },
  { name: "Perplexity", logo: "perplexity", v: 7 },
  { name: "Claude", logo: "claude", v: 5 },
  { name: "Copilot", logo: "copilot", v: 3 },
];

export const FUNNEL = [
  { label: "Impressions", v: 100, n: "1.8M" },
  { label: "Clicks", v: 62, n: "112k" },
  { label: "Leads", v: 31, n: "9.4k" },
  { label: "Customers", v: 14, n: "1.6k" },
];

/** traffic sources per week (stacked), percentages that sum to 100 */
export const SOURCES = [
  { name: "Social", color: "#e1306c" },
  { name: "AI assistants", color: "#23c552" },
  { name: "Search", color: "#2f7de1" },
  { name: "Direct", color: "#a78bfa" },
];
export const SOURCE_ROWS: number[][] = Array.from({ length: 12 }, (_, i) => {
  const ai = 4 + i * 2.6;
  const social = 30 + i * 0.6;
  const search = 38 - i * 1.1;
  const direct = 100 - ai - social - search;
  return [social, ai, search, direct];
});

/** headline numbers derived from the same series, so the KPIs match the chart */
export const TOTAL_REACH_M = +(REACH.reduce((a, b) => a + b, 0) / 1000).toFixed(1); // weekly k -> total M
export const GROWTH_PCT = Math.round((REACH[WEEKS - 1] / REACH[MELLOX_START - 1] - 1) * 100);
export const axisLabels = (max: number, unit = "k") => [0.2, 0.4, 0.6, 0.8].map((g) => `${Math.round((1 - g) * max)}${unit}`);
