// The UGC render state machine. Store- and provider-agnostic; tested against
// store.memory.ts with a fake provider.
//
//   queued ──submit──▶ processing ──provider success──▶ persisting ──stored──▶ succeeded
//     │  (transient error: stay, back off)   │                  │ (retry, then give up)
//     └──────────── failed / cancelled ◀─────┴── provider failure / timeout ◀──┘
//
// Allowance: the render's reservation is CAPTURED (usage recorded, once) only
// after the video is in Mellox storage, and RELEASED on every failure path.
// Every status change is compare-and-set, so the callback, the cron hook,
// after() and status reads can all advance the same render concurrently
// without double-submitting, double-storing or double-charging.
import "server-only";
import {
  isKnownUgcModelKey,
  resolveUgcModel,
  type UgcAspectRatio,
  type UgcResolution,
} from "@/lib/ugc/models";
import { ACTIVE_RENDER_STATUSES, type RenderStatus } from "@/lib/ugc/schemas";
import type { HookCue } from "@/lib/ugc/hook-text";
import { log as defaultLog } from "@/server/observability/logger";
import { withWorkflow } from "@/server/request-context";
import type { SubmitResult, VideoProvider, VideoRenderRequest } from "./providers/types";
import type { RenderPatch, RenderRow, UgcRenderStore } from "./store";

export const MAX_SUBMIT_ATTEMPTS = 4;
export const MAX_PERSIST_ATTEMPTS = 5;
export const LEASE_SECONDS = 120;
/** Reference image links must outlive a slow provider queue. */
const IMAGE_URL_TTL_SECONDS = 6 * 60 * 60;

export type EngineDeps = {
  visualContext?: (
    row: RenderRow,
  ) => Promise<{ rules: string; urls: string[]; snapshot: unknown } | null>;
  store: UgcRenderStore;
  provider: VideoProvider;
  now?: () => number;
  /**
   * The provider's completion callback for this render. When it names the
   * render (signed), a task whose create call timed out can still be found
   * by its callback (`adopt`) instead of paying for a second render.
   */
  callbackUrl?: (row: RenderRow) => string | undefined;
  onTerminal?: (row: RenderRow) => Promise<void>;
  log?: Pick<typeof defaultLog, "info" | "warn" | "error">;
  /**
   * Draws the render's hook text (`settings.hookText.cues`) on the finished
   * video and returns it as a data URL. Absent, or failing: the clean video is
   * kept, never the render.
   */
  drawHookText?: (
    video: { videoUrl: string; dataUrl?: string; provider: string },
    cues: HookCue[],
    row: RenderRow,
  ) => Promise<string | null>;
};

/** The hook text cues a render stored at start, or none. */
export function storedHookCues(settings: Record<string, unknown>): HookCue[] {
  const hookText = settings.hookText as { cues?: unknown } | undefined;
  if (!Array.isArray(hookText?.cues)) return [];
  return hookText.cues.filter(
    (c): c is HookCue =>
      !!c &&
      typeof (c as HookCue).text === "string" &&
      typeof (c as HookCue).start === "number" &&
      typeof (c as HookCue).end === "number",
  );
}

/** What a format render stored for its clips: beat boundaries, and whether clips chain. */
function clipShape(row: RenderRow): {
  cutAt?: number[];
  chain?: { workspaceId: string; key: string };
} {
  const cutAt = Array.isArray(row.settings.cutAt)
    ? (row.settings.cutAt as unknown[]).filter((n): n is number => typeof n === "number")
    : [];
  return {
    ...(cutAt.length ? { cutAt } : {}),
    ...(row.settings.join === "chain"
      ? { chain: { workspaceId: row.workspace_id, key: `ugc:${row.id}` } }
      : {}),
  };
}

const iso = (ms: number) => new Date(ms).toISOString();

/**
 * A create call that timed out or lost its connection may have been accepted
 * (and billed) by the provider. While its callback can still name the render,
 * wait this long for it before submitting again: a render takes minutes, and
 * a second submission is a second paid video.
 */
export const UNKNOWN_SUBMIT_GRACE_MS = 8 * 60_000;
export const SUBMIT_UNKNOWN = "submit_unknown";

export function pollDelayMs(submittedAt: string | null, now: number): number {
  const elapsed = submittedAt ? now - Date.parse(submittedAt) : 0;
  return elapsed < 2 * 60_000 ? 10_000 : elapsed < 10 * 60_000 ? 20_000 : 45_000;
}

export function createRenderEngine(deps: EngineDeps) {
  const { store, provider } = deps;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? defaultLog;

  async function fail(row: RenderRow, code: string, message: string): Promise<RenderRow> {
    const failed = await store.transition(row.id, ACTIVE_RENDER_STATUSES, {
      status: "failed",
      error_code: code,
      error_message: message.slice(0, 1000),
      completed_at: iso(now()),
      lease_until: null,
    });
    if (!failed) return (await store.getRender(row.id)) ?? row;
    if (failed.reservation_id) await store.release(failed.reservation_id, code);
    log.warn("ugc.render.failed", { renderId: row.id, code, model: row.model_key });
    return failed;
  }

  async function submit(row: RenderRow): Promise<RenderRow> {
    if (!isKnownUgcModelKey(row.model_key))
      return fail(row, "model_unavailable", "This model is no longer available.");
    // A legacy key resolves to its current equivalent; the provider adapts it.
    const model = resolveUgcModel(
      row.model_key,
      row.provider === "openrouter" ? "openrouter" : "kie",
    );
    if (row.submit_attempts >= MAX_SUBMIT_ATTEMPTS) {
      return fail(
        row,
        row.error_code ?? "submit_failed",
        row.error_message ?? "The video provider stayed unavailable. Your allowance was returned.",
      );
    }
    const current =
      row.status === "queued"
        ? await store.transition(row.id, ["queued"], { status: "submitting" })
        : row;
    if (!current || current.status !== "submitting") return (await store.getRender(row.id)) ?? row;

    let imageUrls: string[] = [];
    if (current.reference_asset_ids.length) {
      imageUrls = await store.signImageAssets(
        current.workspace_id,
        current.reference_asset_ids,
        IMAGE_URL_TTL_SECONDS,
      );
      if (!imageUrls.length) {
        return fail(
          current,
          "reference_missing",
          "The product photos for this render are no longer available. Upload them again.",
        );
      }
    }

    let visual: Awaited<ReturnType<NonNullable<EngineDeps["visualContext"]>>> = null;
    const frozenWithoutProfile =
      current.provider_meta.visualTasteResolved === true && !current.provider_meta.visualTaste;
    const legacyRetry = current.submit_attempts > 0 && !current.provider_meta.visualTaste;
    if (!frozenWithoutProfile && !legacyRetry) {
      try {
        visual = (await deps.visualContext?.(current)) ?? null;
      } catch (error) {
        log.warn("ugc.visual_context.unavailable", { renderId: current.id, error });
      }
    }
    if (deps.visualContext && current.provider_meta.visualTasteResolved !== true) {
      const frozen = await store.transition(current.id, ["submitting"], {
        provider_meta: {
          ...current.provider_meta,
          visualTaste: visual?.snapshot ?? null,
          visualTasteResolved: true,
        },
      });
      if (!frozen) return (await store.getRender(current.id)) ?? current;
      current.provider_meta = frozen.provider_meta;
    }
    const images = visual ? [...new Set([...imageUrls, ...visual.urls])] : imageUrls;
    const callbackUrl = deps.callbackUrl?.(current);
    if (callbackUrl) {
      // Stored before the call: if this process dies during it, the render waits
      // for its callback like any create with an unknown outcome, instead of
      // being sent (and paid for) again when the lease ends. Every answer below
      // overwrites it, counting this attempt once.
      const latest = await store.getRender(current.id);
      if (latest?.status !== "submitting" || latest.submit_attempts !== current.submit_attempts)
        return latest ?? current;
      const marked = await store.transition(current.id, ["submitting"], {
        submit_attempts: current.submit_attempts + 1,
        error_code: SUBMIT_UNKNOWN,
        error_message:
          "The video provider never confirmed this video. Your allowance was returned.",
        next_attempt_at: iso(now() + UNKNOWN_SUBMIT_GRACE_MS),
      });
      if (!marked) return (await store.getRender(current.id)) ?? current;
    }
    const request: VideoRenderRequest = {
      model,
      prompt: [current.prompt, visual?.rules].filter(Boolean).join("\n\n"),
      durationSec: current.duration_sec,
      aspectRatio: current.aspect_ratio as UgcAspectRatio,
      resolution: current.resolution as UgcResolution,
      audio: current.audio,
      imageUrls: images,
      // Legacy requests retain their provider's existing reference/fallback limits.
      ...(visual?.urls.length ? { requireReferences: true, requiredReferenceCount: 1 } : {}),
      // The brand's style references come after the person's own photos.
      styleReferenceCount: images.length - imageUrls.length,
      callbackUrl,
      // A format's long video joins its clips on beat boundaries, or chains one take.
      ...clipShape(current),
    };
    let result: SubmitResult;
    try {
      result = await provider.submit(request);
    } catch (error) {
      if (!callbackUrl) throw error;
      // The call broke off part way: whether it was accepted is unknown.
      result = {
        ok: false,
        code: "provider_error",
        message: error instanceof Error ? error.message : String(error),
        retryable: true,
      };
    }
    const t = now();
    if (result.ok) {
      const processing = await store.transition(current.id, ["submitting"], {
        status: "processing",
        // Recorded so checks, webhooks, refunds and metering reach the provider that took it.
        provider: result.provider,
        provider_model: result.providerModel,
        provider_task_id: result.taskId,
        provider_state: "waiting",
        provider_meta: { ...current.provider_meta, request: result.request },
        submitted_at: iso(t),
        submit_attempts: current.submit_attempts + 1,
        error_code: null,
        error_message: null,
        next_attempt_at: iso(t + pollDelayMs(iso(t), t)),
        lease_until: null,
      });
      log.info("ugc.render.submitted", {
        renderId: current.id,
        taskId: result.taskId,
        model: model.key,
      });
      return processing ?? (await store.getRender(current.id)) ?? current;
    }
    if (!result.retryable) return fail(current, result.code, result.message);
    const attempts = current.submit_attempts + 1;
    // Unknown outcome with a callback that names this render: the provider may
    // be making it already. Wait for its callback (adopt) before paying again.
    const unknown = !result.definite && Boolean(callbackUrl);
    if (attempts >= MAX_SUBMIT_ATTEMPTS && !unknown) {
      return fail(current, result.code, `${result.message} Your allowance was returned.`);
    }
    if (unknown) {
      log.warn("ugc.render.submit_unknown", { renderId: current.id, code: result.code });
      if (attempts >= MAX_SUBMIT_ATTEMPTS) {
        // Last chance: wait for the callback, then fail (and refund) rather than submit again.
        return (
          (await store.transition(current.id, ["submitting"], {
            submit_attempts: MAX_SUBMIT_ATTEMPTS,
            error_code: SUBMIT_UNKNOWN,
            error_message: result.message,
            next_attempt_at: iso(t + UNKNOWN_SUBMIT_GRACE_MS),
            lease_until: null,
          })) ?? current
        );
      }
    }
    return (
      (await store.transition(current.id, ["submitting"], {
        submit_attempts: attempts,
        error_code: unknown ? SUBMIT_UNKNOWN : result.code,
        error_message: result.message,
        next_attempt_at: iso(
          t + (unknown ? UNKNOWN_SUBMIT_GRACE_MS : 30_000 * 2 ** (attempts - 1)),
        ),
        lease_until: null,
      })) ?? current
    );
  }

  async function check(row: RenderRow): Promise<RenderRow> {
    const t = now();
    if (!row.provider_task_id)
      return fail(row, "missing_task", "The render lost its provider task.");
    let result;
    try {
      result = await provider.check(row.provider_task_id, row.provider);
    } catch (error) {
      log.warn("ugc.render.check_error", {
        renderId: row.id,
        message: error instanceof Error ? error.message : String(error),
      });
      return (
        (await store.transition(row.id, ["processing"], {
          next_attempt_at: iso(t + 30_000),
          lease_until: null,
        })) ?? row
      );
    }
    if (result.state === "pending") {
      return (
        (await store.transition(row.id, ["processing"], {
          provider_state: result.providerState,
          next_attempt_at: iso(t + pollDelayMs(row.submitted_at, t)),
          lease_until: null,
        })) ?? row
      );
    }
    if (result.state === "failed") {
      const failed = await store.transition(row.id, ["processing"], {
        provider_state: result.providerState,
        provider_meta: { ...row.provider_meta, result: result.meta },
      });
      // The provider's task has ended, so submitting again can never run the
      // same render twice. Only an outage-type failure is retried, never a
      // refusal, and within the same submission allowance as submit errors.
      if (failed && result.retryable && row.submit_attempts < MAX_SUBMIT_ATTEMPTS) {
        log.warn("ugc.render.resubmit", {
          renderId: row.id,
          code: result.code,
          attempt: row.submit_attempts,
        });
        return (
          (await store.transition(row.id, ["processing"], {
            status: "submitting",
            provider_task_id: null,
            submitted_at: null,
            error_code: result.code,
            error_message: result.message,
            next_attempt_at: iso(t + 30_000 * 2 ** Math.max(0, row.submit_attempts - 1)),
            lease_until: null,
          })) ?? row
        );
      }
      return fail(row, result.code, result.message);
    }
    const persisting = await store.transition(row.id, ["processing"], {
      status: "persisting",
      provider_state: result.providerState,
      actual_cost_usd: result.costUsd,
      provider_meta: {
        ...row.provider_meta,
        result: result.meta,
        videoUrl: result.videoUrl,
        thumbnailUrl: result.thumbnailUrl ?? null,
      },
    });
    if (!persisting) return (await store.getRender(row.id)) ?? row;
    return persist(persisting);
  }

  async function persist(row: RenderRow): Promise<RenderRow> {
    const videoUrl =
      typeof row.provider_meta.videoUrl === "string" ? row.provider_meta.videoUrl : null;
    if (!videoUrl) return fail(row, "no_result", "The provider finished without a video.");
    const persistAttempts = Number(row.provider_meta.persistAttempts ?? 0) + 1;
    const script = row.script as { hook?: string; postCaption?: string };
    // A provider whose file URL needs its API key hands over the bytes instead.
    let dataUrl: string | undefined;
    try {
      dataUrl = (await provider.download?.(videoUrl, row.provider))?.dataUrl;
    } catch (error) {
      log.warn("ugc.render.download_failed", {
        renderId: row.id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
    // Hook text is drawn by code on the finished video; a failure keeps the clean one.
    const cues = storedHookCues(row.settings);
    if (cues.length && deps.drawHookText) {
      try {
        const drawn = await deps.drawHookText(
          { videoUrl, dataUrl, provider: row.provider },
          cues,
          row,
        );
        if (drawn) dataUrl = drawn;
      } catch (error) {
        log.warn("ugc.hook_text.failed", {
          renderId: row.id,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
    const stored = await store.persistVideo({
      row,
      sourceUrl: videoUrl,
      dataUrl,
      idempotencyKey: `ugc:${row.id}:${row.provider_task_id}`,
      metadata: {
        source: "ugc",
        studio_type: "video",
        project_id: row.project_id,
        render_id: row.id,
        model: row.model_key,
        duration: row.duration_sec,
        aspect_ratio: row.aspect_ratio,
        resolution: row.resolution,
        hook: script.hook ?? null,
        caption: script.postCaption ?? null,
      },
    });
    const t = now();
    if (!stored.ok) {
      log.warn("ugc.render.persist_failed", {
        renderId: row.id,
        attempt: persistAttempts,
        message: stored.message,
      });
      if (persistAttempts >= MAX_PERSIST_ATTEMPTS) {
        return fail(
          row,
          "persist_failed",
          "The video was made but couldn't be saved. Your allowance was returned.",
        );
      }
      return (
        (await store.transition(row.id, ["persisting"], {
          provider_meta: { ...row.provider_meta, persistAttempts },
          next_attempt_at: iso(t + 60_000 * persistAttempts),
          lease_until: null,
        })) ?? row
      );
    }
    if (row.reservation_id) {
      const latency = row.submitted_at ? t - Date.parse(row.submitted_at) : null;
      await store.capture(row.reservation_id, row.actual_cost_usd, latency);
    }
    const done = await store.transition(row.id, ["persisting"], {
      status: "succeeded",
      asset_id: stored.assetId,
      completed_at: iso(t),
      error_code: null,
      error_message: null,
      lease_until: null,
    });
    log.info("ugc.render.succeeded", {
      renderId: row.id,
      assetId: stored.assetId,
      costUsd: row.actual_cost_usd,
    });
    return done ?? (await store.getRender(row.id)) ?? row;
  }

  /** Advance one leased render by one step. */
  /**
   * A verified provider callback for a task no render knows, naming a render
   * whose create call had an unknown outcome: that task is this render's. It
   * is attached and checked like any other (the engine re-reads the task from
   * the provider), so nothing is paid twice. Anything else is ignored.
   */
  async function adopt(
    renderId: string,
    taskId: string,
    providerId = "kie",
  ): Promise<RenderRow | null> {
    const row = await store.getRender(renderId);
    if (!row || row.status !== "submitting" || row.provider_task_id) return null;
    if (row.error_code !== SUBMIT_UNKNOWN) return null;
    if (!isKnownUgcModelKey(row.model_key)) return null;
    const model = resolveUgcModel(row.model_key, "kie");
    const t = now();
    const adopted = await store.transition(row.id, ["submitting"], {
      status: "processing",
      provider: providerId,
      provider_model: model.providerModel,
      provider_task_id: taskId,
      provider_state: "waiting",
      provider_meta: { ...row.provider_meta, adopted: true },
      submitted_at: row.submitted_at ?? iso(t),
      error_code: null,
      error_message: null,
      next_attempt_at: iso(t),
      lease_until: null,
    });
    if (adopted) log.info("ugc.render.adopted", { renderId: row.id, taskId });
    return adopted;
  }

  /** Every provider call while a render advances is metered against that render. */
  function advance(row: RenderRow): Promise<RenderRow> {
    return withWorkflow(
      { kind: "ugc_render", id: row.id, stage: row.status, workspaceId: row.workspace_id },
      () => advanceRow(row),
    );
  }

  async function advanceRow(row: RenderRow): Promise<RenderRow> {
    try {
      switch (row.status) {
        case "queued":
        case "submitting":
          return await submit(row);
        case "processing":
          return await check(row);
        case "persisting":
          return await persist(row);
        default:
          return row;
      }
    } catch (error) {
      log.error("ugc.render.advance_error", {
        renderId: row.id,
        status: row.status,
        message: error instanceof Error ? error.message : String(error),
      });
      // Leave it for the next worker, a little later.
      return (
        (await store.transition(row.id, [row.status], {
          next_attempt_at: iso(now() + 60_000),
          lease_until: null,
        })) ?? row
      );
    }
  }

  /** Claim due renders and advance each, within a time budget. */
  async function runDue(opts: { worker: string; budgetMs: number; max: number; id?: string }) {
    const started = now();
    const out = { advanced: 0, succeeded: 0, failed: 0, swept: 0 };
    if (!opts.id) out.swept = await store.sweepExpiredReservations();
    while (now() - started < opts.budgetMs) {
      const rows = await store.claim(
        opts.worker,
        opts.id ? 1 : Math.min(opts.max, 5),
        LEASE_SECONDS,
        opts.id,
      );
      if (!rows.length) break;
      for (const row of rows) {
        const next = await advance(row);
        if (
          next.status === "succeeded" ||
          next.status === "failed" ||
          next.status === "cancelled"
        ) {
          await deps.onTerminal?.(next);
        }
        out.advanced++;
        if (next.status === "succeeded") out.succeeded++;
        if (next.status === "failed") out.failed++;
      }
      if (opts.id || out.advanced >= opts.max) break;
    }
    return out;
  }

  /** Cancel before the provider starts working. Rendering tasks can't be stopped at Kie. */
  async function cancel(row: RenderRow): Promise<{ ok: boolean; row: RenderRow }> {
    const cancelled = await store.transition(row.id, ["queued", "submitting"] as RenderStatus[], {
      status: "cancelled",
      error_code: "cancelled",
      error_message: "Cancelled before rendering started.",
      completed_at: iso(now()),
      lease_until: null,
    });
    if (!cancelled) return { ok: false, row: (await store.getRender(row.id)) ?? row };
    if (cancelled.reservation_id) await store.release(cancelled.reservation_id, "cancelled");
    await deps.onTerminal?.(cancelled);
    return { ok: true, row: cancelled };
  }

  return { advance, adopt, runDue, cancel, fail };
}

export type RenderEngine = ReturnType<typeof createRenderEngine>;
export type { RenderPatch };
