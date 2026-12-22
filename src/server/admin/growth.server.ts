// Growth, and one person's activity: two read-only database functions over rows
// that already exist (migration 20261222130000_admin_growth.sql). Names and sums
// live in src/lib/admin/growth.ts.
import "server-only";
import type { AdminGrowth, AdminUserActivity } from "@/lib/admin/types";
import { adminRpc } from "./db.server";

const n = (value: unknown) => Number(value ?? 0);

type RawGrowth = {
  generated_at: string;
  days: number;
  totals: Record<string, { now: number; before: number }>;
  by_day: AdminGrowth["byDay"];
  funnel: AdminGrowth["funnel"];
  first_piece_hours: number | string | null;
  setup: AdminGrowth["setup"];
  after_setup: {
    ready: number;
    did_something: number;
    week_old: number;
    came_back: number;
    areas: AdminGrowth["afterSetup"]["areas"];
  };
  retention: AdminGrowth["retention"];
  sources: AdminGrowth["sources"];
};

export async function getGrowth(days: number): Promise<AdminGrowth> {
  const raw = await adminRpc<RawGrowth>("admin_growth", { p_days: days }, "Growth is unavailable.");
  const total = (key: string) => ({
    now: n(raw.totals[key]?.now),
    before: n(raw.totals[key]?.before),
  });
  return {
    generatedAt: raw.generated_at,
    days: n(raw.days),
    totals: {
      signups: total("signups"),
      active: total("active"),
      pieces: total("pieces"),
      published: total("published"),
      newPaying: total("new_paying"),
    },
    byDay: raw.by_day,
    funnel: raw.funnel,
    firstPieceHours: raw.first_piece_hours === null ? null : n(raw.first_piece_hours),
    setup: raw.setup,
    afterSetup: {
      ready: n(raw.after_setup.ready),
      didSomething: n(raw.after_setup.did_something),
      weekOld: n(raw.after_setup.week_old),
      cameBack: n(raw.after_setup.came_back),
      areas: raw.after_setup.areas,
    },
    retention: raw.retention,
    sources: raw.sources,
  };
}

type RawActivity = {
  generated_at: string;
  days: number;
  by_day: AdminUserActivity["byDay"];
  areas: AdminUserActivity["areas"];
  timeline: Array<{
    kind: string;
    at: string;
    detail: string | null;
    workspace_id: string | null;
    workspace: string | null;
  }>;
  workspaces: AdminUserActivity["workspaces"];
};

/** Details that hold a person's own words; the others are a network or a pack. */
const OWN_WORDS = new Set(["piece_made", "piece_failed", "published", "campaign_started"]);

export async function getUserActivity(
  userId: string,
  days: number,
  pii: boolean,
): Promise<AdminUserActivity> {
  const raw = await adminRpc<RawActivity>(
    "admin_user_activity",
    { p_user: userId, p_days: days },
    "This person's activity is unavailable.",
  );
  return {
    generatedAt: raw.generated_at,
    days: n(raw.days),
    byDay: raw.by_day,
    areas: raw.areas,
    timeline: raw.timeline.map((event) => ({
      kind: event.kind,
      at: event.at,
      detail: pii || !OWN_WORDS.has(event.kind) ? event.detail : null,
      workspaceId: event.workspace_id,
      workspace: event.workspace,
    })),
    workspaces: raw.workspaces,
  };
}
