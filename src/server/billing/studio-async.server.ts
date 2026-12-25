import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Meter } from "@/lib/billing/catalog";
import type { StudioJob } from "@/lib/studio/jobs";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { HttpError } from "@/server/http-error";
import { captureMeter, releaseMeter } from "./meters.server";
import { globalBillingMode } from "./mode.server";
import { runWithScope } from "@/server/request-context";
import { STUDIO_TEXT_TIMEOUT_MS, studioJobIsStale } from "@/lib/studio/recovery";
import { studioCapturedAmount } from "@/lib/studio/billing";
import { settleCaptionEdit } from "./creation.server";

/**
 * Recover abandoned inline requests as well as stalled media jobs. A job that
 * can't be recovered is counted in `failed` and never stops the others.
 */
export async function recoverStaleStudioJobs(
  workspaceId?: string,
): Promise<{ recovered: number; failed: number }> {
  let query = admin
    .from("studio_jobs")
    .select("id,workspace_id,created_at,stage_at,status,provider_tasks")
    .in("status", ["queued", "running"])
    .lt("stage_at", new Date(Date.now() - STUDIO_TEXT_TIMEOUT_MS).toISOString())
    .order("created_at")
    .limit(100);
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  const { data, error } = await query;
  if (error) throw new Error("Could not check interrupted Studio jobs.");
  const { advanceStudioJob, getJobRow } = await import("@/server/studio/runner.server");
  let recovered = 0;
  let failed = 0;
  for (const candidate of data ?? []) {
    if (!studioJobIsStale(candidate)) continue;
    try {
      const row = await getJobRow(admin, candidate.workspace_id, candidate.id);
      if (!row) continue;
      const job = await advanceStudioJob(admin, row);
      await settleStudioBilling(job);
      if (job.status === "failed") recovered++;
    } catch (cause) {
      failed++;
      console.error("[billing] stale Studio job recovery failed", candidate.id, cause);
    }
  }
  return { recovered, failed };
}

const admin = supabaseAdmin as unknown as SupabaseClient;

type StudioBillingLink = {
  caption_edit_id?: string | null;
  job_id: string;
  account_id: string;
  workspace_id: string;
  hold_id: string | null;
  charge_id: string | null;
  charge_key: string;
  action: string;
  meter: Meter;
  amount: number;
  route: string;
  mode: "off" | "shadow" | "on";
  shadow_decision: string;
  settled_at: string | null;
};

export async function saveStudioBillingLink(
  args: Omit<StudioBillingLink, "settled_at">,
): Promise<void> {
  const { error } = await admin.from("billing_studio_jobs").insert(args);
  if (error) {
    // Called before provider work starts. The caller marks the job failed and
    // releases the hold; report a short error without exposing provider data.
    console.error("[billing] Studio job link failed", error.code);
    throw new HttpError(503, "Could not record generation billing.");
  }
}

export async function studioBillingLink(jobId: string): Promise<StudioBillingLink | null> {
  const { data, error } = await admin
    .from("billing_studio_jobs")
    .select("*")
    .eq("job_id", jobId)
    .maybeSingle();
  if (error?.code === "PGRST205" && globalBillingMode() !== "on") return null;
  if (error) throw new HttpError(503, "Could not load generation billing.");
  return (data as StudioBillingLink | null) ?? null;
}

/**
 * Run one hold settlement. A 409 on a hold the expiry sweep already returned
 * can never succeed, so it closes the link instead of being retried for ever.
 * Anything else (a hold still held, an unreadable hold, a 503) is thrown and
 * the link stays open.
 */
async function settleHold(link: StudioBillingLink, settle: () => Promise<unknown>) {
  try {
    await settle();
    return true;
  } catch (cause) {
    if (!(cause instanceof HttpError) || cause.status !== 409) throw cause;
    const { data, error } = await admin
      .from("meter_holds")
      .select("state")
      .eq("id", link.hold_id)
      .eq("account_id", link.account_id)
      .maybeSingle();
    if (error || (data?.state !== "released" && data?.state !== "expired")) throw cause;
    console.error("[billing] Studio hold ended before settlement; closed uncharged", {
      jobId: link.job_id,
      holdId: link.hold_id,
      state: data.state,
    });
    return false;
  }
}

export async function settleStudioBilling(job: StudioJob): Promise<void> {
  if (job.status === "running" || job.status === "queued") return;
  const link = await studioBillingLink(job.id);
  if (!link || link.settled_at) return;
  const succeeded = job.status === "succeeded";
  if (link.caption_edit_id)
    await settleCaptionEdit(link.caption_edit_id, succeeded ? "captured" : "released", job.id);
  const captured = succeeded ? studioCapturedAmount(job, Number(link.amount), link.meter) : 0;
  if (succeeded && link.hold_id && captured <= 0) {
    // Only included work was delivered (the optional picture failed): nothing
    // to capture, and a zero capture is refused, so the hold goes back whole.
    const holdId = link.hold_id;
    await settleHold(link, () =>
      releaseMeter({
        accountId: link.account_id,
        holdId,
        idempotencyKey: `${link.charge_key}:included`,
        reason: "Only included work was delivered",
      }),
    );
  } else if (succeeded && link.hold_id) {
    const holdId = link.hold_id;
    const charged = await settleHold(link, () =>
      captureMeter({
        accountId: link.account_id,
        holdId,
        amount: captured,
        idempotencyKey: link.charge_key,
        route: link.route,
        chargeId: link.charge_id ?? undefined,
      }),
    );
    if (charged) void import("./notify.server").then((m) => m.checkLowBalanceSoon(link.account_id));
  } else if (!succeeded && link.hold_id) {
    const holdId = link.hold_id;
    await settleHold(link, () =>
      releaseMeter({
        accountId: link.account_id,
        holdId,
        idempotencyKey: `${link.charge_key}:failed`,
        reason: "Studio generation did not complete",
      }),
    );
  } else if (succeeded && link.mode === "shadow" && link.shadow_decision === "would_charge") {
    const { error } = await admin.from("billing_shadow_events").insert({
      account_id: link.account_id,
      workspace_id: link.workspace_id,
      action: link.action,
      meter: link.meter,
      amount: captured,
      decision: "would_charge",
      idempotency_key: `studio:${job.id}`,
    });
    if (error && error.code !== "23505") {
      throw new HttpError(503, "Could not record render shadow billing.");
    }
  }
  const { error: updateError } = await admin
    .from("billing_studio_jobs")
    .update({ settled_at: new Date().toISOString() })
    .eq("job_id", job.id)
    .is("settled_at", null);
  if (updateError) throw new HttpError(503, "Could not finalize generation billing.");
}

/** Advance a small batch from the billing hook even when the user closes the tab. */
export async function advanceStudioBillingJobs(
  limit = 25,
): Promise<{ checked: number; settled: number }> {
  const { data, error } = await admin
    .from("billing_studio_jobs")
    .select("job_id,workspace_id,account_id,charge_id,meter")
    .is("settled_at", null)
    .order("created_at", { ascending: true })
    .limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error("Could not load pending Studio billing jobs.");
  const { advanceStudioJob, getJobRow } = await import("@/server/studio/runner.server");
  let checked = 0;
  let settled = 0;
  for (const link of data ?? []) {
    try {
      const row = await getJobRow(admin, String(link.workspace_id), String(link.job_id));
      if (!row) continue;
      checked++;
      const job = await runWithScope(
        {
          billingAccountId: String(link.account_id),
          billingMeter: link.meter as Meter,
          billingChargeId: link.charge_id ? String(link.charge_id) : undefined,
          workspaceId: String(link.workspace_id),
          route: "studio/jobs:advance",
        },
        () => advanceStudioJob(admin, row),
      );
      await settleStudioBilling(job);
      if (job.status !== "running" && job.status !== "queued") settled++;
    } catch (failure) {
      console.error("[billing] Studio job advancement failed", link.job_id, failure);
    }
  }
  return { checked, settled };
}
