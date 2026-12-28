// Home as a command center (2026-12-29): what to do next, what changed, and
// what the Swipe ideas card shows. Pure and browser-safe: it only reads facts
// the app already has for free (Brain overview, pulse, stored analytics).
// A number that isn't there is left out, never shown as 0 and never estimated.

import { formatMetric, METRICS, type MetricKey } from "@/lib/analytics/metrics";
import type { Kpi, OverviewReport, SeriesPoint } from "@/lib/analytics/types";
import type { BrainNeed, BrainOverview } from "@/lib/brain/brain";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { comingUpLabel, momentBrief, type ComingUp } from "@/lib/studio/moments";

/* ── Next up ─────────────────────────────────────────────────────────── */

export type SuggestionGo =
  | { to: "brain"; section: BrainNeed["brain"]; tab?: string }
  | { to: "look" }
  | { to: "social" }
  | { to: "google" }
  | { to: "campaigns" }
  | { to: "post"; brief: string };

export type Suggestion = {
  id: string;
  label: string;
  /** Why, in a few words. */
  line: string;
  go: SuggestionGo;
};

export const MAX_SUGGESTIONS = 4;
/** From here on Brand DNA is full enough not to be mentioned. */
const DNA_FULL = 90;
const DAY = 86_400_000;

const NEED_LINE: Record<string, string> = {
  brand: "So posts sound like you",
  look: "So posts look like you",
  audience: "Know who you talk to",
  competitors: "See what they post",
  market: "What is new in your field",
  strategy: "One plan for every post",
};

const inDays = (n: number) => (n <= 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`);

/**
 * What this brand should do next, once Start here is finished: what is missing
 * first, then one piece worth making. Waiting posts, messages and Autopilot
 * have their own places on Home and are not repeated here.
 */
export function homeSuggestions(input: {
  brain?: BrainOverview | null;
  pulse?: WorkspacePulse | null;
  report?: OverviewReport | null;
  comingUp?: readonly ComingUp[] | null;
}): Suggestion[] {
  const { brain, pulse, report } = input;
  const fix: Suggestion[] = (brain?.needs ?? []).map((n) => ({
    id: n.id,
    label: n.label,
    line: NEED_LINE[n.id] ?? "",
    go: n.id === "look" ? { to: "look" } : { to: "brain", section: n.brain },
  }));
  const health = brain?.brains.brand.health ?? null;
  if (health !== null && health < DNA_FULL && !fix.some((s) => s.id === "brand"))
    fix.push({
      id: "brand",
      label: "Complete your Brand DNA",
      line: `${Math.round(health)}% done`,
      go: { to: "brain", section: "brand" },
    });
  if (report?.social.status.state === "no_accounts")
    fix.unshift({
      id: "social",
      label: "Connect your social accounts",
      line: "Post and see your views",
      go: { to: "social" },
    });
  if (report?.website.status.state === "not_connected")
    fix.push({
      id: "google",
      label: "Connect Google",
      line: "See your website visits",
      go: { to: "google" },
    });

  const make: Suggestion[] = [];
  const moment = input.comingUp?.[0];
  if (moment)
    make.push({
      id: `moment:${moment.id}`,
      label: moment.name,
      line: `${inDays(moment.days)}. Make a post`,
      go: { to: "post", brief: momentBrief(moment) },
    });
  const product = pulse?.products[0]?.trim();
  if (product)
    make.push({
      id: "product",
      label: `Post about ${product}`,
      line: "From your products",
      go: { to: "post", brief: `A post about ${product}.` },
    });
  if (pulse && !pulse.campaigns.length)
    make.push({
      id: "campaign",
      label: "Plan a campaign",
      line: "A set of posts for one goal",
      go: { to: "campaigns" },
    });

  // At least one piece to make always stays on the list.
  const first = fix.slice(0, MAX_SUGGESTIONS - (make.length ? 1 : 0));
  return [...first, ...make].slice(0, MAX_SUGGESTIONS);
}

/* ── Results ─────────────────────────────────────────────────────────── */

export type ResultTile = {
  id: string;
  label: string;
  value: string;
  /** Against the 28 days before; null when they can't be compared. */
  change: { text: string; direction: "up" | "down" | "flat"; good: boolean } | null;
  /** The days as a small line; empty when there is nothing to draw. */
  line: number[];
};

export type HomeResults = {
  tiles: ResultTile[];
  /** "Views are up 24%": the best real, meaningful rise, else null. */
  headline: string | null;
  /** What could be connected to show more. */
  connect: ("social" | "google")[];
};

export const MAX_RESULTS = 4;
export const RESULT_DAYS = 28;

const TILE_LABEL: Partial<Record<MetricKey, string>> = {
  "social.views": "Views",
  "ga4.sessions": "Website visits",
  "gsc.clicks": "Google clicks",
  "mellox.published": "Posts published",
  "social.engagement": "Likes and comments",
};

const pctText = (pct: number) => `${pct > 0 ? "+" : ""}${Math.round(pct)}%`;

function tileOf(kpi: Kpi | undefined, series?: SeriesPoint[]): ResultTile | null {
  if (!kpi || kpi.value === null) return null;
  const c = kpi.comparison;
  const compared = c.status === "ok";
  // A quiet brand never sees a row of zeros; a real fall to zero is shown.
  if (kpi.value === 0 && !(compared && (c.previous ?? 0) > 0)) return null;
  const line = (series ?? []).map((p) => p.value ?? 0);
  return {
    id: kpi.key,
    label: TILE_LABEL[kpi.key] ?? METRICS[kpi.key].label,
    value: formatMetric(kpi.key, kpi.value),
    change:
      compared && c.pct !== null
        ? { text: pctText(c.pct), direction: c.direction, good: c.favorable === true }
        : null,
    line: line.some((v) => v > 0) ? line : [],
  };
}

/** Pieces made in Mellox in the last 28 days, from the pulse's own dates. */
function madeTile(pulse: WorkspacePulse | null | undefined, now: Date): ResultTile | null {
  if (!pulse?.made) return null;
  const from = now.getTime() - RESULT_DAYS * DAY;
  const count = pulse.made.recent.filter((at) => Date.parse(at) >= from).length;
  return count
    ? { id: "made", label: "Pieces made", value: String(count), change: null, line: [] }
    : null;
}

export function homeResults(
  report: OverviewReport,
  pulse?: WorkspacePulse | null,
  now: Date = new Date(),
): HomeResults {
  const { social, website, search, mellox } = report;
  const kpi = (list: Kpi[], key: MetricKey) => list.find((k) => k.key === key);
  const views = kpi(social.kpis, "social.views");
  const visits = kpi(website.kpis, "ga4.sessions");
  const clicks = kpi(search.kpis, "gsc.clicks");
  const engagement = kpi(social.kpis, "social.engagement");
  const tiles = [
    tileOf(views, social.series),
    tileOf(visits, website.series),
    tileOf(clicks, search.series),
    tileOf(kpi(mellox.kpis, "mellox.published")),
    madeTile(pulse, now),
    tileOf(engagement),
  ]
    .filter((t): t is ResultTile => t !== null)
    .slice(0, MAX_RESULTS);

  const rise = [views, visits, clicks, engagement]
    .filter(
      (k): k is Kpi =>
        !!k &&
        k.comparison.status === "ok" &&
        k.comparison.significant &&
        k.comparison.direction === "up" &&
        k.comparison.favorable === true &&
        k.comparison.pct !== null,
    )
    .sort((a, b) => (b.comparison.pct ?? 0) - (a.comparison.pct ?? 0))[0];
  const connect: HomeResults["connect"] = [];
  if (social.status.state === "no_accounts") connect.push("social");
  if (website.status.state === "not_connected") connect.push("google");
  return {
    tiles,
    headline: rise
      ? `${TILE_LABEL[rise.key] ?? METRICS[rise.key].label} are up ${Math.round(rise.comparison.pct ?? 0)}%`
      : null,
    connect,
  };
}

/* ── Swipe ideas ─────────────────────────────────────────────────────── */

export const MAX_IDEA_CARDS = 4;

/**
 * What the Swipe ideas card says when the brand has no pictures of its own:
 * ideas already made for it, then its next dates and products. Never a sample
 * picture from another business.
 */
export function ideaCards(input: {
  ideas?: readonly { title: string }[] | null;
  comingUp?: readonly ComingUp[] | null;
  products?: readonly string[] | null;
  brandName?: string | null;
}): string[] {
  const lines = [
    ...(input.ideas ?? []).map((i) => i.title),
    ...(input.comingUp ?? []).map(comingUpLabel),
    ...(input.products ?? []).map((p) => `A closer look at ${p.trim()}`),
  ]
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const cards = [...new Set(lines)].slice(0, MAX_IDEA_CARDS);
  const name = input.brandName?.trim();
  return cards.length ? cards : [name ? `Fresh ideas for ${name}` : "Fresh ideas for your brand"];
}

/** The brand's own strong colour: the first that isn't close to white, grey or black. */
export function brandInk(colors: readonly { hex: string }[] | null | undefined): string | null {
  for (const { hex } of colors ?? []) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex?.trim() ?? "");
    if (!m) continue;
    const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    if (Math.max(...rgb) - Math.min(...rgb) >= 40 && Math.max(...rgb) >= 50) return `#${m[1]}`;
  }
  return null;
}
