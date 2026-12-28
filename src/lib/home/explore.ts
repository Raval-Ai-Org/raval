// Home's small lists: what is happening right now and what the brains found
// lately. Pure and browser-safe: read from rows that already exist (the free
// Brain overview and workspace pulse), never estimated.

import type { BrainId, BrainOverview } from "@/lib/brain/brain";
import type { WorkspacePulse } from "@/lib/pulse/pulse";

export type BrainTileId = BrainId | "strategy";

export type RightNowItem =
  | { id: "waiting"; label: string; count: number }
  | { id: `campaign:${string}`; label: string; detail: string | null; campaignId: string }
  | { id: "goal"; label: string };

/** What is happening now, only from the pulse's own rows. Empty when unknown. */
export function rightNow(pulse: WorkspacePulse | null | undefined): RightNowItem[] {
  if (!pulse) return [];
  const items: RightNowItem[] = [];
  if (pulse.waiting > 0) {
    items.push({
      id: "waiting",
      count: pulse.waiting,
      label: `${pulse.waiting} ${pulse.waiting === 1 ? "post waits" : "posts wait"} for you`,
    });
  }
  for (const c of pulse.campaigns.slice(0, 2)) {
    items.push({ id: `campaign:${c.id}`, campaignId: c.id, label: c.name, detail: c.phase });
  }
  if (pulse.goal) items.push({ id: "goal", label: `Goal: ${pulse.goal.label}` });
  return items;
}

export type HomeUpdate = { id: string; brain: BrainTileId; title: string; when: string };

/** "now", "5m", "3h", "2d", or a short date past a week. Unknown → "". */
export function timeAgo(at: string, now: Date = new Date()): string {
  const t = Date.parse(at);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now.getTime() - t) / 1000));
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86_400) return `${Math.floor(s / 86_400)}d ago`;
  return new Date(t).toLocaleDateString("en", { month: "short", day: "numeric" });
}

/** The newest things the brains found, newest first. */
export function latestUpdates(
  overview: BrainOverview | null | undefined,
  max = 3,
  now: Date = new Date(),
): HomeUpdate[] {
  if (!overview) return [];
  return [...overview.updates]
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
    .slice(0, max)
    .map((u) => ({ id: u.id, brain: u.brain, title: u.title, when: timeAgo(u.at, now) }));
}
