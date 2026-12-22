// growth.ts — the names, and the small sums, behind Growth and a customer's
// activity. Pure. The ids come from the database functions admin_growth and
// admin_user_activity (migration 20261222130000); a new id needs a name here.

import type { AdminGrowth } from "./types";

export const AREA_LABELS: Record<string, string> = {
  posts: "Posts and pictures",
  video: "Video",
  chat: "Chat and Coach",
  brand: "Brand DNA",
  strategy: "Strategy",
  campaigns: "Campaigns",
  autopilot: "Autopilot",
  visibility: "AI Visibility",
  audience: "Audience",
  competitors: "Competitors",
  market: "Market",
  articles: "Articles",
  inbox: "Inbox and communities",
  other: "Other",
};
export const areaLabel = (id: string) => AREA_LABELS[id] ?? id;

export const FUNNEL_STEPS = [
  { id: "signed_up", label: "Signed up" },
  { id: "workspace", label: "Has a workspace" },
  { id: "brand", label: "Brand DNA is in" },
  { id: "piece", label: "Made a first piece" },
  { id: "social", label: "Connected social" },
  { id: "published", label: "Published something" },
  { id: "paying", label: "Paid" },
] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number]["id"];

export const SETUP_STEPS = [
  { id: "onboarded", label: "Finished onboarding" },
  { id: "brand", label: "Brand DNA" },
  { id: "goal", label: "A goal" },
  { id: "products", label: "Products" },
  { id: "strategy", label: "Confirmed strategy" },
  { id: "social", label: "A social account" },
  { id: "piece", label: "A finished piece" },
  { id: "published", label: "Something published" },
  { id: "autopilot", label: "Autopilot turned on" },
  { id: "campaign", label: "A campaign started" },
] as const;
export type SetupStep = (typeof SETUP_STEPS)[number]["id"];

/** The steps shown on one customer's workspace (extras like Autopilot aren't setup). */
export const WORKSPACE_STEPS = SETUP_STEPS.filter(
  (step) => step.id !== "autopilot" && step.id !== "campaign",
);

export const SOURCE_LABELS: Record<string, string> = {
  google: "Google search",
  social: "Social media",
  friend: "A friend",
  ai: "An AI assistant",
  other: "Somewhere else",
  unknown: "Didn't say",
};
export const sourceLabel = (id: string) => SOURCE_LABELS[id] ?? id;

export const TIMELINE_LABELS: Record<string, string> = {
  signed_up: "Signed up",
  workspace_created: "Created a workspace",
  setup_finished: "Finished onboarding",
  strategy_confirmed: "Confirmed the strategy",
  social_connected: "Connected an account",
  campaign_started: "Started a campaign",
  autopilot_started: "Turned Autopilot on",
  payment: "Paid",
  piece_made: "Made a piece",
  piece_failed: "A piece failed",
  published: "Published a post",
};

/** "50%", or a dash when there is nothing to take a share of. */
export function share(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

/** "12 more than the 30 days before", in words so it needs no colour. */
export function changeText(now: number, before: number, days: number): string {
  const span = `the ${days} days before`;
  if (now === before) return `Same as ${span}`;
  const gap = Math.abs(now - before).toLocaleString("en-US");
  return `${gap} ${now > before ? "more" : "fewer"} than ${span}`;
}

/** Below this many people a drop says nothing. */
export const MIN_PEOPLE_FOR_A_DROP = 10;

/**
 * Where most people stop: the step that loses the largest share of those who
 * signed up, compared with the step before it. Null when too few signed up.
 */
export function biggestDrop(
  funnel: AdminGrowth["funnel"],
): { from: string; to: string; lost: number } | null {
  if (funnel.signed_up < MIN_PEOPLE_FOR_A_DROP) return null;
  let worst: { from: string; to: string; lost: number } | null = null;
  for (let i = 1; i < FUNNEL_STEPS.length; i += 1) {
    const from = FUNNEL_STEPS[i - 1];
    const to = FUNNEL_STEPS[i];
    const lost = funnel[from.id] - funnel[to.id];
    if (lost > 0 && (!worst || lost > worst.lost)) worst = { from: from.label, to: to.label, lost };
  }
  return worst;
}
