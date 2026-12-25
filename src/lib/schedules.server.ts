// Server-only scheduler executor. Generates content via the configured AI provider for each
// due scheduled_jobs row and inserts a pending content_items entry.
// Imported only inside server handlers (cron route + run-now server fn).
//
// Jobs are CLAIMED atomically (public.claim_due_scheduled_jobs — FOR UPDATE
// SKIP LOCKED with a lease) so overlapping cron invocations never run the same
// job twice. Each job runs in a request scope attributed to its workspace, so
// its model spend is metered and checked against that workspace's budget.
// A generation that fails records the error on the job — it no longer inserts
// an empty or placeholder "draft" and reports success.

import "server-only";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { runWithScope } from "@/server/request-context";
import { runStructuredPrompt } from "./ai";
import { SCHEDULE_SYSTEMS } from "./ai/prompts";
import { assemble } from "./ai/prompts/assemble";

type Cadence = "once" | "hourly" | "daily" | "weekly";

const KIND_BY_TYPE: Record<string, string> = {
  "social-post": "post",
  "content-gen": "blog",
  "seo-audit": "brief",
  "crm-message": "email",
  custom: "post",
};

/** A lease longer than the cron hook's 120 s timeout, so a live run is never re-claimed. */
const LEASE_SECONDS = 300;

const PieceSchema = z.object({
  title: z.string().optional(),
  body: z.string().min(1),
  hashtags: z.array(z.string()).optional(),
});

export function computeNext(prev: Date, cadence: Cadence, now = new Date()): Date | null {
  const next = new Date(prev);
  // Advance until strictly in the future, so a backlogged job doesn't re-fire instantly.
  const stepMs =
    cadence === "hourly"
      ? 60 * 60 * 1000
      : cadence === "daily"
        ? 24 * 60 * 60 * 1000
        : cadence === "weekly"
          ? 7 * 24 * 60 * 60 * 1000
          : 0;
  if (stepMs === 0) return null;
  do {
    next.setTime(next.getTime() + stepMs);
  } while (next <= now);
  return next;
}

/** A refusal that asking again in a few minutes can't change. */
class ScheduleRefusedError extends Error {}

/** Tries for one slot, then the schedule waits for its next one (or stops). */
const MAX_TRIES = 3;
const RETRY_BASE_MS = 15 * 60_000;

type RetryState = { slot: string; failures: number; at: string };

function metaOf(job: Pick<ClaimedJob, "meta">): Record<string, unknown> {
  return job.meta && typeof job.meta === "object" && !Array.isArray(job.meta)
    ? (job.meta as Record<string, unknown>)
    : {};
}

/**
 * The retry in progress, kept in `meta.retry`. It only counts while the job
 * still waits for the retry it names: a changed time or "Run now" starts afresh.
 */
function retryOf(job: Pick<ClaimedJob, "meta" | "next_run_at">): RetryState | null {
  const raw = metaOf(job).retry as Partial<RetryState> | null | undefined;
  if (!raw || typeof raw !== "object") return null;
  const slot = Date.parse(String(raw.slot));
  const at = Date.parse(String(raw.at));
  if (!Number.isFinite(slot) || slot > at || at !== Date.parse(job.next_run_at)) return null;
  if (!Number.isSafeInteger(raw.failures) || Number(raw.failures) < 1) return null;
  return { slot: String(raw.slot), at: String(raw.at), failures: Number(raw.failures) };
}

/** The time this run was planned for, before any retry moved it. */
function slotOf(job: Pick<ClaimedJob, "meta" | "next_run_at">): Date {
  return new Date(retryOf(job)?.slot ?? job.next_run_at);
}

function withoutRetry(job: Pick<ClaimedJob, "meta">): Record<string, unknown> {
  const { retry: _retry, ...rest } = metaOf(job);
  return rest;
}

/**
 * What a failed run writes: another try after 15, then 30 minutes; after the
 * third failure (or a refusal) the next planned time, keeping its hour. A
 * one-time job has no next time, so it stops and says so.
 */
export function failurePatch(
  job: Pick<ClaimedJob, "meta" | "next_run_at" | "cadence">,
  message: string,
  refused: boolean,
  now = new Date(),
) {
  const slot = slotOf(job);
  const failures = (retryOf(job)?.failures ?? 0) + 1;
  const base = { last_run_at: now.toISOString(), last_run_status: "error" };
  if (!refused && failures < MAX_TRIES) {
    const at = new Date(now.getTime() + RETRY_BASE_MS * 2 ** (failures - 1)).toISOString();
    return {
      ...base,
      last_run_error: message.slice(0, 500),
      next_run_at: at,
      meta: { ...withoutRetry(job), retry: { slot: slot.toISOString(), failures, at } },
    };
  }
  const next = computeNext(slot, job.cadence as Cadence, now);
  const tried = refused ? "" : ` Tried ${failures} times.`;
  const outcome = next
    ? " Mellox will try again at the next planned time."
    : " This schedule has stopped. Resume it to try again.";
  return {
    ...base,
    last_run_error: message.slice(0, 380) + tried + outcome,
    ...(next ? { next_run_at: next.toISOString() } : { active: false }),
    meta: withoutRetry(job),
  };
}

/** Save a run's outcome. A write that fails leaves the lease to run out. */
async function saveOutcome(jobId: string, patch: Record<string, unknown>): Promise<void> {
  const { error } = await supabaseAdmin
    .from("scheduled_jobs")
    .update(patch as never)
    .eq("id", jobId);
  if (error) console.error("scheduled job outcome not saved", jobId, error.message);
}

/**
 * The same brand every Studio piece is written from: Brand DNA, catalogue,
 * strategy, goal and memory, with the brand's look and content language first.
 * A read that fails is retried with the job; it never becomes a generic post.
 */
async function loadBrandContext(
  workspaceId: string,
  taskType: string,
): Promise<{ look: string; brand: string }> {
  const { loadStudioContext } = await import("@/server/studio/context.server");
  const { lookTextFor } = await import("@/server/brand-look/resolve.server");
  const [context, look] = await Promise.all([
    loadStudioContext(supabaseAdmin, workspaceId, null),
    lookTextFor(workspaceId, taskType === "content-gen" ? "article" : "social"),
  ]);
  return { look, brand: context.brandText };
}

async function generateOne(args: {
  taskType: string;
  channel: string | null;
  prompt: string | null;
  brandContext: { look: string; brand: string };
  jobTitle: string;
}): Promise<{ title: string; body: string; hashtags: string[] }> {
  const system = SCHEDULE_SYSTEMS[args.taskType] ?? SCHEDULE_SYSTEMS["social-post"];
  const user = assemble([
    { body: `Scheduled task: ${args.jobTitle}` },
    { body: args.channel ? `Channel: ${args.channel}` : "" },
    { body: args.prompt ? `Specific instructions: ${args.prompt}` : "" },
    { label: "Brand look and language", body: args.brandContext.look },
    { label: "Brand context", body: args.brandContext.brand, maxChars: 12_000 },
    { body: "Generate the piece now, specific to this brand, ready to publish." },
  ]);

  // Throws AiOutputError / provider errors — handled by the caller as a job error.
  const parsed = await runStructuredPrompt({
    route: `schedule.${args.taskType}`,
    system,
    user,
    schema: PieceSchema,
    maxTokens: args.taskType === "content-gen" ? 3000 : 1400,
    temperature: 0.7,
    // A recurring job must produce a new piece each run, not the cached one.
    regenerate: true,
  });
  return {
    title: (parsed.title ?? args.jobTitle).slice(0, 280),
    body: parsed.body.slice(0, 8000),
    hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 30) : [],
  };
}

type ClaimedJob = {
  id: string;
  workspace_id: string;
  title: string;
  task_type: string;
  channel: string | null;
  agent: string;
  cadence: string;
  prompt: string | null;
  next_run_at: string;
  created_by: string | null;
  run_count: number | null;
  meta?: unknown;
};

/**
 * PostgREST reports a missing RPC as PGRST202. The claim function ships in
 * migration 20260911120400; until it is applied (the live project lags the
 * repo — see docs/OPERATIONS-RUNBOOK.md) the scheduler falls back to the
 * legacy unlocked query instead of failing every minute.
 */
export function isMissingRpc(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  // A permission or transport failure mentioning the RPC must never switch to
  // an unlocked query, which could run the same paid job more than once.
  if (error.code) return error.code === "PGRST202" || error.code === "42883";
  return /could not find the function\s+(?:public\.)?claim_due_scheduled_jobs\b|function\s+(?:public\.)?claim_due_scheduled_jobs\b.*does not exist/i.test(
    error.message ?? "",
  );
}

const LEASE_RELEASE = { locked_at: null, locked_by: null };

async function claimJobs(opts: { onlyJobId?: string; max?: number }): Promise<{
  jobs: ClaimedJob[];
  leased: boolean;
}> {
  const { data: claimed, error } = await supabaseAdmin.rpc("claim_due_scheduled_jobs", {
    p_max: opts.max ?? 25,
    p_lease_seconds: LEASE_SECONDS,
    p_market_brain: false,
    p_job_id: opts.onlyJobId,
  });
  if (!error) return { jobs: (claimed ?? []) as unknown as ClaimedJob[], leased: true };
  if (!isMissingRpc(error)) throw new Error(error.message);

  console.warn("[schedules] claim_due_scheduled_jobs missing — legacy unlocked sweep");
  let q = supabaseAdmin
    .from("scheduled_jobs")
    .select(
      "id, workspace_id, title, task_type, channel, agent, cadence, prompt, next_run_at, created_by, run_count, meta",
    )
    .eq("active", true)
    .neq("task_type", "market-brain")
    .order("next_run_at", { ascending: true })
    .limit(opts.max ?? 25);
  if (opts.onlyJobId) q = q.eq("id", opts.onlyJobId);
  else q = q.lte("next_run_at", new Date().toISOString());
  const { data, error: legacyError } = await q;
  if (legacyError) throw new Error(legacyError.message);
  return { jobs: (data ?? []) as ClaimedJob[], leased: false };
}

/**
 * AI Visibility monitor: enqueue a full site scan. The scan itself runs on the
 * geo-scans cron hook, so this job only records which scan it started. A scan
 * already running for the workspace counts as this run (no duplicate crawl).
 */
async function runGeoScanJob(job: ClaimedJob, nowIso: string, leased: boolean): Promise<boolean> {
  const release = leased ? LEASE_RELEASE : {};
  const meta = withoutRetry(job);
  try {
    const url = typeof meta.url === "string" ? meta.url : "";
    if (!url) throw new ScheduleRefusedError("This monitor has no website URL.");
    const { createScan, GeoScanConflictError } = await import("@/server/geo/service.server");

    // Score change of the previous monitored scan, now that it has finished.
    let lastScoreDelta: number | null =
      typeof meta.last_score_delta === "number" ? meta.last_score_delta : null;
    if (typeof meta.last_scan_id === "string") {
      const { data: last } = await supabaseAdmin
        .from("geo_scans")
        .select("status, overall_score, previous_scan_id")
        .eq("id", meta.last_scan_id)
        // meta is user-editable: only this job's own workspace's scans count.
        .eq("workspace_id", job.workspace_id)
        .maybeSingle();
      if (last?.status === "succeeded" && last.overall_score !== null && last.previous_scan_id) {
        const { data: prev } = await supabaseAdmin
          .from("geo_scans")
          .select("overall_score")
          .eq("id", last.previous_scan_id)
          .eq("workspace_id", job.workspace_id)
          .maybeSingle();
        if (prev?.overall_score !== null && prev?.overall_score !== undefined) {
          lastScoreDelta = last.overall_score - prev.overall_score;
        }
      }
    }

    let scanId: string;
    try {
      const scan = await createScan({
        workspaceId: job.workspace_id,
        userId: job.created_by,
        url,
        mode: "full",
        trigger: "scheduled",
        scheduledJobId: job.id,
        // Paid AI answer checks only when the monitor opted in; createScan re-checks the flag.
        probes: meta.probes === true,
      });
      scanId = scan.id;
    } catch (error) {
      if (!(error instanceof GeoScanConflictError)) throw error;
      scanId = error.activeScanId;
    }
    const next = computeNext(slotOf(job), job.cadence as Cadence);
    await supabaseAdmin
      .from("scheduled_jobs")
      .update({
        last_run_at: nowIso,
        last_run_status: "ok",
        last_run_error: null,
        run_count: (job.run_count ?? 0) + 1,
        next_run_at: next ? next.toISOString() : job.next_run_at,
        active: Boolean(next),
        meta: { ...meta, last_scan_id: scanId, last_score_delta: lastScoreDelta } as never,
        ...release,
      })
      .eq("id", job.id);
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("scheduled AI visibility scan failed", job.id, msg);
    const { BillingError } = await import("@/server/billing/errors");
    const refused = e instanceof ScheduleRefusedError || e instanceof BillingError;
    await saveOutcome(job.id, { ...failurePatch(job, msg, refused), ...release });
    return false;
  }
}

type ScheduleRole = "owner" | "admin" | "editor";

/** The member a scheduled job acts for: null once they are no longer an editor. */
async function scheduleActor(
  job: ClaimedJob,
): Promise<{ userId: string; role: ScheduleRole } | null> {
  if (!job.created_by) return null;
  const { data, error } = await supabaseAdmin
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", job.workspace_id)
    .eq("user_id", job.created_by)
    .maybeSingle();
  const role = (data as { role?: string } | null)?.role;
  // A failed read says nothing about their role: try again later.
  if (error) throw new Error("Could not check who set up this schedule.");
  if (role !== "owner" && role !== "admin" && role !== "editor") return null;
  return { userId: job.created_by, role };
}

async function runJob(job: ClaimedJob, nowIso: string, leased: boolean): Promise<boolean> {
  if (job.task_type === "geo-scan") return runGeoScanJob(job, nowIso, leased);
  // Lease columns exist only once the claim migration is applied.
  const release = leased ? LEASE_RELEASE : {};
  try {
    // A recurring draft is paid like the same piece made by hand: it is
    // charged to the person who set it up, at their role, through the wallet
    // (runMetered: hold → run → capture, released on failure). Nobody left to
    // charge, or no balance, means no model call.
    const actor = await scheduleActor(job);
    if (!actor)
      throw new ScheduleRefusedError("The person who set up this schedule is no longer an editor.");
    const { runMetered } = await import("@/server/billing/metered.server");
    const { result: inserted } = await runMetered(
      {
        workspaceId: job.workspace_id,
        userId: actor.userId,
        role: actor.role,
        action: job.task_type === "content-gen" ? "article_standard" : "post_set",
        // A retry has its own time, so its own key; a run cut off half-way keeps it.
        idempotencyKey: `schedule:${job.id}:${job.next_run_at}`,
        route: `schedule.${job.task_type}`,
      },
      async () => {
        const brandContext = await loadBrandContext(job.workspace_id, job.task_type);
        const piece = await generateOne({
          taskType: job.task_type,
          channel: job.channel,
          prompt: job.prompt,
          brandContext,
          jobTitle: job.title,
        });
        // Saved inside the charge: a draft that can't be saved is never paid for.
        const { data, error: insErr } = await supabaseAdmin
          .from("content_items")
          .insert({
            workspace_id: job.workspace_id,
            agent: job.agent,
            kind: KIND_BY_TYPE[job.task_type] ?? "post",
            channel: job.channel,
            title: piece.title,
            body: piece.body,
            hashtags: piece.hashtags,
            // Always lands in the approval queue: a scheduled job drafts, a human approves.
            status: "pending",
            created_by: job.created_by,
            meta: { source: "schedule", scheduled_job_id: job.id, ran_at: nowIso } as never,
          })
          .select("id")
          .single();
        if (insErr) throw new Error(insErr.message);
        return data;
      },
    );

    const next = computeNext(slotOf(job), job.cadence as Cadence);
    await saveOutcome(job.id, {
      last_run_at: nowIso,
      last_run_status: "ok",
      last_run_error: null,
      last_content_item_id: inserted?.id ?? null,
      run_count: (job.run_count ?? 0) + 1,
      next_run_at: next ? next.toISOString() : job.next_run_at,
      active: Boolean(next),
      ...("retry" in metaOf(job) ? { meta: withoutRetry(job) } : {}),
      ...release,
    });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("scheduled job failed", job.id, msg);
    // A refusal to charge (no balance, plan, or editor) waits for the next
    // planned time. So does a 409: this run's charge already exists, and a
    // retry under a new key could charge for it twice.
    const { BillingError } = await import("@/server/billing/errors");
    const { HttpError } = await import("@/server/http-error");
    const refused =
      e instanceof ScheduleRefusedError ||
      e instanceof BillingError ||
      (e instanceof HttpError && e.status === 409);
    await saveOutcome(job.id, { ...failurePatch(job, msg, refused), ...release });
    return false;
  }
}

export async function runDueScheduledJobs(opts: { onlyJobId?: string; max?: number } = {}) {
  const nowIso = new Date().toISOString();
  const { jobs, leased } = await claimJobs(opts);
  if (!jobs.length) return { ran: 0, failed: 0 };

  let ran = 0;
  let failed = 0;
  for (const job of jobs) {
    // Attribute this job's AI spend to its workspace (metering + budgets).
    const ok = await runWithScope(
      {
        workspaceId: job.workspace_id,
        userId: job.created_by ?? undefined,
        route: `schedule.${job.task_type}`,
      },
      () => runJob(job, nowIso, leased),
    );
    if (ok) ran++;
    else failed++;
  }
  return { ran, failed };
}
