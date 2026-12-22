// billing-desk.server.ts — what the billing desk (/admin/billing) reads and does.
//
// The desk's routes used to talk to the database themselves, with their own
// access check, no second factor and no line in the admin audit log. Reads and
// changes live here now, behind the admin kernel: every change leaves an audit
// row (success and failure alike), and without users.pii.read emails are masked
// and can't be used to search. The money itself still moves only through the
// billing module (grantMeter, clawbackMeter, manual.server), keyed by an
// operation id made when the form opened, so a double click is a replay.
import "server-only";
import { maskEmail } from "@/lib/admin/permissions";
import { PLANS, VIDEO_PACKS, creditPackFor, type PlanId } from "@/lib/billing/catalog";
import { HttpError } from "@/server/http-error";
import { invalidateBillingAccount, type BillingAccount } from "@/server/billing/accounts.server";
import { reconcileBillingCapacity } from "@/server/billing/capacity.server";
import { clawbackMeter, grantMeter } from "@/server/billing/meters.server";
import { globalBillingMode } from "@/server/billing/mode.server";
import { recordAdminAudit, type AuditContext } from "./audit.server";
import { adminDb } from "./db.server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type DeskActor = { actorId: string; actorRole: string; audit: AuditContext };

type AuditedEntry = {
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  after?: Record<string, unknown>;
};

/** Run a change and write its audit row, for success and failure alike. */
async function audited<T>(
  actor: DeskActor,
  entry: AuditedEntry,
  run: () => Promise<T>,
): Promise<T> {
  const base = { ...entry, actorUserId: actor.actorId, actorRole: actor.actorRole };
  let result: T;
  try {
    result = await run();
  } catch (error) {
    await recordAdminAudit(
      { ...base, success: false, error: error instanceof Error ? error.message : "Change failed" },
      actor.audit,
    );
    throw error;
  }
  // A replayed operation changed nothing, so it gets no second row.
  const replayed =
    typeof result === "object" && result !== null && "replayed" in result && result.replayed;
  if (!replayed) await recordAdminAudit(base, actor.audit);
  return result;
}

/* ───────────────────────────── reads ───────────────────────────── */

/** Owner emails by user id, already masked when this admin may not see them. */
async function emailsFor(userIds: string[], pii: boolean): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  await Promise.all(
    [...new Set(userIds)].map(async (id) => {
      const { data } = await adminDb.auth.admin.getUserById(id);
      const email = data?.user?.email;
      if (email) out.set(id, pii ? email : maskEmail(email));
    }),
  );
  return out;
}

/** Scan auth users for an email fragment (fine at launch scale: 5,000 users max). */
async function usersByEmail(fragment: string): Promise<string[]> {
  const needle = fragment.toLowerCase();
  const found: string[] = [];
  for (let page = 1; page <= 5 && found.length < 25; page++) {
    const { data, error } = await adminDb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new HttpError(503, "Could not search users.");
    for (const user of data.users) {
      if (user.email?.toLowerCase().includes(needle)) found.push(user.id);
    }
    if (data.users.length < 1000) break;
  }
  return found.slice(0, 25);
}

async function walletOf(accountId: string) {
  const { data, error } = await adminDb.rpc("account_wallet", { p_account: accountId });
  if (error) return null;
  const meters: Record<string, { available: number; held: number; debt: number }> = {};
  for (const row of (Array.isArray(data) ? data : []) as Array<Record<string, unknown>>) {
    meters[String(row.meter)] = {
      available: Number(row.available ?? 0),
      held: Number(row.held ?? 0),
      debt: Number(row.debt ?? 0),
    };
  }
  return meters;
}

function summary(account: BillingAccount, email: string | undefined, brands: number) {
  const comped =
    account.comped_plan_id &&
    account.comped_until &&
    new Date(account.comped_until).getTime() > Date.now();
  return {
    id: account.id,
    ownerUserId: account.owner_user_id,
    email: email ?? null,
    plan: comped ? account.comped_plan_id : account.plan_id,
    status: comped ? "manual" : account.status,
    manualUntil: comped ? account.comped_until : null,
    interval: account.billing_interval,
    provider: account.provider ?? null,
    brands,
    createdAt: account.created_at,
  };
}

/** Which accounts a search means: an id, an email, or part of a brand's name or site. */
async function accountIdsFor(search: string, pii: boolean): Promise<string[] | null> {
  if (!search) return null;
  if (UUID.test(search)) {
    const [byId, byOwner, byWorkspace] = await Promise.all([
      adminDb.from("billing_accounts").select("id").eq("id", search),
      adminDb.from("billing_accounts").select("id").eq("owner_user_id", search),
      adminDb.from("workspaces").select("billing_account_id").eq("id", search),
    ]);
    return [
      ...(byId.data ?? []).map((row) => String(row.id)),
      ...(byOwner.data ?? []).map((row) => String(row.id)),
      ...(byWorkspace.data ?? []).map((row) => String(row.billing_account_id)),
    ];
  }
  if (search.includes("@")) {
    // Matching an address would confirm it exists to someone who may not see it.
    if (!pii) return [];
    const owners = await usersByEmail(search);
    if (!owners.length) return [];
    const { data } = await adminDb
      .from("billing_accounts")
      .select("id")
      .in("owner_user_id", owners);
    return (data ?? []).map((row) => String(row.id));
  }
  const term = search.replace(/[%,()\\."*]/g, " ").trim();
  if (!term) return [];
  const { data } = await adminDb
    .from("workspaces")
    .select("billing_account_id")
    .or(`name.ilike.%${term}%,domain.ilike.%${term}%`)
    .limit(50);
  return (data ?? []).map((row) => String(row.billing_account_id));
}

export async function listBillingAccounts(search: string, pii: boolean) {
  const accountIds = await accountIdsFor(search.trim(), pii);
  let rows = adminDb.from("billing_accounts").select("*").order("updated_at", { ascending: false });
  if (accountIds) rows = rows.in("id", [...new Set(accountIds)].slice(0, 50));
  const { data, error } = await rows.limit(30);
  if (error) throw new HttpError(503, "Could not load accounts.");
  const accounts = (data ?? []) as BillingAccount[];
  const ids = accounts.map((account) => account.id);
  const { data: spaces } = ids.length
    ? await adminDb
        .from("workspaces")
        .select("billing_account_id")
        .in("billing_account_id", ids)
        .is("duplicate_of", null)
    : { data: [] };
  const brandCount = new Map<string, number>();
  for (const row of spaces ?? []) {
    const key = String(row.billing_account_id);
    brandCount.set(key, (brandCount.get(key) ?? 0) + 1);
  }
  const emails = await emailsFor(
    accounts.map((account) => account.owner_user_id),
    pii,
  );
  return {
    accounts: accounts.map((account) =>
      summary(account, emails.get(account.owner_user_id), brandCount.get(account.id) ?? 0),
    ),
  };
}

export async function getBillingAccount(accountId: string, pii: boolean) {
  const { data: account, error } = await adminDb
    .from("billing_accounts")
    .select("*")
    .eq("id", accountId)
    .maybeSingle();
  if (error) throw new HttpError(503, "Could not load the account.");
  if (!account) throw new HttpError(404, "Account not found.");
  const typed = account as BillingAccount;
  const [spaces, ledger, grants, requests, activations, wallet] = await Promise.all([
    adminDb
      .from("workspaces")
      .select("id,name,domain,frozen_at,created_at")
      .eq("billing_account_id", accountId)
      .is("duplicate_of", null)
      .order("created_at", { ascending: true }),
    adminDb
      .from("meter_ledger")
      .select("id,meter,kind,delta_available,action,reason,workspace_id,created_at")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(40),
    adminDb
      .from("meter_grants")
      .select("id,meter,source,restriction,amount,remaining,expires_at,created_at")
      .eq("account_id", accountId)
      .gt("remaining", 0)
      .order("created_at", { ascending: false })
      .limit(40),
    adminDb
      .from("billing_purchase_requests")
      .select("id,kind,catalog_key,billing_interval,status,contact,note,created_at,handled_at")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(20),
    adminDb
      .from("billing_manual_activations")
      .select(
        "id,kind,catalog_key,billing_interval,months,active_until,reference,reason,created_at",
      )
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(20),
    walletOf(accountId),
  ]);
  const emails = await emailsFor([typed.owner_user_id], pii);
  return {
    ...summary(typed, emails.get(typed.owner_user_id), (spaces.data ?? []).length),
    enforcementOverride: typed.enforcement_override,
    periodEnd: typed.current_period_end,
    nextGrantAt: typed.next_grant_at,
    wallet,
    brands: spaces.data ?? [],
    ledger: ledger.data ?? [],
    grants: grants.data ?? [],
    requests: (requests.data ?? []).map((row) => ({ ...row, contact: pii ? row.contact : null })),
    activations: activations.data ?? [],
  };
}

function priceUsd(kind: string, key: string, interval: string | null): number | null {
  if (kind === "plan" && key in PLANS) {
    const plan = PLANS[key as PlanId];
    return interval === "year" ? plan.priceAnnualUsd : plan.priceMonthlyUsd;
  }
  return creditPackFor(key)?.usd ?? VIDEO_PACKS.find((pack) => pack.key === key)?.usd ?? null;
}

export type RequestStatus = "pending" | "approved" | "declined" | "canceled" | "all";

export async function listPurchaseRequests(status: RequestStatus, pii: boolean) {
  let rows = adminDb
    .from("billing_purchase_requests")
    .select(
      "id,account_id,requested_by,kind,catalog_key,billing_interval,quantity,contact,note,status,admin_note,created_at,handled_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") rows = rows.eq("status", status);
  const { data, error } = await rows;
  if (error) throw new HttpError(503, "Could not load requests.");
  const emails = await emailsFor(
    (data ?? []).map((row) => String(row.requested_by)),
    pii,
  );
  return {
    requests: (data ?? []).map((row) => ({
      id: String(row.id),
      accountId: String(row.account_id),
      email: emails.get(String(row.requested_by)) ?? null,
      kind: String(row.kind),
      key: String(row.catalog_key),
      interval: (row.billing_interval as string | null) ?? null,
      priceUsd: priceUsd(String(row.kind), String(row.catalog_key), row.billing_interval),
      // The contact is what the person typed: an email or a phone number.
      contact: pii ? ((row.contact as string | null) ?? null) : null,
      note: (row.note as string | null) ?? null,
      status: String(row.status),
      adminNote: (row.admin_note as string | null) ?? null,
      createdAt: String(row.created_at),
      handledAt: (row.handled_at as string | null) ?? null,
    })),
  };
}

export async function getBillingHealth() {
  const [report, margin, failed, health, pendingCapacity] = await Promise.all([
    adminDb.rpc("billing_rollout_report"),
    adminDb.rpc("billing_margin_report"),
    adminDb
      .from("billing_events")
      .select("id,type,error,received_at")
      .is("processed_at", null)
      .not("error", "is", null)
      .order("received_at", { ascending: true })
      .limit(25),
    adminDb.from("billing_provider_health").select("environment,webhook_verified_at,updated_at"),
    adminDb
      .from("billing_accounts")
      .select("id", { count: "exact", head: true })
      .is("capacity_reconciled_at", null),
  ]);
  if (report.error || margin.error || failed.error || health.error || pendingCapacity.error) {
    throw new HttpError(503, "Billing report is unavailable.");
  }
  return {
    report: {
      ...report.data,
      capacityUnchecked: pendingCapacity.count ?? 0,
      globalEnforcement: globalBillingMode(),
    },
    margin: margin.data,
    providerHealth: health.data ?? [],
    failedEvents: failed.data ?? [],
  };
}

/* ───────────────────────────── changes ───────────────────────────── */

export type BillingAdjustment = {
  id: string;
  accountId: string;
  /** Ledger units for credits (UNITS_PER_CREDIT to a credit), messages otherwise. */
  amount: number;
  reason: string;
} & (
  | { operation: "grant"; meter: "credits" | "pro_messages" | "flash_messages" }
  | { operation: "clawback"; grantId: string }
);

async function applyAdjustment(actorId: string, body: BillingAdjustment) {
  const { data: account, error: accountError } = await adminDb
    .from("billing_accounts")
    .select("id")
    .eq("id", body.accountId)
    .maybeSingle();
  if (accountError || !account) throw new HttpError(404, "Billing account not found.");
  const { data: existing, error: existingError } = await adminDb
    .from("billing_admin_adjustments")
    .select("account_id,operation,meter,amount,grant_id,reason")
    .eq("id", body.id)
    .maybeSingle();
  if (existingError) throw new HttpError(503, "Could not check adjustment history.");
  if (existing) {
    const matches =
      existing.account_id === body.accountId &&
      existing.operation === body.operation &&
      Number(existing.amount) === body.amount &&
      existing.reason === body.reason &&
      (body.operation === "grant"
        ? existing.meter === body.meter
        : existing.grant_id === body.grantId);
    if (!matches) {
      throw new HttpError(409, "Adjustment key was already used for another operation.");
    }
    return { ok: true, replayed: true };
  }

  let meter: string;
  if (body.operation === "grant") {
    meter = body.meter;
    const result = await grantMeter({
      accountId: body.accountId,
      meter: body.meter,
      amount: body.amount,
      source: "adjustment",
      restriction: "ai_only",
      idempotencyKey: `admin:${body.id}`,
      reason: body.reason,
      actor: actorId,
    });
    if (!result.ok) throw new HttpError(503, "Could not grant adjustment.");
  } else {
    const { data: grant, error: grantError } = await adminDb
      .from("meter_grants")
      .select("account_id,meter")
      .eq("id", body.grantId)
      .maybeSingle();
    if (grantError || !grant || grant.account_id !== body.accountId) {
      throw new HttpError(404, "Grant not found in this account.");
    }
    meter = String(grant.meter);
    const result = await clawbackMeter({
      accountId: body.accountId,
      grantId: body.grantId,
      amount: body.amount,
      idempotencyKey: `admin:${body.id}`,
      reason: `Admin ${actorId}: ${body.reason}`,
    });
    if (!result.ok) throw new HttpError(503, "Could not claw back adjustment.");
  }

  const { error } = await adminDb.from("billing_admin_adjustments").insert({
    id: body.id,
    account_id: body.accountId,
    actor_user_id: actorId,
    operation: body.operation,
    meter,
    amount: body.amount,
    grant_id: body.operation === "clawback" ? body.grantId : null,
    reason: body.reason,
  });
  if (error?.code === "23505") throw new HttpError(409, "Adjustment key was already used.");
  if (error) throw new HttpError(503, "Could not audit adjustment.");
  return { ok: true, replayed: false };
}

export function adjustBalance(actor: DeskActor, body: BillingAdjustment) {
  return audited(
    actor,
    {
      action: body.operation === "grant" ? "billing.credits_granted" : "billing.credits_removed",
      targetType: "billing_account",
      targetId: body.accountId,
      reason: body.reason,
      after:
        body.operation === "grant"
          ? { meter: body.meter, units: body.amount }
          : { grantId: body.grantId, units: body.amount },
    },
    () => applyAdjustment(actor.actorId, body),
  );
}

export type EnforcementChange = {
  id: string;
  accountId: string;
  mode: "off" | "shadow" | "on" | null;
  reason: string;
};

async function applyEnforcement(actorId: string, body: EnforcementChange) {
  const { data, error } = await adminDb.rpc("set_billing_enforcement_override", {
    p_action: body.id,
    p_account: body.accountId,
    p_actor: actorId,
    p_mode: body.mode,
    p_reason: body.reason,
  });
  if (error) {
    throw new HttpError(
      error.code === "23505" ? 409 : 503,
      "Could not change account enforcement.",
    );
  }
  invalidateBillingAccount(body.accountId);
  if (body.mode !== "on") return data;
  const { data: account, error: ownerError } = await adminDb
    .from("billing_accounts")
    .select("owner_user_id")
    .eq("id", body.accountId)
    .single();
  if (ownerError || !account) throw new HttpError(503, "Could not load account owner.");
  const capacity = await reconcileBillingCapacity({ ownerUserId: String(account.owner_user_id) });
  return { ...data, capacity };
}

export function setEnforcement(actor: DeskActor, body: EnforcementChange) {
  return audited(
    actor,
    {
      action: "billing.limits_changed",
      targetType: "billing_account",
      targetId: body.accountId,
      reason: body.reason,
      after: { mode: body.mode ?? "default" },
    },
    () => applyEnforcement(actor.actorId, body),
  );
}

export type DeskAction =
  | {
      op: "activate_plan";
      operationId: string;
      accountId: string;
      plan: "starter" | "growth" | "agency" | "scale";
      interval: "month" | "year";
      months: number;
      reason: string;
      reference?: string;
      requestId?: string;
    }
  | {
      op: "grant_pack";
      operationId: string;
      accountId: string;
      kind: "credit_pack" | "video_pack";
      key: string;
      reason: string;
      reference?: string;
      requestId?: string;
    }
  | { op: "end_plan"; operationId: string; accountId: string; reason: string }
  | { op: "decline_request"; requestId: string; note?: string };

/** The audit row for one desk action, from the request itself. */
function deskEntry(body: DeskAction): AuditedEntry {
  switch (body.op) {
    case "activate_plan":
      return {
        action: "billing.plan_activated",
        targetType: "billing_account",
        targetId: body.accountId,
        reason: body.reason,
        after: {
          plan: body.plan,
          interval: body.interval,
          months: body.months,
          reference: body.reference ?? null,
          requestId: body.requestId ?? null,
        },
      };
    case "grant_pack":
      return {
        action: "billing.pack_added",
        targetType: "billing_account",
        targetId: body.accountId,
        reason: body.reason,
        after: {
          pack: body.key,
          reference: body.reference ?? null,
          requestId: body.requestId ?? null,
        },
      };
    case "end_plan":
      return {
        action: "billing.plan_ended",
        targetType: "billing_account",
        targetId: body.accountId,
        reason: body.reason,
      };
    case "decline_request":
      return {
        action: "billing.request_declined",
        targetType: "purchase_request",
        targetId: body.requestId,
        reason: body.note,
      };
  }
}

export async function runDeskAction(actor: DeskActor, body: DeskAction) {
  const manual = await import("@/server/billing/manual.server");
  const result = await audited<Record<string, unknown>>(actor, deskEntry(body), async () => {
    switch (body.op) {
      case "activate_plan":
        return { ...(await manual.activateManualPlan({ ...body, actor: actor.actorId })) };
      case "grant_pack":
        return { ...(await manual.grantManualPack({ ...body, actor: actor.actorId })) };
      case "end_plan":
        return { ...(await manual.endManualPlan({ ...body, actor: actor.actorId })) };
      case "decline_request":
        await manual.declinePurchaseRequest({ ...body, actor: actor.actorId });
        return {};
    }
  });
  return { ok: true as const, ...result };
}
