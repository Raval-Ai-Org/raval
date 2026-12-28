// Kie.ai implementation of VideoProvider. TEMPORARY — KIE is being dropped;
// deleting this file (plus kie-gateway.server.ts, the KIE webhook route and
// the KIE_* env vars) removes it. Builds the exact Market API input for each
// registry family (request shapes confirmed against docs.kie.ai, see
// src/lib/ugc/models.ts) and maps Kie's task records and errors to
// provider-neutral results. All HTTP goes through src/lib/kie-gateway.server.ts.
import "server-only";
import { createKieTask, getKieTask, KieGatewayError, pickVideoUrl } from "@/lib/kie-gateway.server";
import { KIE_MUSE_MODEL, providerSpec, type UgcModel } from "@/lib/ugc/models";
import { fitVideoPrompt } from "@/lib/ugc/prompt-fit";
import { checkVideoResult } from "@/lib/ugc/quality";
import { log } from "@/server/observability/logger";
import { kieUsdPerCredit } from "../models.server";
import { renderFailure } from "./failure";
import type {
  ProviderCheck,
  ProviderFailure,
  SubmitResult,
  VideoProvider,
  VideoRenderRequest,
} from "./types";

const RETRYABLE_CATEGORIES = new Set(["rate_limit", "provider", "network", "timeout"]);

export function kieGenerationType(model: UgcModel, imageCount: number, firstFrame = false): string {
  if (model.family === "seedance") return imageCount > 0 ? "REFERENCE_IMAGES" : "TEXT";
  // Gemini Omni and Wan open on an exact frame when asked, else take references.
  if (
    firstFrame &&
    imageCount > 0 &&
    (model.family === "gemini" ||
      model.family === "wan" ||
      providerSpec(model, "kie")?.standIn?.exactFrame)
  )
    return "FIRST_AND_LAST_FRAMES_2_VIDEO";
  if (imageCount === 0 || !model.images) return "TEXT_2_VIDEO";
  // Veo opens on the exact picture (and may settle on a last one) when asked.
  if (firstFrame && model.family === "veo") return "FIRST_AND_LAST_FRAMES_2_VIDEO";
  return model.images.mode === "references" ? "REFERENCE_2_VIDEO" : "FIRST_AND_LAST_FRAMES_2_VIDEO";
}

/** Veo's frame images: the opening frame, then the closing one when there is one. */
function veoImages(req: VideoRenderRequest, images: string[]): string[] {
  if (!req.firstFrame || !images.length) return images;
  return req.lastFrameUrl ? [images[0], req.lastFrameUrl] : [images[0]];
}

type KieChoice = Pick<VideoRenderRequest, "resolution" | "firstFrame" | "previousVideoUrl">;

/** Whether Muse Video 2 makes this render, or the option's stand-in does. */
function onMuse(model: UgcModel, imageCount: number, req?: KieChoice): boolean {
  const spec = providerSpec(model, "kie");
  if (spec?.model !== KIE_MUSE_MODEL) return false;
  if (!spec.standIn || !req) return true;
  if (req.resolution === "1080p" || req.resolution === "2k") return false;
  return !(spec.standIn.exactFrame && req.firstFrame && imageCount > 0 && !req.previousVideoUrl);
}

/** The Kie model id for a render (MiniMax H3 has one id per input kind). */
export function kieModelId(model: UgcModel, imageCount: number, req?: KieChoice): string {
  const spec = providerSpec(model, "kie");
  if (!spec) throw new Error(`${model.key} has no KIE model`);
  const used =
    spec.model === KIE_MUSE_MODEL && !onMuse(model, imageCount, req) ? spec.standIn! : spec;
  if (imageCount === 0 && used.textModel) return used.textModel;
  return used.model;
}

/**
 * Muse Video 2 (kie.ai/muse-video-2): pictures are cited as @Image1… in the
 * prompt, a clip is continued through `previous_video`, sound is always made
 * and 720p is the only size.
 */
function museInput(req: VideoRenderRequest, images: string[]): Record<string, unknown> {
  // A continued clip opens on the clip itself, so its stored last frame isn't sent.
  const refs = req.previousVideoUrl && req.firstFrame ? images.slice(1) : images;
  const tags = refs.map((_, i) => `@Image${i + 1}`).join(", ");
  const lead = [
    req.previousVideoUrl
      ? "Continue the previous video from its final frame: the same people, voices, place and light."
      : req.firstFrame && refs.length
        ? "The clip opens directly on @Image1, exactly as it is."
        : "",
    refs.length ? `Reference pictures, in the order the brief names them: ${tags}.` : "",
    req.audio === false ? "The clip is silent: no speech, music or sound effects." : "",
  ].filter(Boolean);
  return {
    prompt: fitVideoPrompt([...lead, req.prompt].join("\n"), 32_000),
    ...(refs.length ? { reference_images: refs } : {}),
    ...(req.previousVideoUrl ? { previous_video: req.previousVideoUrl } : {}),
    ratio: req.aspectRatio,
    resolution: "720p",
    duration: req.durationSec,
    nsfw_checker: true,
  };
}

/** Kie's MiniMax resolutions are upper-case tiers. */
const MINIMAX_RESOLUTION: Record<string, string> = { "768p": "768P", "2k": "2K", "1080p": "2K" };

/** The Kie `input` object for a render. Exported for tests. */
export function buildKieInput(req: VideoRenderRequest): Record<string, unknown> {
  const { model } = req;
  const images = model.images ? req.imageUrls.slice(0, model.images.max) : [];
  const audio = req.audio ?? model.nativeAudio;
  if (onMuse(model, images.length, req)) return museInput(req, images);
  switch (model.family) {
    case "veo": {
      const frames = veoImages(req, images);
      return {
        prompt: req.prompt,
        ...(model.providerVariant ? { model: model.providerVariant } : {}),
        generation_type: kieGenerationType(model, frames.length, req.firstFrame),
        ...(frames.length ? { image_urls: frames } : {}),
        aspect_ratio: req.aspectRatio,
        resolution: req.resolution,
        duration: req.durationSec,
        // Dialogue is written in the chosen language; translating it would change the words spoken.
        enable_translation: false,
      };
    }
    case "gemini":
      // Gemini Omni Flash: 1.1 takes the duration as a string enum, 1.2 as an
      // integer (3-15). With a first frame
      // (a post's picture, or the frame the clip before ended on) the clip
      // opens on it exactly and may settle on a last frame; references can't
      // be combined with it. Otherwise up to 6 reference images.
      return {
        prompt: req.prompt.slice(0, 20_000),
        ...(req.firstFrame && images.length
          ? {
              first_frame_url: images[0],
              ...(req.lastFrameUrl ? { last_frame_url: req.lastFrameUrl } : {}),
            }
          : images.length
            ? { image_urls: images.slice(0, 6) }
            : {}),
        duration: providerSpec(model, "kie")?.model.endsWith("-1-1")
          ? String(req.durationSec)
          : req.durationSec,
        aspect_ratio: req.aspectRatio,
        resolution: req.resolution,
      };
    case "grok-video":
      // Grok Imagine Video 1.5: 4,096-character prompts, one reference
      // picture, or an exact first (and last) frame. Sound is always made.
      return {
        prompt: fitVideoPrompt(req.prompt, 4_096),
        ...(req.firstFrame && images.length
          ? {
              first_frame_url: images[0],
              ...(req.lastFrameUrl ? { last_frame_url: req.lastFrameUrl } : {}),
            }
          : images.length
            ? { image_urls: images.slice(0, 1) }
            : {}),
        aspect_ratio: req.aspectRatio,
        resolution: req.resolution,
        duration: req.durationSec,
        enable_audio: true,
        nsfw_checker: true,
      };
    case "wan":
      // Wan 3.0: one model id for text, a first frame or up to 10 references
      // (never both). Resolutions are upper-case tiers.
      return {
        prompt: req.prompt.slice(0, 20_000),
        ...((req.firstFrame || model.images?.mode === "first_frame") && images.length
          ? {
              first_frame_url: images[0],
              ...(req.lastFrameUrl ? { last_frame_url: req.lastFrameUrl } : {}),
            }
          : images.length
            ? { reference_image_urls: images.slice(0, 10) }
            : {}),
        resolution: req.resolution.toUpperCase(),
        aspect_ratio: req.aspectRatio,
        duration: req.durationSec,
        audio,
        nsfw_checker: true,
      };
    case "minimax":
      return {
        prompt: req.prompt.slice(0, 7_000),
        ...(images.length ? { reference_image_urls: images.slice(0, 9) } : {}),
        aspect_ratio: req.aspectRatio,
        resolution: MINIMAX_RESOLUTION[req.resolution] ?? "768P",
        duration: req.durationSec,
      };
    default:
      return {
        prompt: req.prompt,
        ...(images.length ? { reference_image_urls: images } : {}),
        aspect_ratio: req.aspectRatio,
        resolution: req.resolution,
        duration: req.durationSec,
        generate_audio: audio,
        web_search: false,
      };
  }
}

const MODEL_UNAVAILABLE_RE =
  /model.*(not (found|exist|available|supported)|unavailable|offline|disabled)/i;

/** Map a gateway error to a failure the user can act on. Exported for tests. */
export function kieFailure(error: unknown): ProviderFailure {
  if (error instanceof KieGatewayError) {
    if (error.providerCode === 402 || /credit|balance|insufficient/i.test(error.detail)) {
      return {
        code: "provider_credits",
        message: "Video making isn't available right now. Please try again soon.",
        retryable: false,
        definite: true,
      };
    }
    if (error.providerCode === 455) {
      return {
        code: "provider_maintenance",
        message: "Video making is paused for a moment. We'll try again shortly.",
        retryable: true,
        definite: true,
      };
    }
    if (error.category === "configuration" || error.category === "authentication") {
      return {
        code: "provider_configuration",
        message: "Video making isn't available right now. Please try again soon.",
        retryable: false,
        definite: true,
      };
    }
    if (error.category === "request" && MODEL_UNAVAILABLE_RE.test(error.detail)) {
      return {
        code: "provider_model_unavailable",
        message: "This video style isn't available right now. Try another one.",
        retryable: false,
        definite: true,
      };
    }
    if (error.category === "rate_limit") {
      return {
        code: "provider_rate_limit",
        message: error.message,
        retryable: true,
        definite: true,
      };
    }
    if (RETRYABLE_CATEGORIES.has(error.category)) {
      // A timeout or dropped connection is an unknown outcome: Kie may have
      // accepted the task, so it is never handed to another provider.
      return { code: `provider_${error.category}`, message: error.message, retryable: true };
    }
    return {
      code: "provider_rejected",
      message: error.message.slice(0, 300),
      retryable: false,
      definite: true,
    };
  }
  return {
    code: "provider_error",
    message: "We couldn't start the video. Please try again.",
    retryable: true,
  };
}

export const kieVideoProvider: VideoProvider = {
  id: "kie",

  generationType: kieGenerationType,

  async submit(req: VideoRenderRequest): Promise<SubmitResult> {
    let input: Record<string, unknown>;
    let providerModel: string;
    try {
      input = buildKieInput(req);
      providerModel = kieModelId(req.model, req.imageUrls.length, req);
    } catch (error) {
      return {
        ok: false,
        code: "provider_model_unavailable",
        message: "This video style isn't available for these settings. Try another one.",
        retryable: false,
        definite: true,
      };
    }
    try {
      const { taskId } = await createKieTask({
        model: providerModel,
        input,
        callBackUrl: req.callbackUrl,
      });
      const {
        prompt: _prompt,
        image_urls: _i,
        reference_image_urls: _r,
        reference_images: _m,
        previous_video: _p,
        first_frame_url: _f,
        last_frame_url: _l,
        ...request
      } = input;
      return {
        ok: true,
        taskId,
        request: { model: providerModel, ...request },
        provider: "kie",
        providerModel,
      };
    } catch (error) {
      const failure = kieFailure(error);
      log.warn("ugc.kie.submit_failed", { model: req.model.key, ...failure });
      return { ok: false, ...failure };
    }
  },

  async check(taskId: string): Promise<ProviderCheck> {
    const record = await getKieTask(taskId);
    const meta: Record<string, unknown> = {
      providerState: record.providerState,
      creditsConsumed: record.creditsConsumed,
      costTimeMs: record.costTimeMs,
    };
    if (record.state === "pending")
      return { state: "pending", providerState: record.providerState };
    if (record.state === "failed") {
      return {
        state: "failed",
        providerState: record.providerState,
        meta: { ...meta, failCode: record.failCode },
        ...renderFailure(record.failMessage),
      };
    }
    const { videoUrl, thumbnailUrl } = pickVideoUrl(record.urls);
    if (!videoUrl || !/^https:\/\//i.test(videoUrl)) {
      return {
        state: "failed",
        providerState: record.providerState,
        meta,
        code: "no_result",
        message: "The video didn't come out this time. Your allowance was returned.",
        retryable: false,
      };
    }
    return {
      state: "success",
      providerState: record.providerState,
      videoUrl,
      thumbnailUrl,
      costUsd:
        record.creditsConsumed != null
          ? Math.round(record.creditsConsumed * kieUsdPerCredit() * 1_000_000) / 1_000_000
          : null,
      meta: { ...meta, qualityCheck: checkVideoResult(videoUrl) },
    };
  },
};
