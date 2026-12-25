import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CREDIT_ACTIONS,
  creditsFor,
  hasActivePlan,
  videoCreditsFor,
  videoFeatureFor,
  type CreditAction,
  type FeatureKey,
  type Meter,
  type UgcModelKey,
  type VideoResolution,
} from "@/lib/billing/catalog";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { runWithScope } from "@/server/request-context";
import { HttpError } from "@/server/http-error";
import { getEntitlements, type Entitlements } from "./entitlements.server";
import { BrandFrozenError, SpendNotAllowedError, UpgradeRequiredError } from "./errors";
import { captureMeter, holdMeter, releaseMeter } from "./meters.server";

const admin = supabaseAdmin as unknown as SupabaseClient;

export type MeteredAction =
  | CreditAction
  | "studio_video"
  | {
      video: {
        ugcKey: UgcModelKey;
        seconds: number;
        resolution: VideoResolution;
        providerCostUsd?: number;
      };
    };

export type MeteredCharge = {
  id: string | null;
  accountId: string;
  meter: Meter;
  amount: number;
  mode: "off" | "shadow" | "on";
  /** Charge less than the hold for partial success. The rest is released. */
  setCapturedAmount: (amount: number) => void;
};

export type MeteredResult<T> = { result: T; balance: number | null; chargeId: string | null };

/** A hold that remains open while a streamed response is consumed. */
export async function beginDeferredMetered(args: {
  workspaceId?: string;
  userId: string;
  role: "owner" | "admin" | "editor" | "viewer";
  actionName: string;
  meter: Meter;
  amount: number;
  feature?: FeatureKey | null;
  idempotencyKey: string;
  route?: string;
  expiresAt?: string;
}): Promise<{
  accountId: string;
  chargeId: string | null;
  holdId: string | null;
  shadowDecision: string;
  mode: "off" | "shadow" | "on";
  capture: (amount?: number) => Promise<void>;
  release: () => Promise<void>;
}> {
  if (!Number.isSafeInteger(args.amount) || args.amount < 0 || !args.idempotencyKey.trim()) {
    throw new HttpError(400, "Invalid deferred charge.");
  }
  const entitlements = await getEntitlements(args);
  // Workspace permissions apply even during billing maintenance/shadow mode.
  if (entitlements.role === "viewer") throw new SpendNotAllowedError();
  const mode = entitlements.enforcement;
  const feature = args.feature ?? null;
  if (args.amount === 0) {
    // Included in the plan: nothing is held, but the plan still has to allow it.
    if (mode === "on") assertIncluded(entitlements, feature);
    const noop = async () => {};
    return {
      accountId: entitlements.accountId,
      chargeId: null,
      holdId: null,
      shadowDecision: "included",
      mode,
      capture: noop,
      release: noop,
    };
  }
  const would = decision(entitlements, feature, args.meter, args.amount);
  const shadowArgs = {
    entitlements,
    workspaceId: args.workspaceId,
    action: args.actionName,
    meter: args.meter,
    amount: args.amount,
  };
  if (mode === "shadow" && would.code !== "would_charge") {
    await logShadow({ ...shadowArgs, code: would.code, reason: would.reason });
  }
  if (mode === "on") {
    if (entitlements.frozen) throw new BrandFrozenError();
    if (feature && !entitlements.features[feature].allowed) {
      throw new UpgradeRequiredError({
        feature,
        requiredPlan: entitlements.features[feature].requiredPlan,
        currentPlan: entitlements.entitledPlan,
      });
    }
  }
  const key = `${args.userId}:${args.actionName}:${args.idempotencyKey}`;
  const held =
    mode === "on"
      ? await holdMeter({
          accountId: entitlements.accountId,
          workspaceId: args.workspaceId,
          userId: args.userId,
          action: args.actionName,
          meter: args.meter,
          amount: args.amount,
          idempotencyKey: key,
          expiresAt: args.expiresAt,
        })
      : null;
  if (held?.replayed && ["released", "expired"].includes(held.state ?? ""))
    throw new HttpError(
      410,
      "The previous request stopped and its reservation was returned. Try again to start a new request.",
    );
  if (held?.replayed) throw new HttpError(409, "This action is already running or completed.");
  const chargeId = held?.id ? crypto.randomUUID() : null;
  let settled = false;
  let captureStarted = false;
  let inFlight: Promise<void> | null = null;
  const settle = (kind: "capture" | "release", run: () => Promise<void>): Promise<void> => {
    if (settled) return Promise.resolve();
    if (inFlight) return inFlight;
    // A capture with an ambiguous response may already have charged. A client
    // cancellation must never undo it; the same capture key remains retryable.
    if (kind === "release" && captureStarted) return Promise.resolve();
    if (kind === "capture") captureStarted = true;
    inFlight = run()
      .then(() => {
        settled = true;
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  };
  const release = () =>
    settle("release", async () => {
      if (held?.id)
        await releaseMeter({
          accountId: entitlements.accountId,
          holdId: held.id,
          idempotencyKey: `${key}:failed`,
          reason: "Stream failed or was cancelled",
        });
    });
  return {
    accountId: entitlements.accountId,
    chargeId,
    holdId: held?.id ?? null,
    shadowDecision: would.code,
    mode,
    async capture(amount = args.amount) {
      if (settled) return;
      if (!Number.isSafeInteger(amount) || amount < 0 || amount > args.amount) {
        throw new HttpError(400, "Invalid captured amount.");
      }
      if (amount === 0) return release();
      return settle("capture", async () => {
        if (held?.id) {
          await captureMeter({
            accountId: entitlements.accountId,
            holdId: held.id,
            amount,
            idempotencyKey: key,
            route: args.route,
            chargeId: chargeId ?? undefined,
          });
          lowBalanceSoon(entitlements.accountId);
        } else if (mode === "shadow" && would.code === "would_charge") {
          await logShadow({ ...shadowArgs, amount, code: "would_charge", reason: null });
        }
      });
    },
    release,
  };
}

function price(
  action: MeteredAction,
  quantity: number,
): {
  actionName: string;
  meter: Meter;
  amount: number;
  feature: FeatureKey | null;
} {
  if (action === "studio_video") {
    // `quantity` is the number of DEFAULT_VIDEO_DURATION (10 s) blocks.
    return {
      actionName: action,
      meter: "credits",
      amount: videoCreditsFor("standard", 10 * quantity, "720p"),
      feature: "ugc",
    };
  }
  if (typeof action === "string") {
    return {
      actionName: action,
      meter: "credits",
      amount: creditsFor(action, quantity),
      feature: CREDIT_ACTIONS[action].feature,
    };
  }
  const video = action.video;
  return {
    actionName: `video_${video.ugcKey}`,
    meter: "credits",
    amount:
      videoCreditsFor(video.ugcKey, video.seconds, video.resolution, video.providerCostUsd) *
      quantity,
    feature: videoFeatureFor(video.ugcKey, video.resolution),
  };
}

/**
 * An included (zero-credit) action still needs an active plan, an unfrozen
 * brand and the feature. There is no Free plan: with no plan nothing runs.
 */
function assertIncluded(entitlements: Entitlements, feature: FeatureKey | null): void {
  if (entitlements.frozen) throw new BrandFrozenError();
  if (!hasActivePlan(entitlements.entitledPlan)) {
    throw new UpgradeRequiredError({
      feature: feature ?? "studio",
      requiredPlan: "starter",
      currentPlan: entitlements.entitledPlan,
    });
  }
  if (feature && !entitlements.features[feature].allowed) {
    throw new UpgradeRequiredError({
      feature,
      requiredPlan: entitlements.features[feature].requiredPlan,
      currentPlan: entitlements.entitledPlan,
    });
  }
}

function decision(
  entitlements: Entitlements,
  feature: FeatureKey | null,
  meter: Meter,
  amount: number,
) {
  if (entitlements.frozen) return { code: "brand_frozen", reason: "Brand is frozen" };
  if (entitlements.role === "viewer")
    return { code: "spend_not_allowed", reason: "Viewer cannot spend" };
  if (feature && !entitlements.features[feature].allowed) {
    return {
      code: "upgrade_required",
      reason: `Requires ${entitlements.features[feature].requiredPlan}`,
    };
  }
  if (entitlements.meters[meter].available < amount) {
    return { code: "insufficient_balance", reason: "Balance is too low" };
  }
  return { code: "would_charge", reason: null };
}

async function logShadow(args: {
  entitlements: Entitlements;
  workspaceId?: string;
  action: string;
  meter: Meter;
  amount: number;
  code: string;
  reason: string | null;
}): Promise<void> {
  const { error } = await admin.from("billing_shadow_events").insert({
    account_id: args.entitlements.accountId,
    workspace_id: args.workspaceId,
    action: args.action,
    meter: args.meter,
    amount: args.amount,
    decision: args.code,
    reason: args.reason,
  });
  if (error) console.error("[billing] shadow event failed", error.code);
}

/** Waits before the second and third try at recording a finished charge. */
const SETTLE_RETRY_MS = [200, 800];

/**
 * Settle a hold after the work is done. Every try uses the same key, which the
 * database replays, so a lost answer can't charge twice. A 409 is a definite
 * refusal and is not repeated.
 */
async function settleWithRetry<T>(settle: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await settle();
    } catch (cause) {
      const refused = cause instanceof HttpError && cause.status < 500;
      if (refused || attempt >= SETTLE_RETRY_MS.length) throw cause;
      await new Promise((resolve) => setTimeout(resolve, SETTLE_RETRY_MS[attempt]));
    }
  }
}

/**
 * The work is done but its charge could not be confirmed. Log it and leave a
 * row for staff. The hold is not touched: if the capture landed it stays
 * charged, otherwise the expiry sweep returns it.
 */
async function flagUnsettled(args: {
  accountId: string;
  workspaceId?: string;
  action: string;
  meter: Meter;
  amount: number;
  holdId: string;
  key: string;
  cause: unknown;
}): Promise<void> {
  console.error("[billing] finished work left unsettled", {
    accountId: args.accountId,
    holdId: args.holdId,
    action: args.action,
    amount: args.amount,
    cause: args.cause instanceof Error ? args.cause.message : String(args.cause),
  });
  try {
    const { error } = await admin.from("billing_shadow_events").insert({
      account_id: args.accountId,
      workspace_id: args.workspaceId,
      action: args.action,
      meter: args.meter,
      amount: args.amount,
      decision: "capture_unsettled",
      reason: `Hold ${args.holdId}`,
      idempotency_key: `unsettled:${args.key}`,
    });
    if (error && error.code !== "23505")
      console.error("[billing] unsettled charge not flagged", args.holdId, error.code);
  } catch (cause) {
    console.error("[billing] unsettled charge not flagged", args.holdId, cause);
  }
}

/** The caller must verify workspace membership before calling this function. */
export async function runMetered<T>(
  args: {
    workspaceId?: string;
    userId: string;
    role: "owner" | "admin" | "editor" | "viewer";
    action: MeteredAction;
    quantity?: number;
    idempotencyKey: string;
    route?: string;
  },
  run: (charge: MeteredCharge) => Promise<T>,
): Promise<MeteredResult<T>> {
  const quantity = args.quantity ?? 1;
  if (!Number.isSafeInteger(quantity) || quantity < 1 || !args.idempotencyKey.trim()) {
    throw new HttpError(400, "Invalid charge quantity or idempotency key.");
  }
  const priced = price(args.action, quantity);
  if (!Number.isSafeInteger(priced.amount) || priced.amount < 0) {
    throw new HttpError(400, "Invalid charge amount.");
  }
  const entitlements = await getEntitlements({
    workspaceId: args.workspaceId,
    userId: args.userId,
    role: args.role,
  });
  const mode = entitlements.enforcement;
  if (entitlements.role === "viewer") throw new SpendNotAllowedError();
  if (priced.amount === 0) {
    if (mode === "on") assertIncluded(entitlements, priced.feature);
    const charge: MeteredCharge = {
      id: null,
      accountId: entitlements.accountId,
      meter: priced.meter,
      amount: 0,
      mode,
      setCapturedAmount() {},
    };
    const result = await runWithScope({ billingAccountId: entitlements.accountId }, () =>
      run(charge),
    );
    return { result, balance: null, chargeId: null };
  }
  const would = decision(entitlements, priced.feature, priced.meter, priced.amount);
  if (mode === "shadow" && would.code !== "would_charge") {
    await logShadow({
      entitlements,
      workspaceId: args.workspaceId,
      action: priced.actionName,
      meter: priced.meter,
      amount: priced.amount,
      code: would.code,
      reason: would.reason,
    });
  }
  if (mode === "on") {
    if (entitlements.frozen) throw new BrandFrozenError();
    if (priced.feature && !entitlements.features[priced.feature].allowed) {
      throw new UpgradeRequiredError({
        feature: priced.feature,
        requiredPlan: entitlements.features[priced.feature].requiredPlan,
        currentPlan: entitlements.entitledPlan,
      });
    }
  }

  const key = `${args.userId}:${priced.actionName}:${args.idempotencyKey}`;
  const chargeId = mode === "on" ? crypto.randomUUID() : null;
  const held =
    mode === "on"
      ? await holdMeter({
          accountId: entitlements.accountId,
          workspaceId: args.workspaceId,
          userId: args.userId,
          action: priced.actionName,
          meter: priced.meter,
          amount: priced.amount,
          idempotencyKey: key,
        })
      : null;
  // A replay is never permission to run the provider again. Even a still-held
  // action may already be running in another request or worker.
  if (held?.replayed && held.id) {
    const { data, error } = await admin
      .from("meter_holds")
      .select("amount,action,user_id,workspace_id")
      .eq("id", held.id)
      .single();
    if (
      error ||
      !data ||
      Number(data.amount) !== priced.amount ||
      data.action !== priced.actionName ||
      data.user_id !== args.userId ||
      (data.workspace_id ?? null) !== (args.workspaceId ?? null)
    ) {
      throw new HttpError(409, "This request key was already used for a different action.");
    }
  }
  if (held?.replayed) {
    throw new HttpError(
      409,
      "This action is already running or completed. Refresh to see its status.",
    );
  }
  let capturedAmount = priced.amount;
  const charge: MeteredCharge = {
    id: chargeId,
    accountId: entitlements.accountId,
    meter: priced.meter,
    amount: priced.amount,
    mode,
    setCapturedAmount(amount) {
      if (!Number.isSafeInteger(amount) || amount < 0 || amount > priced.amount) {
        throw new HttpError(400, "Invalid captured amount.");
      }
      capturedAmount = amount;
    },
  };
  let result: T;
  try {
    result = await runWithScope(
      { billingAccountId: entitlements.accountId, billingChargeId: chargeId ?? undefined },
      () => run(charge),
    );
  } catch (error) {
    if (held?.id) {
      try {
        await releaseMeter({
          accountId: entitlements.accountId,
          holdId: held.id,
          idempotencyKey: `${key}:failed`,
          reason: "Action failed",
        });
      } catch (releaseError) {
        console.error("[billing] hold release failed", releaseError);
      }
    }
    throw error;
  }
  if (mode === "shadow" && would.code === "would_charge" && capturedAmount > 0) {
    await logShadow({
      entitlements,
      workspaceId: args.workspaceId,
      action: priced.actionName,
      meter: priced.meter,
      amount: capturedAmount,
      code: "would_charge",
      reason: null,
    });
  }
  const holdId = held?.id;
  if (!holdId) return { result, balance: null, chargeId: null };
  // From here the work exists, so the person always gets it: a settlement that
  // can't be confirmed is flagged, never thrown (a new click would pay again).
  if (capturedAmount === 0) {
    try {
      const released = await settleWithRetry(() =>
        releaseMeter({
          accountId: entitlements.accountId,
          holdId,
          idempotencyKey: `${key}:zero`,
          reason: "No successful work",
        }),
      );
      return { result, balance: Number(released.available ?? 0), chargeId: null };
    } catch (cause) {
      // Nothing is owed: the expiry sweep returns the hold.
      console.error("[billing] unused hold not released", holdId, cause);
      return { result, balance: null, chargeId: null };
    }
  }
  // An ambiguous capture response is retried with this stable key.
  // Releasing here could undo a successful provider job.
  try {
    const captured = await settleWithRetry(() =>
      captureMeter({
        accountId: entitlements.accountId,
        holdId,
        amount: capturedAmount,
        idempotencyKey: key,
        route: args.route,
        chargeId: chargeId ?? undefined,
      }),
    );
    lowBalanceSoon(entitlements.accountId);
    return { result, balance: Number(captured.available ?? 0), chargeId };
  } catch (cause) {
    await flagUnsettled({
      accountId: entitlements.accountId,
      workspaceId: args.workspaceId,
      action: priced.actionName,
      meter: priced.meter,
      amount: capturedAmount,
      holdId,
      key,
      cause,
    });
    return { result, balance: null, chargeId: null };
  }
}

/** Tell the owner once when a balance runs low (never blocks the response). */
function lowBalanceSoon(accountId: string): void {
  void import("./notify.server")
    .then(({ checkLowBalance }) => checkLowBalance(accountId))
    .catch((cause) => console.error("[billing] low balance check failed", cause));
}
