// account.server.ts — the account facts the background gate needs
// (src/lib/background/gate.ts), read once per workspace per few minutes.
//
// "Activity" is a person's, in this workspace: a metered call made outside the
// routes cron jobs run under, a Studio piece they started, content they added,
// or an Autopilot decision they made. Autopilot and scheduled jobs carry a user
// id, so counting every row with a user (the old rule) kept workspaces "active"
// with nobody there. The owner's sign-in counts only for an account's one
// workspace: it used to keep every brand of an agency active (gate.ts).
import "server-only";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { lastActivity, type BackgroundAccount } from "@/lib/background/gate";

/** Routes background work runs under; their calls never count as a person's activity. */
const BACKGROUND_ROUTE_PREFIXES = [
  "autopilot",
  "schedule",
  "market-brain",
  "market-intelligence",
  "competitors",
  "competitor",
  "community",
  "agent",
  "cron",
  "audience.run",
  "studio/jobs:advance",
];

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; value: BackgroundAccount | null }>();

async function lastPersonCall(workspaceId: string): Promise<string | null> {
  let query = supabaseAdmin
    .from("ai_usage_events")
    .select("created_at")
    .eq("workspace_id", workspaceId)
    .not("user_id", "is", null);
  for (const prefix of BACKGROUND_ROUTE_PREFIXES) query = query.not("route", "like", `${prefix}%`);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(1);
  if (error) return null;
  return (data?.[0]?.created_at as string | undefined) ?? null;
}

type NewestRow = PromiseLike<{ data: { created_at: string }[] | null; error: unknown }>;

/** The newest row's time; a failed read is no sign of a person. */
async function newestOf(query: NewestRow): Promise<string | null> {
  const { data, error } = await query;
  return error ? null : (data?.[0]?.created_at ?? null);
}

/** Free signals already stored: what a person did here that called no model. */
function personSignals(workspaceId: string): Promise<(string | null)[]> {
  return Promise.all([
    lastPersonCall(workspaceId),
    // Autopilot and campaign pieces carry the acting member, never a click.
    newestOf(
      supabaseAdmin
        .from("studio_jobs")
        .select("created_at")
        .eq("workspace_id", workspaceId)
        .not("created_by", "is", null)
        .not("idempotency_key", "like", "autopilot:%")
        .order("created_at", { ascending: false })
        .limit(1),
    ),
    // Studio's own drafts carry no author, so these are rows a person added.
    newestOf(
      supabaseAdmin
        .from("content_items")
        .select("created_at")
        .eq("workspace_id", workspaceId)
        .not("created_by", "is", null)
        .order("created_at", { ascending: false })
        .limit(1),
    ),
    // Someone who only approves or skips Autopilot's posts is using the brand.
    newestOf(
      supabaseAdmin
        .from("autopilot_events")
        .select("created_at")
        .eq("workspace_id", workspaceId)
        .eq("actor", "user")
        .order("created_at", { ascending: false })
        .limit(1),
    ),
  ]);
}

/**
 * True when billing would refuse Autopilot here: the plan ended, is paused or
 * no longer includes it. The same answer `requireBillingFeature` gives a
 * person who presses Resume, so a program is never paused for something they
 * can't see. Read fresh, not from the cache above: a stale answer would pause
 * a program again right after a renewal. Throws when it can't be read.
 */
export async function autopilotPlanEnded(workspaceId: string): Promise<boolean> {
  const { accountForWorkspace } = await import("@/server/billing/accounts.server");
  const { getEntitlements } = await import("@/server/billing/entitlements.server");
  const { account } = await accountForWorkspace(workspaceId);
  const entitlements = await getEntitlements({
    workspaceId,
    userId: account.owner_user_id,
    role: "owner",
    skipCapacityReconcile: true,
  });
  return entitlements.enforcement === "on" && !entitlements.features.autopilot.allowed;
}

/**
 * The account behind a workspace, or null when it can't be read (the gate
 * then waits: a failed read is never a reason to spend).
 */
export async function loadBackgroundAccount(
  workspaceId: string,
): Promise<BackgroundAccount | null> {
  const hit = cache.get(workspaceId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  let value: BackgroundAccount | null = null;
  try {
    const { accountForWorkspace } = await import("@/server/billing/accounts.server");
    const { getEntitlements } = await import("@/server/billing/entitlements.server");
    const { account } = await accountForWorkspace(workspaceId);
    const entitlements = await getEntitlements({
      workspaceId,
      userId: account.owner_user_id,
      role: "owner",
      skipCapacityReconcile: true,
    });
    const [{ data: owner }, { data: workspace }, signals] = await Promise.all([
      supabaseAdmin.auth.admin.getUserById(account.owner_user_id),
      supabaseAdmin.from("workspaces").select("created_at").eq("id", workspaceId).maybeSingle(),
      personSignals(workspaceId),
    ]);
    value = {
      plan: entitlements.entitledPlan,
      frozen: entitlements.frozen,
      paused: entitlements.status === "paused",
      limits: {
        marketBrainWeeklyBrands: entitlements.limits.marketBrainWeeklyBrands,
        competitorSweepsPerWeek: entitlements.limits.competitorSweepsPerWeek,
        competitors: entitlements.limits.competitors,
      },
      lastActiveAt: lastActivity({
        // Brands paused on the plan do nothing in the background anyway.
        soleWorkspace: entitlements.usage.activeBrands <= 1,
        ownerSignInAt: owner?.user?.last_sign_in_at,
        createdAt: workspace?.created_at,
        signals,
      }),
    };
  } catch (error) {
    console.warn(
      "[background] account read failed",
      workspaceId,
      error instanceof Error ? error.message : error,
    );
    value = null;
  }
  cache.set(workspaceId, { at: Date.now(), value });
  return value;
}
