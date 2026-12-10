import { NETWORKS } from "@/marketing/lib/platform";

// Shared by the static finale (Finale.tsx) and the scroll-driven one (PlatformFlow.tsx).
// Everything here is illustration data with made-up numbers.

export const LLMS = [
  { name: "ChatGPT", logo: "openai" },
  { name: "Gemini", logo: "gemini" },
  { name: "Claude", logo: "claude" },
  { name: "Perplexity", logo: "perplexity" },
  { name: "Copilot", logo: "copilot" },
  { name: "Grok", logo: "grok" },
];

export const BOOST = [
  { name: "Instagram", logo: "instagram", gain: "+128%", bars: [22, 30, 28, 44, 58, 76, 100] },
  { name: "TikTok", logo: "tiktok", gain: "+94%", bars: [30, 26, 38, 40, 55, 70, 88] },
  { name: "LinkedIn", logo: "linkedin", gain: "+71%", bars: [34, 36, 40, 46, 52, 64, 78] },
  { name: "YouTube", logo: "youtube", gain: "+63%", bars: [28, 33, 35, 42, 50, 58, 72] },
];
export const MORE = NETWORKS.filter((n) => !BOOST.some((b) => b.logo === n.logo));

/* A growing weekly series: quiet at first, then it takes off once Mellox is running (week 5). */
export const SERIES = [14, 15, 14, 16, 17, 22, 27, 34, 41, 52, 61, 74, 88, 104, 118, 136];
export const CW = 600;
export const CH = 250;
export const PAD = { l: 8, r: 14, t: 16, b: 22 };

export function chart() {
  const max = 150;
  const xs = SERIES.map((_, i) => PAD.l + (i / (SERIES.length - 1)) * (CW - PAD.l - PAD.r));
  const ys = SERIES.map((v) => PAD.t + (1 - v / max) * (CH - PAD.t - PAD.b));
  // smooth cubic through the points (Catmull-Rom to Bezier)
  let d = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i - 1] ?? xs[i];
    const y0 = ys[i - 1] ?? ys[i];
    const x1 = xs[i];
    const y1 = ys[i];
    const x2 = xs[i + 1];
    const y2 = ys[i + 1];
    const x3 = xs[i + 2] ?? x2;
    const y3 = ys[i + 2] ?? y2;
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  const area = `${d}L${xs[xs.length - 1].toFixed(1)} ${CH - PAD.b}L${xs[0].toFixed(1)} ${CH - PAD.b}Z`;
  return { d, area, xs, ys };
}

export const C = chart();
export const START = 4; // index where Mellox begins
export const LAST = SERIES.length - 1;

