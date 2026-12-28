import "server-only";
import { textFundsOut } from "@/server/ai/provider-funds.server";
import { runWithScope } from "@/server/request-context";
import { isMissingRpc } from "@/lib/schedules.server";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  pollMarketSignalsCollection,
  requestMarketSignalsCollection,
} from "@/lib/market-signals-collection.server";
import { analyzeMarketCollection } from "@/lib/market-intelligence.server";
import { marketBrainGate } from "@/lib/background/gate";
import { loadBackgroundAccount } from "@/server/background/account.server";

export type MarketBrainScheduleConfig = {
  workspaceId: string;
  keywords: string[];
  location?: string | null;
};

/**
 * Weekly, as the plan sells it (marketBrainWeeklyBrands), and only while a
 * person uses the workspace (marketBrainGate, src/lib/background/gate.ts).
 * It used to run daily for any workspace with a metered call in the week,
 * which cron jobs' own calls kept true with nobody there.
 */
const WEEKLY_COLLECTION_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
const PENDING_RETRY_INTERVAL_MS = 10 * 60 * 1000;
const STALE_PENDING_MS = 40 * 60 * 1000;
const MARKET_BRAIN_TASK_TYPE = "market-brain";
// The stored title is the schedule's lookup key; it stays as it was.
const MARKET_BRAIN_TITLE = "Market Brain daily collection";

type MarketBrainJob = {
  id: string;
  workspace_id: string;
  next_run_at: string;
  meta: Record<string, unknown>;
};

function normalizeKeywords(keywords: string[]): string[] {
  return Array.from(
    new Set(
      keywords
        .map((value) => value.trim())
        .filter(Boolean)
        .slice(0, 5),
    ),
  );
}

function buildScheduleKey(
  workspaceId: string,
  keywords: string[],
  location?: string | null,
): string {
  return createHash("sha256")
    .update(`${workspaceId}:${normalizeKeywords(keywords).join("|")}:${location ?? "global"}`)
    .digest("hex");
}

function nextRunAt(delayMs: number): string {
  return new Date(Date.now() + delayMs).toISOString();
}

function scheduleMeta(args: MarketBrainScheduleConfig): Record<string, unknown> {
  return {
    schedule_key: buildScheduleKey(args.workspaceId, args.keywords, args.location),
    keywords: normalizeKeywords(args.keywords),
    location: args.location ?? null,
  };
}

export async function ensureMarketBrainSchedule(
  args: MarketBrainScheduleConfig,
): Promise<{ ok: true }> {
  const meta = scheduleMeta(args);
  if (!Array.isArray(meta.keywords) || !meta.keywords.length) return { ok: true };

  const { data: existing, error: readError } = await supabaseAdmin
    .from("scheduled_jobs")
    .select("id, active, next_run_at, meta")
    .eq("workspace_id", args.workspaceId)
    .eq("task_type", MARKET_BRAIN_TASK_TYPE)
    .eq("title", MARKET_BRAIN_TITLE)
    .maybeSingle();
  if (readError) throw new Error(`Failed to read Market Brain schedule: ${readError.message}`);

  if (existing) {
    const existingMeta = (existing.meta ?? {}) as Record<string, unknown>;
    const next =
      existing.active && new Date(existing.next_run_at).getTime() > Date.now()
        ? existing.next_run_at
        : nextRunAt(WEEKLY_COLLECTION_INTERVAL_MS);
    const { error } = await supabaseAdmin
      .from("scheduled_jobs")
      .update({
        active: true,
        cadence: "weekly",
        next_run_at: next,
        meta: { ...existingMeta, ...meta } as never,
      })
      .eq("id", existing.id);
    if (error) throw new Error(`Failed to update Market Brain schedule: ${error.message}`);
    return { ok: true };
  }

  const { error: insertError } = await supabaseAdmin.from("scheduled_jobs").insert({
    workspace_id: args.workspaceId,
    title: MARKET_BRAIN_TITLE,
    task_type: MARKET_BRAIN_TASK_TYPE,
    agent: "mellox",
    cadence: "weekly",
    timezone: "UTC",
    next_run_at: nextRunAt(WEEKLY_COLLECTION_INTERVAL_MS),
    last_run_status: "scheduled",
    meta: meta as never,
  });
  if (insertError)
    throw new Error(`Failed to create Market Brain schedule: ${insertError.message}`);
  return { ok: true };
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

async function runMarketBrainJob(job: MarketBrainJob): Promise<"completed" | "pending" | "failed"> {
  const started = await requestMarketSignalsCollection(
    {
      keywords: stringArray(job.meta.keywords),
      location: stringValue(job.meta.location),
    },
    job.workspace_id,
    "market-brain.scheduled",
  );

  // In normal operation the search already ran inline above; poll only covers
  // the rare crash-recovery "pending" row (see market-signals-collection.server.ts).
  const result =
    started.collectionId && started.state === "pending"
      ? await pollMarketSignalsCollection(started.collectionId, job.workspace_id)
      : started;
  if (!result.collectionId || result.state === "failed") return "failed";
  if (result.state === "pending") return "pending";
  // The provider answered with no measurable interest: a successful run with
  // nothing to analyze, not an error.
  if (result.state === "no_data") return "completed";

  const intelligence = await analyzeMarketCollection({
    collectionId: result.collectionId,
    workspaceId: job.workspace_id,
    analysisType: "market_strategy",
  });
  if (intelligence.state !== "completed" && intelligence.state !== "cached") return "failed";
  // Fresh market evidence: let Autopilot look for opportunities in it (no-op when off).
  const { requestOpportunityScan } = await import("@/server/autopilot/service.server");
  await requestOpportunityScan(job.workspace_id);
  return "completed";
}

export async function runDueMarketBrainCollections(
  opts: { workspaceId?: string; max?: number } = {},
) {
  // Every AI account is empty: leave the due work where it is, so nothing is
  // searched for and then thrown away. It runs once there is money again.
  if (await textFundsOut()) return { ran: 0, skipped: 0 };
  // Atomic lease claim (FOR UPDATE SKIP LOCKED): overlapping cron invocations
  // never run the same Market Brain job twice.
  const { data: claimed, error } = await supabaseAdmin.rpc("claim_due_scheduled_jobs", {
    p_max: opts.max ?? 25,
    p_lease_seconds: 300,
    p_market_brain: true,
  });
  let leased = true;
  let rows = (claimed ?? []) as unknown as MarketBrainJob[];
  if (error) {
    // Claim migration not applied yet on this database: legacy unlocked sweep.
    if (!isMissingRpc(error)) throw new Error(error.message);
    leased = false;
    const { data, error: legacyError } = await supabaseAdmin
      .from("scheduled_jobs")
      .select("id, workspace_id, next_run_at, meta")
      .eq("task_type", MARKET_BRAIN_TASK_TYPE)
      .eq("active", true)
      .lte("next_run_at", new Date().toISOString())
      .order("next_run_at", { ascending: true })
      .limit(opts.max ?? 25);
    if (legacyError) throw new Error(legacyError.message);
    rows = (data ?? []) as MarketBrainJob[];
  }
  const jobs = rows.filter((job) => !opts.workspaceId || job.workspace_id === opts.workspaceId);
  if (!jobs.length) return { ran: 0, skipped: 0 };

  let ran = 0;
  for (const job of jobs) {
    // Frozen, paused, not in the plan, or nobody there: no search, no model
    // call; look again in a week.
    const gate = marketBrainGate(await loadBackgroundAccount(job.workspace_id));
    if (!gate.run) {
      const { error: skipError } = await supabaseAdmin
        .from("scheduled_jobs")
        .update({
          last_run_status: "skipped",
          last_run_error: `Skipped: ${gate.reason}`,
          next_run_at: nextRunAt(gate.retryMs),
          ...(leased ? { locked_at: null, locked_by: null } : {}),
        })
        .eq("id", job.id);
      if (skipError) throw new Error(skipError.message);
      continue;
    }
    let status: "completed" | "pending" | "failed" = "failed";
    let errorMessage: string | null = null;
    try {
      // Attribute the job's Tavily search + Claude spend to its workspace.
      status = await runWithScope(
        { workspaceId: job.workspace_id, route: "market-brain.scheduled" },
        () => runMarketBrainJob(job),
      );
      if (status === "completed") ran += 1;
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }

    const pending = status === "pending";
    const interval = pending ? PENDING_RETRY_INTERVAL_MS : gate.intervalMs;
    const { error: updateError } = await supabaseAdmin
      .from("scheduled_jobs")
      .update({
        last_run_at: new Date().toISOString(),
        last_run_status: status === "completed" ? "ok" : pending ? "pending" : "error",
        last_run_error: errorMessage,
        run_count: 1,
        next_run_at: nextRunAt(interval),
        ...(leased ? { locked_at: null, locked_by: null } : {}),
      })
      .eq("id", job.id);
    if (updateError) throw new Error(updateError.message);
  }

  return { ran, skipped: jobs.length - ran };
}

export function isStaleMarketBrainCollection(collectionUpdatedAt: string | null): boolean {
  if (!collectionUpdatedAt) return true;
  return Date.now() - new Date(collectionUpdatedAt).getTime() > STALE_PENDING_MS;
}
