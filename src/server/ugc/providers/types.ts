// The seam between video renders (UGC, Studio, /api/generate-video) and a
// video provider. Renders only speak this interface, so a provider is one
// implementation file: KIE today (providers/kie.server.ts, temporary) and
// OpenRouter (providers/openrouter.server.ts). providers/routed.server.ts
// picks between them and falls back from KIE to OpenRouter.
import "server-only";
import type { UgcAspectRatio, UgcModel, UgcResolution, VideoProviderId } from "@/lib/ugc/models";

export type VideoRenderRequest = {
  /** The model as the provider running this request sees it (see specFor). */
  model: UgcModel;
  prompt: string;
  durationSec: number;
  /** A composed clip cannot fall back to a shorter provider duration. */
  minimumDurationSec?: number;
  aspectRatio: UgcAspectRatio;
  resolution: UgcResolution;
  /** Generate sound (for models that can). Default: the model's native audio. */
  audio?: boolean;
  /** Publicly fetchable image URLs (signed), already capped to the model's max. */
  imageUrls: string[];
  /** Required identity references must survive routing/fallback. */
  requireReferences?: boolean;
  /** Leading identity images that cannot be omitted; style references may be limited. */
  requiredReferenceCount?: number;
  /**
   * The last N images are brand style references the person did not pick for
   * this render. One that does not pass safety review is left out instead of
   * failing the render.
   */
  styleReferenceCount?: number;
  /**
   * The first image is the exact opening frame (a post's picture, or the
   * frame the clip before ended on), not a loose reference. A model that can
   * start from a frame does; one that can't keeps it as a reference.
   */
  firstFrame?: boolean;
  /** With `firstFrame`: the picture the clip settles on (a living picture loops back to its post). */
  lastFrameUrl?: string;
  /**
   * A chained clip: the finished clip it continues, at a public link. Muse
   * continues it directly (same people and voices); any other model opens on
   * the frame in `imageUrls[0]` instead.
   */
  previousVideoUrl?: string;
  /** KIE callback; OpenRouter computes its own (see openRouterVideoCallbackUrl). */
  callbackUrl?: string;
  /**
   * Composition only (Studio storyboards): each clip's own prompt and length,
   * made at that length and used whole. Absent: the length is split and the
   * prompt's timed beat lines are shared out (UGC). A clip with its own
   * `model` (viewed for its primary provider, see activeModel) is made on it:
   * a Premium video opens on Gemini Omni and continues on Veo 3.1 Fast.
   */
  clips?: { seconds: number; prompt: string; model?: UgcModel }[];
  /**
   * Composition only: each clip after the first starts from the last frame of
   * the clip before (stored as an asset of this workspace, sent as the first
   * image), so the subject stays the same. The first `leadImages` images (a
   * post's picture) belong to the first clip only.
   */
  chain?: { workspaceId: string; key: string; leadImages?: number };
  /** Composition only: join clips with a short dissolve instead of a straight cut. */
  dissolve?: boolean;
  /**
   * Composition only (UGC formats): beat boundaries in seconds. A split
   * length joins its clips on these, where a hard cut hides the join.
   */
  cutAt?: number[];
};

export type ProviderFailure = {
  code: string;
  message: string;
  /** Worth trying the same step again later (outage, rate limit, network). */
  retryable: boolean;
  /**
   * The provider definitely did not accept the job (out of credits, not
   * configured, model unavailable), so another provider may take it without
   * any risk of paying twice. Never set for an unknown outcome (timeout,
   * dropped connection), where the job may already be running.
   */
  definite?: boolean;
};

export type ProviderCheck =
  | { state: "pending"; providerState: string }
  | {
      state: "success";
      providerState: string;
      videoUrl: string;
      thumbnailUrl?: string;
      costUsd: number | null;
      meta: Record<string, unknown>;
      /**
       * The file, when this check already downloaded it (a provider whose URL
       * needs its key, read for the safety review). Saves a second download.
       */
      downloaded?: DownloadedVideo;
    }
  | ({ state: "failed"; providerState: string; meta: Record<string, unknown> } & ProviderFailure);

export type SubmitResult =
  | {
      ok: true;
      taskId: string;
      request: Record<string, unknown>;
      /** Which provider accepted the job, and its model id. */
      provider: VideoProviderId;
      providerModel: string;
    }
  | ({ ok: false } & ProviderFailure);

export type DownloadedVideo = { dataUrl: string; bytes: number };

export interface VideoProvider {
  readonly id: string;
  /** The exact generation type sent (for records): TEXT_2_VIDEO, REFERENCE_2_VIDEO, … */
  generationType(model: UgcModel, imageCount: number): string;
  submit(request: VideoRenderRequest): Promise<SubmitResult>;
  /** One status read. `provider` is the one recorded on the job (routed provider). */
  check(taskId: string, provider?: string): Promise<ProviderCheck>;
  /**
   * Fetch a finished video the storage layer can't fetch by URL (OpenRouter's
   * content URLs need the API key). Absent when the URL is public.
   */
  download?(videoUrl: string, provider?: string): Promise<DownloadedVideo | null>;
}
