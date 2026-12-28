// runner.server.ts — executes Studio jobs.
//
//   create → context → text (LLM) → drafts → [provider render tasks] → succeeded
//
// Text runs inline in the create request (tens of seconds). Image/video renders
// are started at the provider and advanced by `advanceStudioJob` on each poll,
// so no request waits on a render and the job survives navigation. Every write
// goes through the caller's RLS client except asset storage (service role, in
// persist.server.ts).
import { radarForBrief } from "@/lib/trends/radar";
import { signTrendMedia, trendPicturePaths } from "@/server/trends/media.server";
import { techniqueById } from "@/lib/studio/creative-system";
import { buildPostPlanPrompt, composedHeadline } from "@/lib/studio/post-plan";
import { afterComesFirst, asksBeforeAfter } from "@/lib/studio/job-done";
import {
  OVERLAY_SPACE_NOTE,
  overlayHeadline,
  type HeadlineOverlay,
} from "@/lib/studio/headline-overlay";
import { loadSiteGlance } from "./prompt-media.server";
import { whatsAppLine, whatsAppLink } from "@/lib/studio/whatsapp";
import { humanizeOutput } from "@/lib/studio/humanize";
import { naturalizeVariants } from "@/lib/studio/naturalize.server";
import { copyIssue } from "@/lib/studio/copy-qa";
import { inventedFigures } from "@/lib/studio/prompt-writer";
import { fitImagePrompt } from "@/lib/studio/image-prompt-fit";
import { memeLayout, resolveCategory, type Category } from "@/lib/studio/categories";
import { memeMode as readMemeMode, memeTemplate } from "@/lib/studio/memes/select";
import {
  classicMemePicture,
  fallbackMemeLayout,
  finishMemeRemix,
  memeConceptIssue,
  memeRemixPrompt,
  memeRemixSize,
  memeTemplateDataUrl,
  type MemeTask,
} from "@/server/studio/memes/meme.server";
import {
  creativeRedo,
  hardImageDefects,
  keepFirstRender,
  reviewKindOf,
} from "@/lib/studio/image-defects";
import "server-only";
import { studioJobWriter } from "./job-writer.server";
import { after } from "next/server";
import sharp from "sharp";
import { fitWhole } from "./fit-image.server";
import { isAudienceAutoScoreEnabled } from "@/lib/feature-flags";
import { getRequestScope, setRequestScope, withWorkflow } from "@/server/request-context";
import type { SupabaseClient } from "@supabase/supabase-js";
import { runStructuredPrompt, AiOutputError, AiGatewayError } from "@/lib/ai";
import { BudgetExceededError, enforceBudget } from "@/server/ai/budget";
import { recordUsage } from "@/server/ai/metering";
import { UpstreamError } from "@/server/upstream";
import {
  checkImageTask,
  isImageTask,
  startImageTask,
  type ImageSize,
} from "@/lib/openrouter-image.server";
import type { UgcAspectRatio, UgcResolution } from "@/lib/ugc/models";
import { activeModel, withinVideoCap } from "@/server/ugc/models.server";
import { routedVideoProvider } from "@/server/ugc/providers/routed.server";
import { linkAssetToContent, persistAsset, signAssetPath } from "@/server/assets/persist.server";
import { downloadAssetObject } from "@/server/assets/storage.server";
import {
  assertSafeMediaImages,
  assertSafeMediaPrompt,
  MediaSafetyError,
} from "@/server/guardrails/media-safety.server";
import { mergeAddedPlatforms } from "@/lib/studio/add-platforms";
import { z } from "zod";
import { studioJobRenders, studioTextOnlyRevision } from "@/lib/studio/billing";
import { applyLines, canRepairWords, draftLines } from "@/lib/studio/words-repair";
import {
  inSeriesOrder,
  isFinishRequest,
  seriesEditSlot,
  slideWordsAsked,
  slotIndex,
} from "@/lib/studio/series-edit";
import { retainStudioMedia } from "@/lib/studio/revisions";
import { studioJobIsStale, studioProviderTaskIsTimedOut } from "@/lib/studio/recovery";
import { retriesToStart, shouldRetryRefusal } from "@/lib/studio/image-retry";
import { isCaptionRevision } from "@/lib/billing/creation";
import { sourceScriptClipDirection, sourceScriptDirection } from "@/lib/studio/script-video";
import { animateImageDirection, VIDEO_AD_RULES } from "@/lib/studio/video-ad";
import {
  DEFAULT_STUDIO_VIDEO_MODEL,
  videoKind,
  wantsVoiceover,
  type PeopleRule,
  type VideoKindId,
} from "@/lib/studio/video/kinds";
import { acceptsEndFrame, END_FRAME_NOTE } from "@/lib/studio/video/end-frame";
import {
  clipPlan,
  clipSeconds,
  MAX_STUDIO_VIDEO_SECONDS,
  maxVideoSeconds,
} from "@/lib/studio/video/lengths";
import { pickVideoHook } from "@/lib/studio/video/hooks";
import { textCues } from "@/lib/studio/video/overlay";
import { isAiVideo } from "@/lib/studio/video/settle";
import {
  clipPrompt,
  fitStoryboard,
  storyboardIssues,
  tidyOnScreen,
  storyboardSummary,
  type VideoStoryboard,
} from "@/lib/studio/video/storyboard";
import { boardFramePrompt, boardFromStoryboard, isBoardSlot } from "@/lib/studio/video/board";
import {
  canDeliverWithVisualWarning,
  NOT_DELIVERED_MESSAGE,
  passedNote,
  redoPlan,
  requiresSourceAudio,
} from "@/lib/studio/video/checks";
import { platformVideoNote } from "@/lib/studio/video-ad";
import type { UgcModelKey } from "@/lib/ugc/models";
import type { VideoRenderRequest } from "@/server/ugc/providers/types";
import { isComposedTask, redoComposedClips } from "@/server/ugc/providers/composition.server";
import {
  endOnStill,
  frameForVideo,
  overlayWords,
  renderEndCard,
  videoBuffer,
} from "@/server/studio/video/finish.server";
import { openingFrameForVideo } from "@/server/studio/video/opening-frame.server";
import { openingPhotoFor, wantsLogoInVideo } from "@/lib/studio/video/opening-frame";
import { mapBounded, VIDEO_PARALLEL } from "@/lib/studio/video/parallel";
import { stylesForPiece } from "@/lib/brand-look/picture-styles";
import { checkStudioVideo } from "@/server/studio/video/qa.server";
import {
  collectSoundtrack,
  meterSoundtrack,
  mixSoundtrack,
  startSoundtrack,
  type SoundtrackTasks,
} from "@/server/studio/audio/soundtrack.server";
import { musicMood } from "@/lib/studio/audio/soundtrack";
import { isVideoStoryboardEnabled } from "@/lib/feature-flags";
import {
  resolveStudioReferences,
  studioReferenceImages,
  type StudioReference,
} from "./references.server";
import { sourcePhotoWantsLogo } from "./source-photo.server";
import {
  finishPhotoDesign,
  photoDesignReferences,
  recoverPhotoDesign,
  preparePhotoDesign,
  PHOTO_DESIGN_FAILED,
  type PhotoDesignTask,
} from "./photo-design/design.server";
import { isPhotoDesignType } from "@/lib/studio/photo-design/mode";
import { photoDesignCopy } from "@/lib/studio/photo-design/plan";
import { RECAP_AI_SECONDS } from "@/lib/studio/clip-edit";
import { isClipEditEnabled, isMotionMoxEnabled } from "@/lib/feature-flags";
import { creativeSkillsFor, isMemeTemplatesEnabled } from "@/lib/feature-flags";
import type { CreativeSkills } from "@/lib/feature-flags";
import { brandTypeChoice, skillLinesFor } from "./skill-lines.server";
import {
  languageLineFor,
  nativeCopyIssue,
  schoolLineFor,
  storytellingGuides,
} from "./storytelling.server";
import { carouselNarrativeIssues } from "@/lib/studio/storytelling";
import { typeVoiceFonts, typeVoiceId, typeVoiceLine } from "@/lib/studio/type-voices";
import { elementsFromBrief } from "@/lib/studio/motionmox/elements";
import {
  CLIP_EDIT_FAILED,
  CLIP_EDIT_PREFIX,
  CLIP_EDIT_STALL_MS,
  readClipEdit,
  startClipEdit,
  type ClipEditTask,
} from "./clip-edit/render.server";

/** Fewer than three finished picture posts: a new brand (Round 9 best-of-two). Fails closed. */
async function isNewBrandForPictures(
  client: SupabaseClient,
  workspaceId: string,
): Promise<boolean> {
  try {
    const { count, error } = await client
      .from("studio_jobs")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "succeeded")
      .in("type", ["image", "social"]);
    if (error || count === null) return false;
    return count < 3;
  } catch {
    return false;
  }
}

/** Shown when the code-set headline could not be drawn (the picture has no words). */
const OVERLAY_FAILED_NOTE =
  "The headline could not be set on this picture. Add it with Edit text, or make a new version.";
/** An animated photo a recap video waits for; never the post's own media. */
const MOTION_SLOT = "motion:";
const isMotionSlot = (slot: string) => slot.startsWith(MOTION_SLOT);
import {
  buildImagePromptDetailed,
  logoCorner,
  type BrandDnaLite,
  type ImageStyleInput,
} from "@/lib/post-image";
import {
  overlayBrandLogo,
  placeBrandLogo,
  type LogoCorner,
} from "@/server/studio/logo-overlay.server";
import { LOGO_LEFT_OFF_NOTE } from "@/lib/studio/logo-corner";
import { loadBrandLook, type LoadedLook } from "@/server/brand-look/resolve.server";
import {
  imageStyleInput,
  styleProtectedTerms,
  videoStyleBlock,
  visualStyleBlock,
  writingStyleBlock,
} from "@/lib/brand-look/prompt";
import { PLATFORMS, type PlatformId } from "@/lib/social-platforms";
import { canTransitionContent, isContentStatus, mergeMeta } from "@/lib/content-lifecycle";
import {
  IMAGE_SIZE_BY_RATIO,
  RATIOS,
  recommendedRatio,
  sourcePhotoCanvas,
  type AspectRatio,
} from "@/lib/studio/aspect";
import {
  STUDIO_FORMATS,
  channelForPlatform,
  type StageId,
  type StudioType,
} from "@/lib/studio/formats";
import {
  buildCaptionPrompt,
  buildCreationCaptionEditPrompt,
  buildTextPrompt,
  completeVariants,
  countWords,
  finalizeVariant,
  finalizeVariants,
  BRIEF_ANGLE,
  pickAngle,
  scriptToMarkdown,
  type Angle,
  type StudioContext,
} from "@/lib/studio/prompts";
import type {
  CreateJobInput,
  MediaOutput,
  StudioJob,
  StudioJobError as JobErrorInfo,
  StudioJobOutput,
} from "@/lib/studio/jobs";
import { invalidateStudioContext, loadStudioContext } from "./context.server";
import { productContextFor } from "@/server/products/context.server";
import {
  findRepeatedJoke,
  findRepeatedOpening,
  outputJoke,
  findSimilarRecent,
  hasResearchCitation,
  withResearchSources,
} from "@/lib/studio/novelty";
import { pickHookStyle } from "@/lib/studio/memory";
import { AIM_ANGLES } from "@/lib/studio/viral";
import { normalizeSlides, pickCarouselStructure } from "@/lib/studio/carousel/story";
import {
  BACKDROP_RATIO,
  carouselFont,
  carouselTheme,
  isSeamless,
  pickCarouselDesign,
  safeDesign,
  safeTheme,
  type CarouselDesign,
} from "@/lib/studio/carousel/design";
import { paletteFromDnaColors } from "@/lib/brand-look/resolve";
import type { CarouselSpecOutput } from "@/lib/studio/jobs";
import { linkGeneratedCarousel, storeCarouselSlides } from "./carousel-assets.server";
import { carouselRenderable } from "./carousel-render.server";
import { linkGeneratedStory, storeStoryFrames } from "./story-assets.server";
import {
  framesFromMeta,
  normalizeFrames,
  pickStoryTheme,
  storyText,
  type StoryTheme,
} from "@/lib/stories/frames";
import { cleanMentions } from "@/lib/stories/placement";
import { isWorkspaceStoragePath } from "@/lib/workspace/storage-path";
import { studioOutputQualityIssue } from "@/lib/studio/quality";
import { recordQualityEvent } from "./quality-ledger.server";
import { repairArticle } from "@/lib/articles/repair";
import { brandWarnings } from "@/lib/studio/brand-check/piece";
import { loadMemories } from "@/server/memory/context.server";
import { reviewGeneratedImage, type ImageReview } from "./image-review.server";
import {
  briefVisualIdea,
  pictureJobFor,
  postTopic,
  preflightPictureBrief,
} from "@/lib/studio/brief-visual";
import { readBrief, type BriefRead } from "@/lib/studio/brief-read";
import { sentWords } from "@/lib/studio/creative-knowledge";
import {
  POST_STYLES,
  carouselStyleById,
  offeredPostStyles,
  pickCarouselStyle,
  postStyleById,
  type PostStyle,
} from "@/lib/studio/post-styles";
import {
  HEADLINE_MAX_WORDS,
  briefFitIssues,
  drawnWordsDrift,
  isSubjectDrift,
} from "@/lib/studio/brief-fit";
import type { VisualSnapshot } from "@/lib/brand-visuals/contracts";
import { bibleWantsLogo, wantsSupportingLines } from "@/lib/brand-visuals/bible";
import {
  loadGenerationVisualSnapshot,
  loadVisualFeedbackRules,
  resolveVisualReferenceUrls,
} from "@/server/brand-visuals/service.server";
import { applyVisualTaste } from "@/lib/brand-visuals/apply";
import {
  adImagePrompt,
  carouselBackdropPrompt,
  carouselSlidePrompt,
  postImagePrompt,
  storyFramePrompt,
} from "./visual-prompts.server";
import { adPictureCopy, getAdFormat, pickAdFormat, type AdFormat } from "@/lib/studio/ad-formats";
import { getAdObjective, resolveAdObjective, type AdObjective } from "@/lib/studio/ad-objectives";
import {
  isOptionSlot,
  isVariationsRequest,
  optionSlot,
  variationCount,
  variationNote,
} from "@/lib/studio/variations";

/** The media slot of a connected carousel's one background picture. */
const BACKDROP_SLOT = "backdrop";
import { messageForFailure, userSafeMessage } from "@/lib/user-errors";
import { PICTURES_PAUSED, VIDEOS_PAUSED } from "@/server/ai/image-funds.server";
import {
  archetypeById,
  recentLayouts,
  sellsPhysicalProduct,
  type ArchetypeId,
} from "@/lib/studio/art-direction";
import { planProductHero, type HeroProduct } from "@/lib/studio/product-hero/plan";
import { recentStagings, stagingById } from "@/lib/studio/product-hero/stagings";
import type { HeroLook } from "@/lib/studio/product-hero/variety";
import { quotedHeadline } from "@/lib/studio/product-hero/concept";
import { writeHeroConcept } from "./product-hero/concept.server";
import {
  prepareProductHero,
  productHeroReferences,
  PRODUCT_HERO_SOURCE,
  type ProductHeroTask,
} from "./product-hero/hero.server";
import { assignPhotos } from "@/lib/studio/carousel/photos";
import { carouselPhotos } from "./carousel-photos.server";
import { pinIssue } from "@/lib/social/pinterest";

type Db = SupabaseClient;

const JOB_COLS =
  "id, workspace_id, type, status, stage, stage_at, title, input, output, error, provider_tasks, group_id, parent_job_id, content_item_ids, asset_ids, attempt, idempotency_key, created_at, updated_at, completed_at";

const LEASE_MS = 90_000;
const MAX_VERSIONS = 5;

type ProviderTask = {
  slot: string;
  kind: "image" | "video";
  taskId: string;
  /** Who runs it: "openrouter" for images; the accepting provider for video. */
  provider?: string;
  model: string;
  fallbacks: string[];
  ratio: AspectRatio;
  prompt: string;
  referenceAssets?: string[];
  /**
   * False: this picture never takes the brand's old pictures as references
   * (director posts and slides, ADR-0051), on a restart or redo either.
   */
  styleReferences?: false;
  referenceAssetPath?: string;
  /** One slide made again: slide 1, sent after its own current picture. */
  seriesLeadPath?: string;
  /** Render quality, kept on every restart: "high" for a director picture with words. */
  quality?: "medium" | "high";
  /** The workspace's real logo, drawn on by code once the image is finished. */
  logo?: { url: string; corner: LogoCorner };
  referenceWarning?: string;
  reviewAttempts?: number;
  /** A taste redo keeps the first picture (unlinked) so the better-scoring one wins. */
  firstRender?: {
    storagePath: string;
    score: number | null;
    hard: boolean;
    review: ImageReview;
    /** A best-of-two take (Round 9): the higher score wins, not only a clearly better one. */
    best?: boolean;
    /** The first take's word-free picture, so a kept first take keeps "Edit text" on itself. */
    artStoragePath?: string;
  };
  compose?: boolean;
  /** Round 9 (flag `headline`): code sets this headline on the word-free picture. */
  overlay?: HeadlineOverlay;
  /** A design layer the person's real photos are laid into once it is finished. */
  photoDesign?: PhotoDesignTask;
  /** A product hero poster made from the product's own cut-out (ADR-0040). */
  productHero?: ProductHeroTask;
  /** A meme remix: the template's scene in the brand's world; code draws its words (ADR-0047). */
  meme?: MemeTask;
  /** The brand's own clips or photos put together as a video (FFmpeg, after the response). */
  clipEdit?: ClipEditTask;
  /** A finished animated photo's stored file, for the recap that waits for it. */
  assetPath?: string;
  /**
   * A carousel slide that waits for slide 1 and then starts with it as its
   * first reference, so the set shares one grid, type and colour (ADR-0051).
   */
  anchor?: { slot: string; started?: boolean };
  startedAt: number;
  state: "pending" | "done" | "failed";
  failure?: JobErrorInfo;
  /**
   * Video only: what was sent, so a render the provider ended with an outage
   * can be submitted again. Images are kept as workspace storage paths and
   * signed again then (a signed link lasts an hour).
   */
  video?: {
    modelKey?: import("@/lib/ugc/models").UgcModelKey;
    durationSec: number;
    aspectRatio: string;
    resolution: "480P" | "720P" | "1080P" | UgcResolution;
    audio: boolean;
    imagePaths: string[];
    /** Add the brand's saved style references after the person's own images. */
    styleReferences: boolean;
    /** A storyboard video: one prompt per whole clip, in order. */
    clipPrompts?: string[];
    /** Each clip starts from the last frame of the one before. */
    chain?: boolean;
    /** Clips joined with a short dissolve. */
    dissolve?: boolean;
    /** The post's picture framed for the video: it opens the video and the ending returns to it. */
    firstFramePath?: string;
    /** The last clip settles back on the framed picture (a kind that ends on its source). */
    loopsToSource?: boolean;
    /** A still the person chose for the ending, framed for the video (Animate's "End frame"). */
    lastFramePath?: string;
    /** An offer video's code-drawn end card: the brand's name and colours. */
    endCardStyle?: {
      brandName: string;
      background: string;
      ink: string;
      accent?: string;
      font?: string;
    };
    /** The brand's font and accent for the words drawn on the video (overlay.ts). */
    wordStyle?: { font?: string; accent?: string };
    /** The voiceover and music bed made beside the clips, mixed in when the video passes. */
    soundtrack?: SoundtrackTasks;
    /** When the finished video first waited for its soundtrack. */
    soundtrackWaitSince?: number;
  };
  /** Video only: times the render was submitted again after an outage. */
  resubmits?: number;
  /** Storyboard video only: rounds of clips made again because the checks failed them. */
  qaRedos?: number;
  /** Video only: status reads or saves in a row that failed for a passing reason. */
  checkErrors?: number;
  /** Video only: when the current run of passing errors began. */
  checkErrorsSince?: number;
  /** Video only: the last passing error, kept for staff (never shown as the piece's message). */
  lastCheckError?: string;
  /** Image only: times a render whose result never arrived was started again. */
  lostRestarts?: number;
  /** Image only: refused in a burst; sent again one at a time (image-retry.ts). */
  awaitingRetry?: boolean;
};

/** A video the provider ended with an outage-type failure is made again this many times. */
const VIDEO_RESUBMITS = 2;
/** A picture refused for balance or rate while its siblings ran is sent again this often. */
const IMAGE_BALANCE_RESUBMITS = 2;
/**
 * Passing errors (a slow download, a dropped connection, a busy encoder)
 * tolerated while collecting a video. Both must be used up before a finished,
 * paid video is given up: polls come every few seconds, so a count alone was
 * spent in under a minute and a short hiccup lost the video.
 */
const VIDEO_CHECK_ERRORS = 10;
const VIDEO_CHECK_ERROR_WINDOW_MS = 10 * 60_000;
/** A lost image render is started again this many times, at Mellox's cost. */
const IMAGE_LOST_RESTARTS = 1;
/** A finished picture that storage refuses for a moment is saved again this many times. */
const IMAGE_SAVE_RETRIES = 2;
const IMAGE_SAVE_RETRY_MS = 400;
/** Finished pictures and videos checked and saved at once in one poll. */
const ADVANCE_CONCURRENCY = 4;

/** Run `work` over `items`, at most `limit` at a time; never rejects early. */
async function inPool<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const item = items[next++];
      await work(item);
    }
  };
  const results = await Promise.allSettled(
    Array.from({ length: Math.min(limit, items.length) }, lane),
  );
  const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (failed) throw failed.reason;
}

type JobRow = StudioJob & {
  provider_tasks: ProviderTask[];
  idempotency_key: string;
};

export class StudioJobError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/* ───────────────────────── helpers ───────────────────────── */

function db(client: unknown): Db {
  return client as Db;
}

function classify(error: unknown): JobErrorInfo {
  if (error instanceof MediaSafetyError) {
    return {
      category: "safety",
      message: error.message,
      retryable: error.code === "safety_unavailable",
    };
  }
  if (error instanceof BudgetExceededError) {
    return { category: "budget", message: error.message, retryable: false };
  }
  if (error instanceof AiOutputError) {
    return {
      category: "output",
      message: "The model returned something unusable. Your brief is saved — try again.",
      retryable: true,
    };
  }
  if (error instanceof UpstreamError || error instanceof AiGatewayError) {
    const status = (error as { status?: number }).status ?? 502;
    console.warn("[studio] provider error", status, error.message);
    return {
      category: status === 429 ? "rate_limit" : status === 503 ? "configuration" : "provider",
      message: messageForFailure(status, (error as { code?: string }).code),
      retryable: status !== 400 && status !== 422 && status !== 503,
    };
  }
  if (error instanceof StudioJobError && error.status >= 500) {
    // Ours or a supplier's passing trouble, never the person's request.
    return { category: "provider", message: userSafeMessage(error.message), retryable: true };
  }
  if (error instanceof StudioJobError) {
    return { category: "request", message: userSafeMessage(error.message), retryable: false };
  }
  return {
    category: "unknown",
    message:
      error instanceof Error
        ? userSafeMessage(error.message, "Generation failed. Please try again.")
        : "Generation failed. Please try again.",
    retryable: true,
  };
}

async function patchJob(client: Db, id: string, patch: Record<string, unknown>) {
  const { data, error } = await studioJobWriter(client)
    .from("studio_jobs")
    .update(patch)
    .eq("id", id)
    .in("status", ["running", "queued"])
    .select("id");
  if (error) throw new Error("Could not save Studio progress.");
  if (!data?.length) throw new StudioJobError(409, "This generation has stopped.");
}

async function requireActiveJob(client: Db, job: JobRow) {
  const current = await getJobRow(client, job.workspace_id, job.id);
  if (!current || !["running", "queued"].includes(current.status))
    throw new StudioJobError(409, "This generation has stopped.");
  const programId = current.input?.intent?.autopilotProgramId;
  if (programId) {
    const { data, error } = await client
      .from("autopilot_programs")
      .select("status")
      .eq("id", programId)
      .eq("workspace_id", job.workspace_id)
      .maybeSingle();
    if (error)
      throw new StudioJobError(503, "Couldn't check that this piece may continue. Try again.");
    if (!data || data.status !== "running")
      throw new StudioJobError(409, "Autopilot is paused. This generation has stopped.");
  }
}

async function setStage(client: Db, id: string, stage: StageId) {
  // Provider calls from here on are metered against this stage of the job.
  if (getRequestScope().workflowId === id) setRequestScope({ workflowStage: stage });
  await patchJob(client, id, { stage, stage_at: new Date().toISOString() });
}

function brandVersion(brand: unknown): string {
  const text = JSON.stringify(brand ?? null);
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return `b${(h >>> 0).toString(36)}`;
}

function platformsFor(type: StudioType, requested: PlatformId[]): PlatformId[] {
  const format = STUDIO_FORMATS[type];
  if (!format.platforms.length) return [];
  const allowed = requested.filter((p) => format.platforms.includes(p));
  const picked = [...new Set(allowed.length ? allowed : format.defaultPlatforms)];
  return format.multiPlatform ? picked : picked.slice(0, 1);
}

function mediaRatio(type: StudioType, input: CreateJobInput, platforms: PlatformId[]): AspectRatio {
  const format = STUDIO_FORMATS[type];
  const requested = input.controls.ratio;
  if (requested && format.ratios.includes(requested)) return requested;
  if (type === "carousel") return "4:5";
  if (type === "story") return "9:16";
  return recommendedRatio(platforms, type === "video" ? "video" : "image", format.ratios);
}

function needsMedia(type: StudioType, input: CreateJobInput): boolean {
  return studioJobRenders({ ...input, type });
}

/* ───────────────────────── read ───────────────────────── */

/** Refresh short-lived signed URLs for ready media on every read. */
export async function presentJob(row: JobRow): Promise<StudioJob> {
  const { provider_tasks: _tasks, ...job } = row;
  if (
    row.status === "succeeded" &&
    row.input?.controls?.paymentSource === "creation" &&
    ["social", "image", "video", "ad"].includes(row.type)
  ) {
    const { captionEditsRemaining } = await import("@/server/billing/creation.server");
    job.captionEditsRemaining = await captionEditsRemaining(row.workspace_id, row.group_id);
  }
  const media = row.output?.media;
  // A carousel's own photos are shown in the preview from signed links too.
  const photos = row.output?.carousel?.photos;
  if (photos?.length && row.output?.carousel) {
    const withUrls = await Promise.all(
      photos.map(async (p) => ({
        ...p,
        url: isWorkspaceStoragePath(p.path, row.workspace_id)
          ? ((await signAssetPath(p.path)) ?? undefined)
          : undefined,
      })),
    );
    job.output = { ...row.output, carousel: { ...row.output.carousel, photos: withUrls } };
  }
  if (!media?.length) return job;
  const signed = await Promise.all(
    media.map(async (m) => {
      if (m.storagePath && !isWorkspaceStoragePath(m.storagePath, row.workspace_id)) {
        return { ...m, url: undefined };
      }
      return m.status === "ready" && m.storagePath
        ? { ...m, url: (await signAssetPath(m.storagePath)) ?? undefined }
        : m;
    }),
  );
  return { ...job, output: { ...(job.output ?? row.output), media: signed } };
}

export async function getJobRow(
  client: unknown,
  workspaceId: string,
  id: string,
): Promise<JobRow | null> {
  const { data, error } = await db(client)
    .from("studio_jobs")
    .select(JOB_COLS)
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as JobRow | null) ?? null;
}

export async function listJobs(
  client: unknown,
  workspaceId: string,
  requestKey?: string,
): Promise<StudioJob[]> {
  const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
  let query = db(client).from("studio_jobs").select(JOB_COLS).eq("workspace_id", workspaceId);
  query = requestKey ? query.eq("idempotency_key", requestKey) : query.gte("created_at", since);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(requestKey ? 1 : 25);
  if (error) throw new Error(error.message);
  return Promise.all(((data ?? []) as JobRow[]).map(presentJob));
}

/* ───────────────────────── drafts ───────────────────────── */

type DraftRow = {
  platform: PlatformId | null;
  kind: string;
  channel: string;
  title: string;
  body: string;
  hashtags: string[];
  meta: Record<string, unknown>;
};

function draftRows(type: StudioType, output: StudioJobOutput, platforms: PlatformId[]): DraftRow[] {
  const format = STUDIO_FORMATS[type];
  const title = (output.title || "Untitled").slice(0, 280);
  const base = { kind: format.kind, title };

  switch (type) {
    case "social":
    case "image":
    case "video":
      return (output.variants ?? []).map((v) => ({
        ...base,
        platform: v.platform,
        channel: channelForPlatform(v.platform),
        title: (v.title && v.title !== `${PLATFORMS[v.platform].label} post`
          ? v.title
          : title
        ).slice(0, 280),
        body: v.body,
        hashtags: v.hashtags,
        meta: {
          platform: v.platform,
          chars: v.chars,
          ...(output.concept ? { concept: output.concept } : {}),
        },
      }));
    case "carousel":
      return (output.variants ?? []).map((v) => ({
        ...base,
        platform: v.platform,
        channel: channelForPlatform(v.platform),
        body: v.body,
        hashtags: v.hashtags,
        meta: {
          platform: v.platform,
          slides: output.slides ?? [],
          ...(output.carousel ? { carousel: output.carousel } : {}),
        },
      }));
    case "story": {
      const story = output.story;
      const text = story?.frames.length
        ? storyText(story.frames)
        : (output.concept ?? title).slice(0, 600);
      return platforms.map((p) => ({
        ...base,
        platform: p,
        channel: channelForPlatform(p),
        body: text,
        hashtags: [],
        meta: {
          platform: p,
          placement: "stories",
          story: {
            mode: story?.mode ?? "frames",
            theme: story?.theme ?? null,
            frames: story?.frames ?? [],
            ...(story?.spec ? { spec: story.spec } : {}),
            mentions: p === "instagram" ? (story?.mentions ?? []) : [],
            ...(story?.sourceContentId ? { source_content_id: story.sourceContentId } : {}),
          },
          ...(output.concept ? { concept: output.concept } : {}),
        },
      }));
    }
    case "ad":
      return platforms.map((p) => ({
        ...base,
        platform: p,
        channel: channelForPlatform(p),
        body: output.ads?.[0]?.primaryText ?? "",
        hashtags: [],
        meta: {
          platform: p,
          ad_variants: output.ads ?? [],
          ...(output.adObjective ? { ad_objective: output.adObjective } : {}),
          ...(output.adSearch ? { ad_search: output.adSearch } : {}),
        },
      }));
    case "script": {
      const p = platforms[0] ?? "instagram";
      const s = output.script!;
      return [
        {
          ...base,
          platform: p,
          channel: channelForPlatform(p),
          body: `${scriptToMarkdown(s)}\n\n---\n\n${s.caption}`,
          hashtags: [],
          meta: { platform: p, script: s },
        },
      ];
    }
    case "article": {
      const a = output.article!;
      return [
        {
          ...base,
          platform: null,
          channel: "blog",
          body: a.markdown,
          hashtags: [],
          meta: {
            article: {
              dek: a.dek,
              metaDescription: a.metaDescription,
              takeaways: a.takeaways,
              wordCount: a.wordCount,
              faq: a.faq ?? [],
              slug: a.slug ?? "",
              category: a.category ?? "",
              tags: a.tags ?? [],
            },
          },
        },
      ];
    }
  }
}

/** Walk a row to `pending` through legal transitions. */
function pathToPending(status: string): string[] | null {
  if (status === "pending") return [];
  if (!isContentStatus(status)) return null;
  if (canTransitionContent(status, "pending")) return ["pending"];
  if (canTransitionContent(status, "draft")) return ["draft", "pending"];
  return null;
}

/**
 * Create the group's content rows, or rewrite them in place for a
 * regenerate/refine (keeping a short version history). New rows start as
 * `draft` marked `studio_state: generating` and are revealed in Needs Approval
 * by `revealDrafts` once the job fully succeeds.
 */
async function writeDrafts(
  client: Db,
  job: JobRow,
  rows: DraftRow[],
  extraMeta: Record<string, unknown>,
  preserveExisting = false,
): Promise<string[]> {
  const format = STUDIO_FORMATS[job.type];
  const common = {
    studio_type: job.type,
    group_id: job.group_id,
    job_id: job.id,
    source: "studio",
    ...extraMeta,
  };

  const existingIds = job.content_item_ids ?? [];
  const existing = existingIds.length
    ? (((
        await client
          .from("content_items")
          .select("id, status, title, body, hashtags, meta")
          .in("id", existingIds)
          .eq("workspace_id", job.workspace_id)
      ).data ?? []) as Array<{
        id: string;
        status: string;
        title: string | null;
        body: string | null;
        hashtags: string[] | null;
        meta: unknown;
      }>)
    : [];

  const locked = existing.find((r) =>
    ["scheduled", "publishing", "published", "partial_failed"].includes(r.status),
  );
  if (locked) {
    throw new StudioJobError(
      409,
      "Part of this content is already scheduled or published. Unschedule it before regenerating.",
    );
  }

  const byPlatform = new Map(
    existing.map(
      (r) => [String((r.meta as Record<string, unknown> | null)?.platform ?? "none"), r] as const,
    ),
  );
  const ids: string[] = [];
  const now = new Date().toISOString();

  for (const row of rows) {
    const key = row.platform ?? "none";
    const current = byPlatform.get(key);
    const meta = { ...common, ...row.meta };
    if (current) {
      byPlatform.delete(key);
      if (preserveExisting) {
        ids.push(current.id);
        continue;
      }
      const prevMeta = (current.meta as Record<string, unknown> | null) ?? {};
      const versions = Array.isArray(prevMeta.versions) ? (prevMeta.versions as unknown[]) : [];
      const nextVersions = [
        {
          title: current.title,
          body: current.body,
          hashtags: current.hashtags,
          job_id: prevMeta.job_id ?? null,
          at: now,
        },
        ...versions,
      ].slice(0, MAX_VERSIONS);
      const steps = pathToPending(current.status) ?? ["draft", "pending"];
      // Content first (keeps whatever status is legal), then walk to pending.
      const { error } = await client
        .from("content_items")
        .update({
          title: row.title,
          body: row.body,
          hashtags: row.hashtags,
          channel: row.channel,
          meta: mergeMeta(prevMeta, { ...meta, versions: nextVersions, studio_state: "ready" }),
          ...(steps[0] === "draft" ? { status: "draft" } : {}),
        })
        .eq("id", current.id);
      if (error) throw new Error(`Couldn't update draft: ${error.message}`);
      if (steps.includes("pending")) {
        await client.from("content_items").update({ status: "pending" }).eq("id", current.id);
      }
      ids.push(current.id);
    } else {
      const { data, error } = await client
        .from("content_items")
        .insert({
          workspace_id: job.workspace_id,
          agent: format.agent,
          kind: row.kind,
          channel: row.channel,
          title: row.title,
          body: row.body,
          hashtags: row.hashtags,
          status: "draft",
          meta: { ...meta, studio_state: "generating" },
        })
        .select("id")
        .single();
      if (error || !data)
        throw new Error(`Couldn't save draft: ${error?.message ?? "insert failed"}`);
      ids.push((data as { id: string }).id);
    }
  }

  // Platforms the user removed on regenerate: drop unapproved rows.
  const removable = [...byPlatform.values()].filter((r) =>
    ["draft", "pending", "rejected", "failed"].includes(r.status),
  );
  if (removable.length) {
    await client
      .from("content_items")
      .delete()
      .in(
        "id",
        removable.map((r) => r.id),
      );
  }
  return ids;
}

/**
 * Surface a finished group in the pipeline: in Review, or straight in Ready when
 * the user approved the draft it was made from.
 */
async function revealDrafts(
  client: Db,
  workspaceId: string,
  ids: string[],
  approve = false,
  finishedVideo?: { assetId: string; jobId: string },
) {
  if (!ids.length) return;
  const { data } = await client
    .from("content_items")
    .select("id, status, meta, kind, channel, media_url")
    .in("id", ids)
    .eq("workspace_id", workspaceId);
  for (const row of (data ?? []) as Array<{
    id: string;
    status: string;
    meta: unknown;
    kind: string | null;
    channel: string | null;
    media_url: string | null;
  }>) {
    const existingMeta = row.meta as Record<string, unknown> | null;
    // A Pin that isn't one picture waits in Review instead of being approved.
    const canApprove = approve && !pinIssue({ ...row, meta: existingMeta });
    const meta = mergeMeta(row.meta, {
      studio_state: "ready",
      ...(finishedVideo && existingMeta?.asset_id === finishedVideo.assetId
        ? { storyboard_preview: false, job_id: finishedVideo.jobId }
        : {}),
    });
    const { error } = await client
      .from("content_items")
      .update({
        meta,
        ...(canApprove && (row.status === "draft" || row.status === "pending")
          ? { status: "approved" }
          : row.status === "draft"
            ? { status: "pending" }
            : {}),
      })
      .eq("id", row.id);
    if (error) console.warn("[studio] reveal failed", row.id, error.message);
  }
  scoreDraftsSoon(workspaceId, ids);
}

/**
 * Audience (ADR-0031): a quick score for what was just written, after the
 * response is sent. It reads the drafts and writes only its own table, so it
 * can never change a job, a draft or the job's charge. Any failure just means
 * there is no score yet.
 */
function scoreDraftsSoon(workspaceId: string, contentItemIds: string[]) {
  if (!isAudienceAutoScoreEnabled(workspaceId)) return;
  const userId = getRequestScope().userId ?? null;
  const run = () =>
    import("@/server/audience/service.server")
      .then((m) => m.autoScore({ workspaceId, userId, contentItemIds }))
      .catch(() => undefined);
  try {
    after(run);
  } catch {
    // No request to wait behind (a worker or a test): run it detached.
    void run();
  }
}

/** The text draft this post was made from: retire it now that the post exists. */
async function retireSourceDraft(
  client: Db,
  workspaceId: string,
  contentId: string | undefined,
  jobId: string,
) {
  if (!contentId) return;
  const { data } = await client
    .from("content_items")
    .select("id, status, meta")
    .eq("id", contentId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const row = data as { id: string; status: string; meta: unknown } | null;
  if (!row) return;
  const meta = mergeMeta(row.meta, { converted_to_job: jobId, converting_job: null });
  // Lifecycle: draft → pending → rejected.
  if (row.status === "draft") {
    await client.from("content_items").update({ status: "pending" }).eq("id", row.id);
  }
  const retire = row.status === "draft" || row.status === "pending";
  const { error } = await client
    .from("content_items")
    .update({ meta, ...(retire ? { status: "rejected" } : {}) })
    .eq("id", row.id);
  if (error) console.warn("[studio] retire source draft failed", row.id, error.message);
}

async function markDraftsFailed(client: Db, workspaceId: string, ids: string[]) {
  if (!ids.length) return;
  const { data } = await client
    .from("content_items")
    .select("id, meta")
    .in("id", ids)
    .eq("workspace_id", workspaceId);
  for (const row of (data ?? []) as Array<{ id: string; meta: unknown }>) {
    const meta = row.meta as Record<string, unknown> | null;
    if (meta?.studio_state !== "generating") continue;
    await client
      .from("content_items")
      .update({ meta: mergeMeta(meta, { studio_state: "failed" }) })
      .eq("id", row.id);
  }
}

/* ───────────────────────── style ───────────────────────── */

/**
 * The brand's look (Brand DNA → Look & voice) plus the server's Brand DNA.
 * Never throws: a look that can't be loaded means Brand DNA facts only, not a
 * failed job.
 */
async function loadJobLook(workspaceId: string): Promise<LoadedLook | null> {
  try {
    return await loadBrandLook(workspaceId);
  } catch (error) {
    console.error("[studio] look load failed, using Brand DNA only", error);
    return null;
  }
}

/* ───────────────────────── carousel look ───────────────────────── */

function siteLabel(website: string | null | undefined): string | undefined {
  if (!website) return undefined;
  try {
    const host = new URL(/^https?:\/\//i.test(website) ? website : `https://${website}`).hostname;
    return host.replace(/^www\./, "").slice(0, 60) || undefined;
  } catch {
    return undefined;
  }
}

/**
 * How this carousel looks. A revision keeps the look its draft had; a new
 * carousel keeps the brand's layout and takes a colourway and motif the last
 * carousel didn't use, so the profile is consistent without repeating itself.
 */
function carouselSpec(args: {
  job: JobRow;
  input: CreateJobInput;
  ctx: StudioContext;
  dna: Record<string, unknown> | null;
  parent: JobRow | null;
  structure: string;
  ratio: AspectRatio;
}): CarouselSpecOutput {
  const { job, input, ctx, dna, parent } = args;
  const brand = ctx.brandName.slice(0, 60);
  const site = siteLabel(ctx.website);
  const kept = parent?.output?.carousel;
  const keptDesign = safeDesign(kept?.design);
  const keptTheme = safeTheme(kept?.theme);
  if (input.refine && keptDesign && keptTheme) {
    return { ...kept, design: keptDesign, theme: keptTheme, brand, site, ratio: args.ratio };
  }
  const palette = ctx.style
    ? ctx.style.visual.palette
    : paletteFromDnaColors((dna?.colors as never) ?? null);
  const dnaFonts = Array.isArray(dna?.fonts) ? (dna.fonts as string[]) : [];
  const ownFonts = ctx.style?.visual.typography ?? {
    heading: dnaFonts[0],
    body: dnaFonts[1] ?? dnaFonts[0],
  };
  // Type pack (ADR-0053): with no display face of its own, the brand's type
  // voice draws the slides instead of the Inter fallback.
  const voice = brandTypeChoice({
    workspaceId: job.workspace_id,
    ctx,
    skills: creativeSkillsFor(job.workspace_id),
  });
  const fonts = voice ? typeVoiceFonts(voice) : ownFonts;
  const picked = pickCarouselDesign({
    profileKey: `${job.workspace_id}:brand`,
    seed: input.idempotencyKey,
    previous: ctx.recent.filter((r) => r.type === "carousel" && r.design).map((r) => r.design),
    palette,
    structure: args.structure,
    lean: { colorway: ctx.taste?.lean.colorway, motif: ctx.taste?.lean.motif },
  });
  if (ctx.visualTaste?.direction.lockTheme) {
    Object.assign(picked, {
      look: ctx.visualTaste.direction.layout,
      colorway: ctx.visualTaste.direction.colorway,
      motif: ctx.visualTaste.direction.motif,
    });
  }
  const design: CarouselDesign = input.controls.seamless
    ? { ...picked, flow: "seamless" }
    : ctx.visualTaste?.direction.composed
      ? { ...picked, flow: "composed" }
      : picked;
  return {
    structure: args.structure,
    design,
    theme: carouselTheme({ palette, fonts, colorway: design.colorway }),
    brand,
    site,
    ratio: args.ratio,
  };
}

/**
 * How this Story looks: the brand's carousel look (one profile, one hand),
 * with a colourway and motif the last Story didn't use. A revision keeps it.
 */
function storyLook(args: {
  job: JobRow;
  input: CreateJobInput;
  ctx: StudioContext;
  dna: Record<string, unknown> | null;
  parent: JobRow | null;
}): CarouselSpecOutput {
  const kept = args.parent?.output?.story?.spec;
  const keptDesign = safeDesign(kept?.design);
  const keptTheme = safeTheme(kept?.theme);
  const brand = args.ctx.brandName.slice(0, 60);
  const site = siteLabel(args.ctx.website);
  if (args.input.refine && kept && keptDesign && keptTheme) {
    return { ...kept, design: keptDesign, theme: keptTheme, brand, site, ratio: "9:16" };
  }
  const palette = args.ctx.style
    ? args.ctx.style.visual.palette
    : paletteFromDnaColors((args.dna?.colors as never) ?? null);
  const dnaFonts = Array.isArray(args.dna?.fonts) ? (args.dna.fonts as string[]) : [];
  const voice = brandTypeChoice({
    workspaceId: args.job.workspace_id,
    ctx: args.ctx,
    skills: creativeSkillsFor(args.job.workspace_id),
  });
  const fonts = voice
    ? typeVoiceFonts(voice)
    : (args.ctx.style?.visual.typography ?? {
        heading: dnaFonts[0],
        body: dnaFonts[1] ?? dnaFonts[0],
      });
  const design = pickCarouselDesign({
    profileKey: `${args.job.workspace_id}:brand`,
    seed: args.input.idempotencyKey,
    previous: args.ctx.recent.filter((r) => r.type === "story" && r.design).map((r) => r.design),
    palette,
    lean: { colorway: args.ctx.taste?.lean.colorway, motif: args.ctx.taste?.lean.motif },
  });
  if (args.ctx.visualTaste?.direction.lockTheme) {
    Object.assign(design, {
      look: args.ctx.visualTaste.direction.layout,
      colorway: args.ctx.visualTaste.direction.colorway,
      motif: args.ctx.visualTaste.direction.motif,
    });
  }
  return {
    design,
    theme: carouselTheme({ palette, fonts, colorway: design.colorway }),
    brand,
    site,
    ratio: "9:16",
  };
}

/** A repurposed source piece, read through the job's own client and workspace. */
async function loadSource(
  client: Db,
  workspaceId: string,
  id: string | undefined,
): Promise<{ title: string; body: string; kind: string; imagePath: string | null } | null> {
  if (!id) return null;
  const { data } = await client
    .from("content_items")
    .select("id, kind, title, body, meta")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const row = data as {
    kind: string;
    title: string | null;
    body: string | null;
    meta: unknown;
  } | null;
  if (!row) throw new StudioJobError(404, "The piece you're making this from no longer exists.");
  const meta = (row.meta ?? {}) as Record<string, unknown>;
  const first =
    Array.isArray(meta.asset_storage_paths) && typeof meta.asset_storage_paths[0] === "string"
      ? meta.asset_storage_paths[0]
      : meta.asset_storage_path;
  const imagePath =
    meta.media_type !== "video" && isWorkspaceStoragePath(first, workspaceId)
      ? (first as string)
      : null;
  const slides = Array.isArray(meta.slides)
    ? (meta.slides as Array<Record<string, unknown>>)
        .map((s) => [s.heading, s.body].filter((x) => typeof x === "string").join(": "))
        .join("\n")
    : "";
  return {
    title: (row.title ?? "").slice(0, 200),
    body: [slides, row.body ?? ""].filter(Boolean).join("\n\n").slice(0, 4000),
    kind: row.kind,
    imagePath,
  };
}

/* ───────────────────────── media ───────────────────────── */

function brandLite(brand: CreateJobInput["brand"]): BrandDnaLite | null {
  return (brand ?? null) as BrandDnaLite | null;
}

/**
 * Tell the image model what the attached brand examples are (ADR-0048). The
 * learned style's examples come first among the visual references; a person's
 * own picked pictures lead instead and keep their own instruction.
 */
function withStyleReferences(
  look: ImageStyleInput | null,
  taste: VisualSnapshot | null,
  supplied: number,
): ImageStyleInput | null {
  if (!look || !taste || supplied) return look;
  const count = taste.references.filter(
    (r) => r.purpose === "style" || r.purpose === "inspiration",
  ).length;
  if (!count) return look;
  const adherence = taste.direction.adherence ?? "light";
  return {
    ...look,
    references: {
      count,
      strength: adherence === "strict" ? "exact" : adherence === "close" ? "close" : "world",
    },
  };
}

function imagePrompt(args: {
  body: string;
  title: string;
  brand: BrandDnaLite | null;
  ctx: StudioContext;
  platform: PlatformId | null;
  ratio: AspectRatio;
  seed: string;
  variationKey?: string;
  extra?: string;
  style?: ImageStyleInput | null;
  artDirection?: ArchetypeId | null;
  avoidArtDirections?: ArchetypeId[];
  noText?: boolean;
  onImageText?: string | null;
  /** The visual brief's scene: drawn as written, never treated as the post's copy. */
  scene?: string | null;
  /** The kind of post (categories.ts): native or designed look, meme layout. */
  category?: Category | null;
  memeLayout?: string | null;
  onImageLines?: string[] | null;
  /** Round 10 (pack `type`): describe the brand's face in words, never by name. */
  describeType?: boolean;
}): string {
  // The shared builder knows three canvases; 4:5 composes like square with a
  // taller safe area.
  const size =
    args.ratio === "16:9" ? "1792x1024" : args.ratio === "9:16" ? "1024x1792" : "1024x1024";
  const built = buildImagePromptDetailed({
    postBody: args.body,
    postTitle: args.title,
    scene: args.scene,
    category: args.category,
    memeLayout: args.memeLayout,
    onImageLines: args.onImageLines,
    brand: args.brand,
    workspaceName: args.ctx.brandName,
    platform: args.platform,
    size,
    seedKey: args.seed,
    variationKey: args.variationKey,
    style: args.style,
    artDirection: args.artDirection,
    avoidArtDirections: args.avoidArtDirections,
    noText: args.noText,
    onImageText: args.onImageText,
    describeType: args.describeType,
  }).prompt;
  // The revision note, "no words", the source-photo rule and the brand's
  // visual rules go first: the built prompt alone is near the image model's
  // limit, and anything after it used to be cut off.
  return fitImagePrompt({
    must: [
      args.extra,
      args.ctx.visualTaste?.rules ?? args.ctx.visualFeedbackRules,
      args.ratio === "4:5"
        ? "Portrait 4:5 composition: keep the subject centered with generous top and bottom margins."
        : null,
    ],
    body: built,
  });
}

/**
 * A new AI video planned as a storyboard of whole clips (src/lib/studio/video/),
 * or null for everything else (and for a workspace with the flag off).
 */
function studioVideoPlan(
  workspaceId: string,
  type: StudioType,
  controls: CreateJobInput["controls"],
) {
  if (!isAiVideo(type, controls) || !isVideoStoryboardEnabled(workspaceId)) return null;
  const kind = controls.videoKind;
  if (!kind || kind === "motion-post") return null;
  const model = controls.videoModelKey ?? STUDIO_VIDEO_MODEL;
  return {
    kind,
    model,
    plan: clipPlan(controls.durationSec ?? clipSeconds(model), model),
    people: controls.videoPeople ?? videoKind(kind).people,
  };
}

/** A video job's voiceover is planned only when someone asked for a voice. */
function videoVoice(input: CreateJobInput): boolean {
  return (
    input.controls.audio !== false &&
    wantsVoiceover({ brief: input.intent.brief, script: !!input.intent.sourceScript })
  );
}

/**
 * The video opens on a photo: one the person chose, or (product kinds) the
 * catalogue product's own main photo (video/opening-frame.ts `openingPhotoFor`).
 */
function opensOnChosenPhoto(kind: VideoKindId, controls: CreateJobInput["controls"]): boolean {
  return openingPhotoFor(kind, controls) !== null;
}

/**
 * The opening a storyboard video is planned on (video/hooks.ts): one that
 * fits, not the brand's last two; the job id keeps it the same on a retry.
 */
function videoHookFor(
  jobId: string,
  ctx: StudioContext,
  planned: { kind: VideoKindId; people: PeopleRule } | null,
) {
  if (!planned) return null;
  return pickVideoHook(
    planned.kind,
    planned.people,
    ctx.recent.map((item) => item.videoHook),
    jobId,
  );
}

/** The model's storyboard fitted to the clips that will be made, and its shot lines. */
function shapeVideoPlan(
  workspaceId: string,
  type: StudioType,
  input: CreateJobInput,
  parsed: Record<string, unknown>,
  seed: { jobId: string; ctx: StudioContext },
): { concept: string; videoPlan: NonNullable<StudioJobOutput["videoPlan"]> } | null {
  const planned = studioVideoPlan(workspaceId, type, input.controls);
  if (!planned || !parsed.storyboard) return null;
  const voice = videoVoice(input);
  const fitted = tidyOnScreen(
    fitStoryboard(parsed.storyboard as VideoStoryboard, planned.plan),
    planned.kind,
  );
  // Code decides whether anything is spoken: unasked voiceover words are dropped.
  const storyboard = voice
    ? fitted
    : { ...fitted, clips: fitted.clips.map((clip) => ({ ...clip, voiceover: "" })) };
  return {
    concept: storyboardSummary(storyboard, planned.plan),
    videoPlan: {
      kind: planned.kind,
      model: planned.model,
      clipSeconds: planned.plan.map((clip) => clip.seconds),
      storyboard,
      people: planned.people,
      voice,
      hook: videoHookFor(seed.jobId, seed.ctx, planned)?.id,
    },
  };
}

function videoPrompt(
  concept: string,
  ctx: StudioContext,
  ratio: AspectRatio,
  seconds: number,
): string {
  return [
    `Create a ${seconds}-second branded marketing video for ${ctx.brandName}. Aspect ratio ${ratio}.`,
    concept,
    "Follow the supplied shot plan and scene order, retaining its timestamps and any supplied voiceover. Keep the same product, setting and visual identity across shots. Use motivated cuts only, natural motion and believable materials.",
    "Avoid generic AI video tells: morphing products, warped hands, drifting logos, incoherent cuts, impossible camera movement, simulated social UI, or stock footage aesthetics.",
    `How a short video ad works:\n${VIDEO_AD_RULES.map((rule) => `- ${rule}`).join("\n")}`,
    "Keep on-screen text to at most one short verified phrase; if it cannot be spelled perfectly, use no text. No gibberish, watermarks, invented claims, or other brands' logos.",
    ctx.style ? videoStyleBlock(ctx.style) : "",
    ctx.brandText ? `Brand context:\n${(ctx.visualBrandText ?? ctx.brandText).slice(0, 1200)}` : "",
    ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * A new AI video made from its storyboard: one prompt per whole clip, each
 * carrying the full bible; story kinds chain each clip from the last frame
 * of the one before; a post's picture is framed whole for the video's shape
 * and opens the first clip. The checks and the ending run when it finishes.
 */
/** Layouts of the brand's latest motion graphics, newest first, so the next one differs. */
async function recentMotionLayouts(client: Db, workspaceId: string): Promise<string[]> {
  const { data } = await client
    .from("assets")
    .select("metadata")
    .eq("workspace_id", workspaceId)
    .eq("metadata->>video_mode", "motion")
    .order("created_at", { ascending: false })
    .limit(4);
  return (data ?? [])
    .map((row) => (row.metadata as { motion_layout?: unknown } | null)?.motion_layout)
    .filter((layout): layout is string => typeof layout === "string");
}

/** Said to the video model when the person didn't ask for the logo. */
const NO_VIDEO_LOGO =
  "No logo, badge or watermark in any corner of the video, and none added. The product's own printed label stays as it is.";

/** Where the brand's posts carry the code-placed logo, or null when they carry none. */
function postBadgeCorner(
  ctx: StudioContext,
  brand: { logoUrl?: string | null } | null | undefined,
): LogoCorner | null {
  const look = ctx.style ? imageStyleInput(ctx.style) : null;
  if (look?.useLogo !== true || !brand?.logoUrl?.trim()) return null;
  return look?.logoCorner ?? "bottom-right";
}

/**
 * The first frame of a video made from a post: recreated at the video's
 * shape and checked (openingFrameForVideo), saved and signed. `url` is null
 * when the recreation failed its checks and the post should lead as a
 * reference instead, unless `wholeIfNotRecreated` asks for the post shown
 * whole on the video's canvas.
 */
async function prepareOpeningFrame(a: {
  client: Db;
  job: JobRow;
  path: string;
  url: string;
  ratio: string;
  brandName: string;
  keepLogo: boolean;
  badgeCorner: LogoCorner | null;
  wholeIfNotRecreated?: boolean;
  /** A catalogue product's own photo: only its background is extended. */
  subject?: "post" | "product";
}): Promise<{ path: string | null; url: string | null }> {
  const downloaded = await downloadAssetObject(a.client, a.path);
  if (downloaded.error || !downloaded.data)
    throw new StudioJobError(503, "Could not open the post's picture. Try again.");
  const picture = Buffer.from(await downloaded.data.arrayBuffer());
  const opening = await openingFrameForVideo({
    picture,
    pictureUrl: a.url,
    ratio: a.ratio,
    brandName: a.brandName,
    keepLogo: a.keepLogo,
    badgeCorner: a.badgeCorner,
    subject: a.subject,
  });
  const frame =
    opening.frame ?? (a.wholeIfNotRecreated ? await frameForVideo(picture, a.ratio) : null);
  if (!frame) return { path: null, url: null };
  const saved = await persistAsset({
    workspaceId: a.job.workspace_id,
    idempotencyKey: `video-first-frame:${a.job.id}:${a.job.attempt}`,
    bytes: frame,
    assetType: "image",
    mimeType: "image/jpeg",
    metadata: {
      source: "video_first_frame",
      job_id: a.job.id,
      opening_fit: opening.frame ? opening.fit : "whole",
      ...(opening.note ? { opening_note: opening.note.slice(0, 300) } : {}),
    },
  });
  if (!saved.ok || !saved.asset.storage_path)
    throw new StudioJobError(503, "Could not prepare the post's picture. Try again.");
  const url = await signAssetPath(saved.asset.storage_path, 6 * 3600);
  if (!url) throw new StudioJobError(503, "Could not prepare the post's picture.");
  return { path: saved.asset.storage_path, url };
}

async function startStoryboardVideo(a: {
  client: Db;
  job: JobRow;
  input: CreateJobInput;
  ctx: StudioContext;
  plan: NonNullable<StudioJobOutput["videoPlan"]>;
  platforms: PlatformId[];
  ratio: AspectRatio;
  sourceImagePath: string | null;
  referenceUrl: string | null;
  referencePath: string | null;
  supplied: { url: string; storagePath: string }[];
  approved: string[];
  notes: (string | undefined)[];
  /** The corner a code-placed logo usually sits in on the brand's posts, if it has a logo. */
  postBadgeCorner?: LogoCorner | null;
}): Promise<ProviderTask> {
  const { job, input, ctx, plan } = a;
  const kind = videoKind(plan.kind);
  let start = 0;
  const clips = plan.clipSeconds.map((seconds) => {
    const clip = { start, seconds };
    start += seconds;
    return clip;
  });
  // The picture the video opens on: the post's own, or the photo the person
  // chose to bring to life. Framed whole for the video's shape.
  // A product film opens on a chosen photo only when it is not a catalogue
  // product's (those are references for the product's look, not the opening).
  const picturePath =
    a.sourceImagePath ??
    (opensOnChosenPhoto(plan.kind, input.controls) ? a.supplied[0]?.storagePath : null);
  let firstFramePath: string | undefined;
  let firstFrameUrl: string | null = null;
  // A post recreated at the video's shape failed its checks: it leads as a
  // reference instead, so the video fills the screen rather than sit on bars.
  let postReferenceUrl: string | null = null;
  const keepLogo = wantsLogoInVideo(input.intent.brief);
  if (picturePath && a.sourceImagePath) {
    // A post: recreated at the video's shape (badge cleared unless asked for)
    // and checked before any video is paid for.
    const postUrl = await signAssetPath(a.sourceImagePath, 6 * 3600);
    if (!postUrl) throw new StudioJobError(503, "Could not open the post's picture. Try again.");
    const opening = await prepareOpeningFrame({
      client: a.client,
      job,
      path: a.sourceImagePath,
      url: postUrl,
      ratio: a.ratio,
      brandName: ctx.brandName,
      keepLogo,
      badgeCorner: a.postBadgeCorner ?? null,
      // A living picture is that picture: it must open on it, whole if need be.
      wholeIfNotRecreated: plan.kind === "living-picture",
    });
    firstFramePath = opening.path ?? undefined;
    firstFrameUrl = opening.url;
    if (!opening.url) postReferenceUrl = postUrl;
  } else if (picturePath && openingPhotoFor(plan.kind, input.controls) === "product") {
    // A product video opens on the product's own photo, framed like a post:
    // the same shape or a thin zoom as it is, another shape with only its
    // background extended and checked; if that fails, the photo stays a
    // reference (it is among the approved references) and nothing opens on bars.
    const opening = await prepareOpeningFrame({
      client: a.client,
      job,
      path: picturePath,
      url: a.supplied[0].url,
      ratio: a.ratio,
      brandName: ctx.brandName,
      keepLogo,
      badgeCorner: null,
      subject: "product",
    });
    firstFramePath = opening.path ?? undefined;
    firstFrameUrl = opening.url;
  } else if (picturePath) {
    // The person's own photo is never redrawn: a thin edge is zoomed off, any
    // other shape is shown whole.
    const downloaded = await downloadAssetObject(a.client, picturePath);
    if (downloaded.error || !downloaded.data)
      throw new StudioJobError(503, "Could not open the post's picture. Try again.");
    const framed = await frameForVideo(Buffer.from(await downloaded.data.arrayBuffer()), a.ratio);
    const saved = await persistAsset({
      workspaceId: job.workspace_id,
      idempotencyKey: `video-first-frame:${job.id}:${job.attempt}`,
      bytes: framed,
      assetType: "image",
      mimeType: "image/jpeg",
      metadata: { source: "video_first_frame", job_id: job.id },
    });
    if (!saved.ok || !saved.asset.storage_path)
      throw new StudioJobError(503, "Could not prepare the post's picture. Try again.");
    firstFramePath = saved.asset.storage_path;
    firstFrameUrl = await signAssetPath(firstFramePath, 6 * 3600);
    if (!firstFrameUrl) throw new StudioJobError(503, "Could not prepare the post's picture.");
  }
  // The person's closing still: only for a kind that opens on its picture and
  // would otherwise return to it (video/end-frame.ts), checked against the
  // workspace like every chosen photo and framed the same way.
  let lastFramePath: string | undefined;
  let lastFrameUrl: string | null = null;
  if (firstFrameUrl && input.controls.endFrameAssetId && acceptsEndFrame(plan.kind)) {
    const [end] = await resolveStudioReferences(a.client, job.workspace_id, [
      input.controls.endFrameAssetId,
    ]);
    const downloaded = await downloadAssetObject(a.client, end.storagePath);
    if (downloaded.error || !downloaded.data)
      throw new StudioJobError(503, "Could not open the end frame. Try again.");
    const framed = await frameForVideo(Buffer.from(await downloaded.data.arrayBuffer()), a.ratio);
    const saved = await persistAsset({
      workspaceId: job.workspace_id,
      idempotencyKey: `video-last-frame:${job.id}:${job.attempt}`,
      bytes: framed,
      assetType: "image",
      mimeType: "image/jpeg",
      metadata: { source: "video_last_frame", job_id: job.id },
    });
    if (!saved.ok || !saved.asset.storage_path)
      throw new StudioJobError(503, "Could not prepare the end frame. Try again.");
    lastFramePath = saved.asset.storage_path;
    lastFrameUrl = await signAssetPath(lastFramePath, 6 * 3600);
    if (!lastFrameUrl) throw new StudioJobError(503, "Could not prepare the end frame.");
  }
  const lead = firstFrameUrl
    ? [firstFrameUrl]
    : postReferenceUrl
      ? [postReferenceUrl]
      : a.referenceUrl
        ? [a.referenceUrl]
        : [];
  // A living picture keeps to its picture alone; a video from a post adds
  // only the person's own photos; anything else also gets the brand's
  // approved style references.
  const rest =
    plan.kind === "living-picture"
      ? []
      : a.sourceImagePath
        ? a.supplied.map((reference) => reference.url)
        : a.approved;
  // The post as a reference (not the first frame): say so, and fill the frame.
  const postLeadNote = postReferenceUrl
    ? "The first image is the brand's post: keep its product, colours and look, made as a full-screen video at this shape. Fill the whole frame; no bars, borders or a picture inside a picture."
    : "";
  const imageUrls = [...new Set([...lead, ...rest])].slice(0, 4);
  const own = new Set([...lead, ...a.supplied.map((reference) => reference.url)]);
  const styleReferenceCount = imageUrls.filter((url) => !own.has(url)).length;
  const audio = input.controls.audio ?? true;
  const chained = kind.join === "chain" && clips.length > 1;
  const extra = [
    ctx.style ? videoStyleBlock(ctx.style) : "",
    platformVideoNote(a.platforms),
    ctx.brandText ? `Brand context:\n${(ctx.visualBrandText ?? ctx.brandText).slice(0, 900)}` : "",
    ctx.visualTaste?.rules ?? ctx.visualFeedbackRules ?? "",
    ...a.notes,
    lastFrameUrl ? END_FRAME_NOTE : "",
    postLeadNote,
    keepLogo ? "" : NO_VIDEO_LOGO,
  ].filter((note): note is string => !!note);
  const script = input.intent.sourceScript;
  const total = clips.reduce((sum, clip) => sum + clip.seconds, 0);
  // The voice reads the storyboard's exact words and the music is made for
  // the video's length; both are mixed in after the checks. Fails open.
  const soundtrack = audio
    ? await startSoundtrack({
        seconds: total,
        voiceLines: plan.voice
          ? plan.storyboard.clips.map((clip) => clip.voiceover ?? "").filter(Boolean)
          : undefined,
        brandVoice: ctx.style?.writing?.voice,
        // The brand's content language (dna.look.writing.language): its words, its voice.
        language: ctx.style?.writing?.language,
        music: {
          mood: musicMood(`${ctx.style?.video.music ?? ""} ${plan.storyboard.logline}`),
          look: ctx.style?.video.music,
          title: ctx.brandName,
        },
        seed: job.workspace_id,
      }).catch(() => ({}) as SoundtrackTasks)
    : ({} as SoundtrackTasks);
  const prompts = plan.storyboard.clips.map((_, i) =>
    clipPrompt(plan.storyboard, i, {
      kind: plan.kind,
      plan: clips,
      brandName: ctx.brandName,
      ratio: a.ratio,
      chained,
      fromPicture: !!firstFrameUrl,
      keepLogo,
      productPhoto: !!input.controls.productId && a.supplied.length > 0,
      opensOnProduct:
        !a.sourceImagePath && openingPhotoFor(plan.kind, input.controls) === "product",
      audio,
      people: plan.people,
      // A made voiceover reads the words; the video model then doesn't speak.
      voice: plan.voice && !soundtrack.voice,
      soundLook: ctx.style?.video.music,
      // The storyboard's words are drawn on the finished video by code.
      wordsByCode: true,
      // A reviewed script's own words reach the clip they belong to, exactly.
      extra: [
        ...(script ? [sourceScriptClipDirection(script, clips[i], start, audio)] : []),
        ...extra,
      ].filter((note): note is string => !!note),
    }),
  );
  const settings = {
    modelKey: (input.controls.videoModelKey ?? STUDIO_VIDEO_MODEL) as UgcModelKey,
    durationSec: start,
    aspectRatio: a.ratio,
    resolution: input.controls.videoQuote?.resolution ?? input.controls.videoResolution ?? "720P",
    audio,
  };
  const composed = {
    clipPrompts: prompts,
    chain: chained,
    dissolve: kind.join === "cut" && clips.length > 1,
  };
  // The picture is the real first frame, not a look-alike reference; a kind
  // that ends on its source settles back on it, so the ending meets it exactly.
  // A chosen end frame takes the place of that return.
  const loopsToSource = !!firstFrameUrl && !lastFrameUrl && kind.ending === "back-to-source";
  const started = await startStudioVideo({
    ...settings,
    prompt: prompts[0],
    imageUrls,
    styleReferenceCount,
    firstFrame: !!firstFrameUrl,
    lastFrameUrl: lastFrameUrl ?? (loopsToSource ? firstFrameUrl! : undefined),
    clips: prompts.map((prompt, i) => ({ seconds: clips[i].seconds, prompt })),
    chain: chained
      ? {
          workspaceId: job.workspace_id,
          key: `${job.id}:${job.attempt}`,
          leadImages: firstFrameUrl ? 1 : 0,
        }
      : undefined,
    dissolve: composed.dissolve,
  });
  return {
    slot: "main",
    kind: "video",
    ratio: a.ratio,
    prompt: prompts.join("\n\n"),
    startedAt: Date.now(),
    state: "pending",
    fallbacks: [],
    video: {
      ...settings,
      imagePaths: [
        ...new Set(
          [
            firstFramePath,
            a.referencePath,
            ...(plan.kind === "living-picture" ? [] : a.supplied.map((r) => r.storagePath)),
          ].filter((path): path is string => !!path),
        ),
      ],
      styleReferences: styleReferenceCount > 0,
      ...composed,
      firstFramePath,
      loopsToSource,
      ...(lastFramePath ? { lastFramePath } : {}),
      wordStyle: {
        font: ctx.style?.visual.typography?.heading,
        accent: ctx.style?.visual.palette.accent,
      },
      ...(soundtrack.voice || soundtrack.music ? { soundtrack } : {}),
      ...(kind.ending === "end-card"
        ? {
            endCardStyle: {
              brandName: ctx.brandName,
              background: ctx.style?.visual.palette.primary ?? "#111111",
              ink: ctx.style?.visual.palette.background ?? "#ffffff",
              accent: ctx.style?.visual.palette.accent,
              font: ctx.style?.visual.typography?.heading,
            },
          }
        : {}),
    },
    ...started,
  };
}

async function startMedia(args: {
  client: Db;
  job: JobRow;
  input: CreateJobInput;
  ctx: StudioContext;
  output: StudioJobOutput;
  platforms: PlatformId[];
  referenceUrl?: string | null;
  referencePath?: string | null;
  /** A video made from a finished post: that post's picture, checked against the workspace. */
  sourceImagePath?: string | null;
  /** An edit of a photo design: the design layer it was made from. */
  previousLayerPath?: string | null;
  /** A product hero poster: the product's stored facts and the staging decided for it. */
  hero?: { product: HeroProduct & { id: string }; staging: string | null } | null;
  style?: LoadedLook | null;
}): Promise<ProviderTask[]> {
  const { job, input, ctx, output, platforms } = args;
  const ratio =
    input.controls.videoModelKey &&
    !input.controls.videoPreview &&
    (job.type === "video" || (job.type === "story" && input.controls.storyMode === "video"))
      ? (input.controls.videoQuote?.aspectRatio ?? mediaRatio(job.type, input, platforms))
      : mediaRatio(job.type, input, platforms);
  const seed = job.group_id;
  const variationKey = `${job.attempt}:${job.idempotency_key}`;
  // The server's own Brand DNA; the browser copy is only a fallback for a
  // workspace whose DNA hasn't been saved yet.
  const serverDna = args.style?.dna && Object.keys(args.style.dna).length ? args.style.dna : null;
  const brand = brandLite((serverDna ?? input.brand) as CreateJobInput["brand"]);
  const styled = brand;
  const refineNote =
    input.refine && (["media", "all"].includes(input.refine.target) || seriesEditSlot(input))
      ? `Revision request: ${input.refine.instruction}`
      : undefined;
  const visualAvoidance = input.refine
    ? undefined
    : ctx.recent
        .filter((item) => item.type === job.type && item.excerpt)
        .slice(0, 4)
        .map((item) => `- ${item.excerpt}`)
        .join("\n");
  const noveltyNote = visualAvoidance
    ? `Recent visual concepts to avoid repeating; preserve the brand identity while changing the scene and focal idea:\n${visualAvoidance}`
    : undefined;
  const suppliedReferences = await resolveStudioReferences(
    db(args.client),
    job.workspace_id,
    input.controls.referenceAssetIds,
  );
  const approvedReferences = [
    ...new Set([
      ...suppliedReferences.map((reference) => reference.url),
      ...(await resolveVisualReferenceUrls(job.workspace_id, output.visualTaste ?? null)),
    ]),
  ].slice(0, 4);
  if (output.visualTaste?.references.length && !approvedReferences.length)
    output.warnings = [
      ...new Set([
        ...(output.warnings ?? []),
        "Visual reference images were unavailable. Saved brand guidance was still applied.",
      ]),
    ];
  const withReferences = (lead: string[], rest: string[]) => ({
    urls: [...new Set([...lead, ...rest])].slice(0, 4),
  });

  // The brand's own clips, or its photos, put together into the video. The
  // footage is never redrawn; the image model only designs the opening and
  // the end card.
  const videoMode = input.controls.videoMode;
  if (
    job.type === "video" &&
    (videoMode === "brand" ||
      videoMode === "recap" ||
      videoMode === "site" ||
      videoMode === "motion")
  ) {
    if (videoMode !== "motion" && !isClipEditEnabled(job.workspace_id))
      throw new StudioJobError(404, "Making videos from your own clips isn't available here.");
    const look = ctx.style ? imageStyleInput(ctx.style) : null;
    // A video carries the logo only when the person asks for it.
    const logoUrl = !wantsLogoInVideo(input.intent.brief) ? null : brand?.logoUrl?.trim() || null;
    const motion = videoMode === "recap" ? (input.controls.recapMotion ?? "camera") : undefined;
    const tasks: ProviderTask[] = [];
    if (motion === "ai") {
      // Each photo animated as its own short clip; the recap waits for them.
      const settings = {
        modelKey: input.controls.videoModelKey,
        durationSec: RECAP_AI_SECONDS,
        aspectRatio: ratio,
        // Priced at this resolution (src/lib/studio/short-clip.ts).
        resolution:
          input.controls.videoResolution === "1080P" ? ("1080P" as const) : ("720P" as const),
        audio: false,
      };
      // Started a few at a time (video/parallel.ts), in slot order.
      const prompt = videoPrompt(
        [animateImageDirection(RECAP_AI_SECONDS), input.intent.brief].join("\n\n"),
        ctx,
        ratio,
        RECAP_AI_SECONDS,
      );
      const started = await mapBounded(suppliedReferences, VIDEO_PARALLEL, (photo, index) =>
        startStudioVideo({ ...settings, prompt, imageUrls: [photo.url] }).then(
          (task): ProviderTask => ({
            slot: `${MOTION_SLOT}${index}`,
            kind: "video",
            ratio,
            prompt,
            startedAt: Date.now(),
            state: "pending",
            fallbacks: [],
            video: { ...settings, imagePaths: [photo.storagePath], styleReferences: false },
            ...task,
          }),
        ),
      );
      tasks.push(...started);
    }
    const clipEdit: ClipEditTask = {
      mode: videoMode,
      ...(motion ? { motion } : {}),
      ...(input.controls.videoKind === "motion-post" && videoMode === "recap"
        ? { post: true }
        : {}),
      clipAssetIds: input.controls.sourceVideoAssetIds ?? [],
      photoAssetIds: suppliedReferences.map((photo) => photo.id),
      ...(tasks.length ? { waitFor: tasks.map((task) => task.slot) } : {}),
      ratio,
      brief: input.intent.brief,
      copy: photoDesignCopy({
        brief: input.intent.brief,
        onImageText: output.onImageText,
        title: output.title,
        maxWords: look?.maxWords,
      }),
      endCopy: look?.maxWords === 0 ? [] : [{ label: "Headline", text: ctx.brandName }],
      brand: {
        brandName: ctx.brandName,
        brandContext: ctx.visualBrandText ?? ctx.brandText,
        lookBlock: look?.block,
        colours: look?.colors.length
          ? look.colors
          : (brand?.colors ?? []).map((c) => c?.hex).filter((hex): hex is string => !!hex),
        fonts: look?.fonts.length ? look.fonts : (brand?.fonts ?? []).filter(Boolean),
        visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
        logoCorner: logoUrl ? (look?.logoCorner ?? "bottom-right") : null,
      },
      ...(logoUrl ? { logo: { url: logoUrl, corner: look?.logoCorner ?? "bottom-right" } } : {}),
      ...(refineNote ? { revision: refineNote } : {}),
      emphasisSeed: seed,
      ...(videoMode === "brand" ? { captions: input.controls.clipCaptions !== false } : {}),
      // MotionMox animates what the person picked, else what their brief asks for.
      ...((videoMode === "brand" || videoMode === "recap") && isMotionMoxEnabled(job.workspace_id)
        ? {
            motionElements: input.controls.motionElements ?? elementsFromBrief(input.intent.brief),
          }
        : {}),
      ...(videoMode === "motion"
        ? {
            graphic: {
              seconds: input.controls.durationSec ?? 12,
              brandText: ctx.brandText,
              knownFacts: `${input.intent.brief}
${ctx.brandText}`,
              recentLayouts: await recentMotionLayouts(args.client, job.workspace_id),
              music: input.controls.audio ?? true,
              musicLook: ctx.style?.video.music,
              userId: getRequestScope().userId ?? null,
            },
          }
        : {}),
    };
    const main: ProviderTask = {
      slot: "main",
      kind: "video",
      taskId: `${CLIP_EDIT_PREFIX}${job.id}:${job.attempt}`,
      provider: "mellox",
      model: "ffmpeg",
      fallbacks: [],
      ratio,
      prompt: input.intent.brief,
      startedAt: Date.now(),
      state: "pending",
      clipEdit,
    };
    if (!tasks.length) {
      clipEdit.startedAt = Date.now();
      startClipEdit({
        client: db(args.client),
        workspaceId: job.workspace_id,
        jobId: job.id,
        taskId: main.taskId,
        task: clipEdit,
        contentItemIds: job.content_item_ids ?? [],
      });
    }
    return [...tasks, main];
  }

  if (job.type === "video" || (job.type === "story" && input.controls.storyMode === "video")) {
    if (input.controls.videoPreview && output.videoPlan?.storyboard) {
      // The storyboard a person reviews before any video credit is spent
      // (src/lib/studio/video/board.ts): one cheap still per picked scene, in
      // the video's own look. "Create video" then renders exactly this plan.
      const refs = withReferences([], approvedReferences);
      const sb = output.videoPlan.storyboard;
      const board = boardFromStoryboard(sb, output.videoPlan.clipSeconds);
      const brandRules = ctx.visualTaste?.rules ?? ctx.visualFeedbackRules;
      const style = ctx.style ? imageStyleInput(ctx.style)?.block : "";
      const frames = board.scenes.filter((scene) => scene.frameSlot);
      return Promise.all(
        frames.map(async (scene) => {
          const prompt = boardFramePrompt(sb, scene, { brandRules, style });
          const started = await startImageTask({
            costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
            prompt,
            size: IMAGE_SIZE_BY_RATIO[ratio] as ImageSize,
            referenceAssets: refs.urls,
            meterRoute: "studio.image.storyboard",
            // A storyboard frame shows the moment, not the finish: drawn cheaply.
            quality: "low",
          });
          return {
            slot: scene.frameSlot!,
            kind: "image" as const,
            ratio,
            prompt,
            startedAt: Date.now(),
            state: "pending" as const,
            ...started,
          };
        }),
      );
    }
    if (input.controls.videoPreview) {
      const refs = withReferences([], approvedReferences);
      const board = output.videoPlan?.storyboard;
      const prompt = [
        board
          ? `Create the first frame of this branded video: ${board.clips[0]?.opensOn || board.clips[0]?.shots[0]?.action}. Setting: ${board.bible.setting}. Light: ${board.bible.lighting}. ${board.bible.cast.map((member) => `${member.id}: ${member.look}.`).join(" ")} ${board.bible.product ? `Product: ${board.bible.product}.` : ""}`
          : `Create one polished first frame for this branded video: ${output.concept ?? input.intent.brief}`,
        ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
        ctx.style ? imageStyleInput(ctx.style)?.block : "",
        "No words, logos, caption boxes or fake interface. Preserve the supplied product identity.",
      ]
        .filter(Boolean)
        .join("\n\n");
      const started = await startImageTask({
        costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
        prompt,
        size: IMAGE_SIZE_BY_RATIO[ratio] as ImageSize,
        referenceAssets: refs.urls,
        meterRoute: "studio.image.render",
      });
      return [
        {
          slot: "main",
          kind: "image",
          ratio,
          prompt,
          startedAt: Date.now(),
          state: "pending",
          ...started,
        },
      ];
    }
    const seconds = input.controls.durationSec ?? 10;
    if (seconds > MAX_STUDIO_VIDEO_SECONDS)
      throw new StudioJobError(400, "Videos can be up to 60 seconds long.");
    // A storyboard is at most MAX_VIDEO_CLIPS whole clips (lengths.ts); a
    // longer total would be paid for and cut short, so it is refused here.
    if (
      output.videoPlan &&
      isVideoStoryboardEnabled(job.workspace_id) &&
      output.videoPlan.clipSeconds.reduce((sum, s) => sum + s, 0) >
        maxVideoSeconds(output.videoPlan.model as UgcModelKey)
    )
      throw new StudioJobError(
        400,
        "This video is too long for this option. Choose a shorter length.",
      );
    // A storyboard of whole clips (src/lib/studio/video/): its own path.
    if (output.videoPlan && isVideoStoryboardEnabled(job.workspace_id))
      return [
        await startStoryboardVideo({
          client: args.client,
          job,
          input,
          ctx,
          plan: output.videoPlan,
          platforms,
          ratio,
          sourceImagePath: args.sourceImagePath ?? null,
          referenceUrl: args.referenceUrl ?? null,
          referencePath: args.referencePath ?? null,
          supplied: suppliedReferences,
          approved: approvedReferences,
          notes: [refineNote, input.intent.sourceScript ? undefined : noveltyNote],
          postBadgeCorner: postBadgeCorner(ctx, brand),
        }),
      ];
    // The shot plan written in the brief stage drives the render; the user's
    // own brief is the fallback if that stage produced nothing.
    const concept = output.concept?.trim() || input.intent.brief;
    // A video made from a finished post opens on that post's own picture,
    // made the video's shape first (a square post never sits on bars in a
    // Reel). The person may also have attached it as a reference; it is sent once.
    const postImage = args.sourceImagePath
      ? (suppliedReferences.find((reference) => reference.storagePath === args.sourceImagePath)
          ?.url ?? (await signAssetPath(args.sourceImagePath)))
      : null;
    if (args.sourceImagePath && !postImage)
      throw new StudioJobError(503, "Could not open the post's picture. Try again.");
    const opening =
      args.sourceImagePath && postImage
        ? await prepareOpeningFrame({
            client: args.client,
            job,
            path: args.sourceImagePath,
            url: postImage,
            ratio,
            brandName: ctx.brandName,
            keepLogo: wantsLogoInVideo(input.intent.brief),
            badgeCorner: postBadgeCorner(ctx, brand),
          })
        : null;
    // A recreation that failed its checks leads as a reference instead.
    const sourceImage = opening?.url ?? null;
    const postReference = opening && !opening.url ? postImage : null;
    const lead = [
      ...(sourceImage ? [sourceImage] : []),
      ...(postReference ? [postReference] : []),
      ...(args.referenceUrl ? [args.referenceUrl] : []),
    ];
    // Animating a picture keeps to that picture: the brand's other style
    // references would pull the first frame away from it.
    const videoRefs = withReferences(
      lead,
      sourceImage || postReference
        ? suppliedReferences.map((reference) => reference.url)
        : approvedReferences,
    );
    const full = videoPrompt(
      [
        sourceImage ? animateImageDirection(seconds) : null,
        postReference
          ? "The first image is the brand's post: keep its product, colours and look, made as a full-screen video at this shape. Fill the whole frame; no bars, borders or a picture inside a picture."
          : null,
        sourceImage && !wantsLogoInVideo(input.intent.brief) ? NO_VIDEO_LOGO : null,
        input.intent.sourceScript
          ? sourceScriptDirection(
              input.intent.sourceScript,
              input.controls.audio !== false,
              seconds,
            )
          : null,
        concept,
        refineNote,
        input.intent.sourceScript ? null : noveltyNote,
      ]
        .filter(Boolean)
        .join("\n\n"),
      ctx,
      ratio,
      seconds,
    );
    const videoImages = videoRefs.urls;
    const ownImages = new Set([...lead, ...suppliedReferences.map((reference) => reference.url)]);
    const styleReferenceCount = videoImages.filter((url) => !ownImages.has(url)).length;
    const settings = {
      modelKey: input.controls.videoModelKey,
      durationSec: seconds,
      aspectRatio: ratio,
      resolution: input.controls.videoQuote?.resolution ?? input.controls.videoResolution ?? "720P",
      audio: input.controls.audio ?? true,
    };
    const started = await startStudioVideo({
      ...settings,
      prompt: full,
      imageUrls: videoImages,
      // The brand's saved style references come after the person's own photos.
      styleReferenceCount,
    });
    return [
      {
        slot: "main",
        kind: "video",
        ratio,
        prompt: full,
        startedAt: Date.now(),
        state: "pending",
        fallbacks: [],
        video: {
          ...settings,
          imagePaths: [
            ...new Set(
              [
                args.sourceImagePath,
                args.referencePath,
                ...suppliedReferences.map((reference) => reference.storagePath),
              ].filter((path): path is string => !!path),
            ),
          ],
          styleReferences: styleReferenceCount > 0,
        },
        ...started,
      },
    ];
  }

  // A connected carousel asks for one wide background picture with no words.
  // The slides are drawn over it by code once it is ready (pollStudioJob), so
  // every slide edge still meets.
  if (
    job.type === "carousel" &&
    output.slides?.length &&
    (isSeamless(output.carousel?.design) || output.carousel?.design.flow === "composed")
  ) {
    const prompt = carouselBackdropPrompt({
      slides: output.slides,
      title: output.title,
      spec: output.carousel,
      brandName: ctx.brandName,
      brandContext: ctx.visualBrandText ?? ctx.brandText,
      visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
      style: ctx.style ? imageStyleInput(ctx.style) : null,
      revision: refineNote,
      novelty: noveltyNote,
    });
    const started = await startImageTask({
      costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
      prompt,
      size: IMAGE_SIZE_BY_RATIO[BACKDROP_RATIO] as ImageSize,
      referenceAssets: approvedReferences,
      meterRoute: "studio.image.backdrop",
    });
    return [
      {
        slot: BACKDROP_SLOT,
        kind: "image" as const,
        ratio: BACKDROP_RATIO,
        prompt,
        referenceAssets: approvedReferences,
        startedAt: Date.now(),
        state: "pending" as const,
        ...started,
      },
    ];
  }

  const size = IMAGE_SIZE_BY_RATIO[ratio];
  if (!size) throw new StudioJobError(400, `${RATIOS[ratio].label} isn't available for images.`);
  const refs = withReferences(args.referenceUrl ? [args.referenceUrl] : [], approvedReferences);
  const referenceAssets = refs.urls;
  const seriesReferences = referenceAssets;
  // A director carousel (ADR-0051 round 3) copies no old pictures: slide 1
  // anchors the set, and only photos the person chose are attached.
  const directedSlides = job.type === "carousel" && !!output.carouselLook?.trim();
  const slideReferences = directedSlides
    ? withReferences(
        args.referenceUrl ? [args.referenceUrl] : [],
        suppliedReferences.map((r) => r.url),
      ).urls
    : seriesReferences;
  const slideQuality = directedSlides ? ("high" as const) : undefined;
  const series = await seriesStart(job, input, output);
  if (job.type === "carousel" && output.slides?.length) {
    // Slide 1 is drawn first; the others wait for it and start with it as
    // their first reference (ADR-0051). A revision already passes the earlier
    // slide 1 as a reference, so every slide starts at once.
    const anchored = !args.referenceUrl && !series.leadUrl && output.slides.length > 1;
    const slides = output.slides
      .map((slide, index) => ({ slide, index }))
      .filter(({ index }) => series.makes(`slide:${index}`));
    return Promise.all(
      slides.map(async ({ slide, index }) => {
        const slidePrompt = carouselSlidePrompt({
          slide,
          index,
          slides: output.slides!,
          spec: output.carousel,
          brandName: ctx.brandName,
          brandContext: ctx.visualBrandText ?? ctx.brandText,
          visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
          ratio,
          style: ctx.style ? imageStyleInput(ctx.style) : null,
          revision: refineNote,
          seed: `${seed}:${variationKey}`,
          anchoredToCover:
            index > 0 && !series.own && (anchored || !!args.referenceUrl || !!series.leadUrl),
          carouselStyle: carouselStyleById(output.carouselStyle),
          look: output.carouselLook,
        });
        const prompt = series.own
          ? `${SERIES_EDIT_RULE("slide", !!series.leadUrl)}\n\n${slidePrompt}`
          : slidePrompt;
        const references = series.references(slideReferences);
        if (anchored && index > 0)
          return {
            slot: `slide:${index}`,
            kind: "image" as const,
            taskId: `waiting:slide:${index}`,
            model: "",
            fallbacks: [],
            ratio,
            prompt,
            referenceAssets: slideReferences,
            ...(directedSlides ? { styleReferences: false as const } : {}),
            quality: slideQuality,
            anchor: { slot: "slide:0" },
            startedAt: Date.now(),
            state: "pending" as const,
          };
        const started = await startImageTask({
          costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt,
          size: size as ImageSize,
          referenceAssets: references,
          meterRoute: series.own ? "studio.image.edit" : "studio.image.slide",
          quality: slideQuality,
        });
        return {
          slot: `slide:${index}`,
          kind: "image" as const,
          ratio,
          prompt,
          referenceAssets: references,
          ...series.paths,
          ...(directedSlides ? { styleReferences: false as const } : {}),
          quality: slideQuality,
          startedAt: Date.now(),
          state: "pending" as const,
          ...started,
        };
      }),
    );
  }
  if (job.type === "story" && output.story?.mode === "frames") {
    const frames = output.story.frames
      .map((frame, index) => ({ frame, index }))
      .filter(({ index }) => series.makes(`frame:${index}`));
    return Promise.all(
      frames.map(async ({ frame, index }) => {
        const prompt = storyFramePrompt({
          frame,
          index,
          frames: output.story!.frames,
          spec: output.story!.spec,
          noText: !!ctx.visualTaste?.direction.composed,
          brandName: ctx.brandName,
          brandContext: ctx.visualBrandText ?? ctx.brandText,
          visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
          style: ctx.style ? imageStyleInput(ctx.style) : null,
          revision: refineNote,
          novelty: noveltyNote,
        });
        const framePrompt = series.own
          ? `${SERIES_EDIT_RULE("frame", !!series.leadUrl)}\n\n${prompt}`
          : prompt;
        const references = series.references(seriesReferences);
        const renderPrompt = ctx.visualTaste?.direction.composed
          ? `${framePrompt}\nRender only the supporting artwork with no words, labels or panels. Exact typography is drawn by Mellox afterward. The source copy describes the mood only.`
          : framePrompt;
        const started = await startImageTask({
          costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt: renderPrompt,
          size: size as ImageSize,
          referenceAssets: references,
          meterRoute: series.own ? "studio.image.edit" : "studio.image.slide",
        });
        return {
          slot: `frame:${index}`,
          kind: "image" as const,
          ratio,
          prompt: renderPrompt,
          referenceAssets: references,
          ...series.paths,
          startedAt: Date.now(),
          state: "pending" as const,
          ...started,
        };
      }),
    );
  }
  const concept = (output as StudioJobOutput & { concept?: string }).concept;
  const body =
    job.type === "ad"
      ? ((output as StudioJobOutput & { visualConcept?: string }).visualConcept ??
        output.ads?.[0]?.primaryText ??
        input.intent.brief)
      : (concept ?? output.variants?.[0]?.body ?? input.intent.brief);
  // A media refine edits the previous render; otherwise the style's own
  // reference posts (close/exact) steer the look through image-to-image.
  const compose = !!ctx.visualTaste?.direction.composed && job.type !== "story";
  const sourceInstruction =
    input.controls.referenceMode === "edit" && suppliedReferences.length
      ? "TARGETED SOURCE-PHOTO EDIT: keep the supplied photo's identity, people, products, framing, lighting, colours and every untouched area as close to the original as possible. Change only what the user's brief explicitly requests. Do not redesign, restage or replace the photo."
      : input.controls.referenceMode === "inspire" && suppliedReferences.length
        ? "The supplied images are the brand's own artwork or visual inspiration for a new composition: when one shows the brand's character, mascot, illustration or object, draw that same element true to its design (shape, colours, rendering) inside the new picture, in the brand's own style. Do not copy their text or present the result as the original photo."
        : undefined;
  const styledLook = withStyleReferences(
    ctx.style ? imageStyleInput(ctx.style) : null,
    output.visualTaste ?? null,
    suppliedReferences.length,
  );
  // Not every post carries the logo (ADR-0048): the brand's own habit decides,
  // the same way on every retry of this piece.
  // The logo is opt-in (Inspo → Post look), or asked for in the brief.
  const askedLogo = wantsLogoInVideo(input.intent.brief);
  const logoOn = askedLogo || styledLook?.useLogo === true;
  const look =
    styledLook &&
    (!logoOn || (!askedLogo && !bibleWantsLogo(output.visualTaste?.direction, job.id)))
      ? { ...styledLook, useLogo: false }
      : styledLook
        ? { ...styledLook, useLogo: true }
        : null;
  const logoUrl = logoOn && look?.useLogo !== false ? styled?.logoUrl?.trim() || null : null;
  // The check before the image model is called (brief-visual.ts, free): a
  // scene always exists (the writer's, else the brief's picture idea), the
  // headline is a short banner line, and no caption sentence is drawn.
  const picture =
    (job.type === "image" || job.type === "social") && output.memeMode !== "classic"
      ? (() => {
          const caption = output.variants?.[0]?.body ?? "";
          const topic =
            postTopic({ title: output.title, caption }) || input.intent.brief.slice(0, 140);
          const checked = preflightPictureBrief({
            scene: concept,
            purpose: (output as StudioJobOutput & { picturePurpose?: string }).picturePurpose,
            job: pictureJobFor({
              deliverable: output.briefRead?.deliverable,
              productAsked: output.briefRead?.productAsked,
              goal: input.intent.goal,
            }),
            briefIdea: briefVisualIdea(input.intent.brief, job.type),
            headline: output.onImageText,
            caption,
            topic,
            // One limit for the writer, this check and the picture prompt.
            maxWords: Math.min(look?.maxWords ?? HEADLINE_MAX_WORDS, HEADLINE_MAX_WORDS),
          });
          if (checked.notes.length) console.info("[studio] picture brief", job.id, checked.notes);
          return { ...checked, topic };
        })()
      : null;
  // Round 9 (flag `headline`): a plain picture post's headline is set by
  // code on a word-free picture, so "Edit text" fixes a word for free.
  const overlay: HeadlineOverlay | null = (() => {
    if (!picture || compose || sourceInstruction || look?.maxWords === 0) return null;
    if (!creativeSkillsFor(job.workspace_id).headline) return null;
    if ((output.onImageLines ?? []).length) return null;
    const headline = overlayHeadline(picture.headline);
    if (!headline) return null;
    const choice = brandTypeChoice({
      workspaceId: job.workspace_id,
      ctx,
      skills: { ...creativeSkillsFor(job.workspace_id), type: true },
    });
    const own = ctx.style?.visual?.typography?.heading;
    const name = own || (choice?.kind === "own" ? choice.headline : choice?.voice.headline);
    return { headline, brandName: ctx.brandName, font: carouselFont(name, "Inter") };
  })();
  const builderSize = ratio === "16:9" ? "1792x1024" : ratio === "9:16" ? "1024x1792" : "1024x1024";
  // A director picture leaves clear space for a small logo at the top, the
  // way the showcase posts carry it (ADR-0052); other paths keep their corner.
  const logoAt = logoUrl
    ? (look?.logoCorner ?? (picture ? ("top-left" as const) : logoCorner(builderSize)))
    : null;
  // A catalogue product's single picture: the product cut out of its own
  // photo and staged as a poster (ADR-0040).
  if (
    input.controls.referenceMode === "hero" &&
    args.hero &&
    suppliedReferences.length === 1 &&
    isPhotoDesignType(job.type)
  ) {
    const prepared = await prepareProductHero({
      client: db(args.client),
      workspaceId: job.workspace_id,
      product: args.hero.product,
      photo: suppliedReferences[0],
      seed,
      brief: input.intent.brief,
      headline: heroHeadline(output),
      look: output.heroLook ?? null,
      noWords: look?.maxWords === 0,
      recent: input.refine ? [] : recentStagings(ctx.recent),
      lean: ctx.taste?.lean.layout,
      keepStaging: args.hero.staging,
      previousRenderPath: args.referencePath,
      brand: {
        brandName: ctx.brandName,
        brandContext: ctx.visualBrandText ?? ctx.brandText,
        lookBlock: look?.block,
        fonts: look?.fonts.length ? look.fonts : (styled?.fonts ?? []).filter(Boolean),
        // Round 9 (pack `type`): the brand's one type voice reaches posters too.
        typeLine: ((choice) => (choice ? typeVoiceLine(choice) : null))(
          brandTypeChoice({
            workspaceId: job.workspace_id,
            ctx,
            skills: creativeSkillsFor(job.workspace_id),
            stored: input.controls.typeVoice,
          }),
        ),
        colours: look?.colors.length
          ? look.colors
          : (styled?.colors ?? []).map((c) => c?.hex).filter((hex): hex is string => !!hex),
        visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
        logoCorner: logoAt,
      },
      revision: refineNote,
      novelty: noveltyNote,
      tasteReferences: await resolveVisualReferenceUrls(
        job.workspace_id,
        output.visualTaste ?? null,
      ),
    });
    const count = isVariationsRequest(input) ? variationCount(input.controls) : 1;
    return Promise.all(
      Array.from({ length: count }, async (_, index) => {
        const prompt =
          count > 1
            ? fitImagePrompt({ must: [variationNote(index, count)], body: prepared.prompt })
            : prepared.prompt;
        const started = await startImageTask({
          costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt,
          size: size as ImageSize,
          referenceAssets: prepared.references,
          meterRoute: count > 1 ? "studio.image.version" : "studio.image.render",
        });
        return {
          slot: count > 1 ? optionSlot(index) : "main",
          kind: "image" as const,
          ratio,
          prompt,
          referenceAssets: prepared.references,
          ...(logoUrl && logoAt ? { logo: { url: logoUrl, corner: logoAt } } : {}),
          productHero: prepared.task,
          startedAt: Date.now(),
          state: "pending" as const,
          ...started,
        };
      }),
    );
  }
  // A meme remix (ADR-0047): the template's scene redrawn in the brand's world
  // with no words; its words are drawn by code once it is back.
  const remixTemplate =
    job.type === "image" && output.memeMode === "remix" && !isVariationsRequest(input)
      ? memeTemplate(output.memeFormat)
      : null;
  const remixReference = remixTemplate ? await memeTemplateDataUrl(remixTemplate) : null;
  if (remixTemplate && remixReference && isMemeTemplatesEnabled(job.workspace_id)) {
    const remixPrompt = memeRemixPrompt({
      template: remixTemplate,
      concept: output.concept ?? "",
      brandName: ctx.brandName,
      palette: look?.colors.length
        ? look.colors
        : (styled?.colors ?? []).map((c) => c?.hex).filter((hex): hex is string => !!hex),
    });
    const started = await startImageTask({
      costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
      prompt: remixPrompt,
      size: memeRemixSize(remixTemplate) as ImageSize,
      referenceAssets: [remixReference],
      meterRoute: input.refine ? "studio.image.edit" : "studio.image.render",
    });
    return [
      {
        slot: "main",
        kind: "image",
        ratio,
        prompt: remixPrompt,
        meme: { templateId: remixTemplate.id, lines: output.onImageLines ?? [] },
        startedAt: Date.now(),
        state: "pending",
        ...started,
      },
    ];
  }
  // Designing with the person's own photos: the model draws the design and
  // leaves windows; the real photos are laid in when it is finished.
  if (
    input.controls.referenceMode === "design" &&
    suppliedReferences.length &&
    isPhotoDesignType(job.type)
  ) {
    const prepared = await preparePhotoDesign({
      client: db(args.client),
      workspaceId: job.workspace_id,
      jobId: job.id,
      photos: suppliedReferences,
      fidelity: input.controls.photoFidelity === "blend" ? "blend" : "exact",
      ratio,
      brief: input.intent.brief,
      brand: {
        brandName: ctx.brandName,
        brandContext: ctx.visualBrandText ?? ctx.brandText,
        lookBlock: look?.block,
        colours: look?.colors.length
          ? look.colors
          : (styled?.colors ?? []).map((c) => c?.hex).filter((hex): hex is string => !!hex),
        fonts: look?.fonts.length ? look.fonts : (styled?.fonts ?? []).filter(Boolean),
        visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
        logoCorner: logoAt,
      },
      onImageText: output.onImageText ?? output.adOnImage?.headline,
      title: output.title,
      maxWords: look?.maxWords,
      revision: refineNote,
      novelty: noveltyNote,
      tasteReferences: await resolveVisualReferenceUrls(
        job.workspace_id,
        output.visualTaste ?? null,
      ),
      previousLayerPath: args.previousLayerPath,
      emphasisSeed: seed,
    });
    const count = isVariationsRequest(input) ? variationCount(input.controls) : 1;
    return Promise.all(
      Array.from({ length: count }, async (_, index) => {
        const prompt =
          count > 1
            ? fitImagePrompt({ must: [variationNote(index, count)], body: prepared.prompt })
            : prepared.prompt;
        const started = await startImageTask({
          costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt,
          size: size as ImageSize,
          referenceAssets: prepared.references,
          background: prepared.background,
          meterRoute: count > 1 ? "studio.image.version" : "studio.image.design",
        });
        return {
          slot: count > 1 ? optionSlot(index) : "main",
          kind: "image" as const,
          ratio,
          prompt,
          referenceAssets: prepared.references,
          ...(logoUrl && logoAt ? { logo: { url: logoUrl, corner: logoAt } } : {}),
          ...(prepared.task ? { photoDesign: { ...prepared.task, basePrompt: prompt } } : {}),
          startedAt: Date.now(),
          state: "pending" as const,
          ...started,
        };
      }),
    );
  }
  // An ad with a layout is a finished, designed ad with its exact copy; a
  // look that allows no words on pictures, or composed artwork, keeps the
  // plain visual.
  const adFormat = job.type === "ad" ? getAdFormat(output.adFormat) : null;
  const designedAd =
    adFormat && output.adOnImage && !compose && look?.maxWords !== 0 && !sourceInstruction;
  const prompt = designedAd
    ? adImagePrompt({
        format: adFormat,
        objective: getAdObjective(output.adObjective),
        copy: adPictureCopy(adFormat, output.adOnImage!, output.ads?.[0]?.cta),
        scene: (output as StudioJobOutput & { visualConcept?: string }).visualConcept ?? body,
        brandName: ctx.brandName,
        brandContext: ctx.visualBrandText ?? ctx.brandText,
        palette: look?.colors.length
          ? look.colors
          : (styled?.colors ?? []).map((c) => c?.hex).filter((hex): hex is string => !!hex),
        fonts: look?.fonts.length ? look.fonts : (styled?.fonts ?? []).filter(Boolean),
        ratio,
        style: look,
        visualTasteRules: ctx.visualTaste?.rules ?? ctx.visualFeedbackRules,
        logoCorner: logoAt,
        revision: refineNote,
        novelty: noveltyNote,
      })
    : picture
      ? // A picture post (and a post with a picture), built like a Story frame
        // from the art director's paragraph (ADR-0051): short, coherent,
        // never cut by the image model's limit.
        ((built: string) => (overlay ? `${built}\n\n${OVERLAY_SPACE_NOTE}` : built))(
          postImagePrompt({
            brandName: ctx.brandName,
            concept: picture.scene,
            headline: compose || overlay ? null : picture.headline,
            lines: compose || overlay || !picture.headline ? [] : (output.onImageLines ?? []),
            noText: compose || !!overlay || look?.maxWords === 0,
            ratio,
            logoCorner: logoAt,
            revision: refineNote,
            source: sourceInstruction,
          }),
        )
      : imagePrompt({
          describeType: Boolean(creativeSkillsFor(job.workspace_id).type),
          body,
          scene: null,
          category: null,
          memeLayout: null,
          onImageLines: null,
          title: output.title ?? input.intent.brief.slice(0, 80),
          brand: styled,
          ctx,
          platform: platforms[0] ?? null,
          ratio,
          seed,
          variationKey,
          extra: [
            refineNote,
            noveltyNote,
            sourceInstruction,
            compose
              ? "Generate only the photographic or illustrated scene. Absolutely no words, letters, logo or graphic text panels; exact typography and the real logo are added afterward."
              : undefined,
          ]
            .filter(Boolean)
            .join("\n\n"),
          style: look,
          artDirection: archetypeById(output.artDirection)?.id ?? null,
          avoidArtDirections: input.refine ? [] : recentLayouts(ctx.recent),
          noText: compose,
          onImageText: null,
        });
  // More versions of the same piece: one task per version, each told how to
  // differ. They are saved without touching the post until a person picks one.
  // A director picture post (ADR-0051 round 3) copies no old pictures: only the
  // person's own photos, or the render being revised, are attached. Words are
  // drawn at high quality, where medium came out soft and misspelled.
  const directedPost = !!picture && !designedAd;
  const renderReferences = directedPost
    ? withReferences(
        args.referenceUrl ? [args.referenceUrl] : [],
        suppliedReferences.map((r) => r.url),
      ).urls
    : referenceAssets;
  // Words are drawn at high quality (director posts and designed ads,
  // ADR-0052): medium came out soft and misspelled.
  const renderQuality =
    (directedPost && !compose && !overlay && look?.maxWords !== 0 && !!picture?.headline?.trim()) ||
    (designedAd && look?.maxWords !== 0)
      ? ("high" as const)
      : undefined;
  if (isVariationsRequest(input)) {
    const count = variationCount(input.controls);
    return Promise.all(
      Array.from({ length: count }, async (_, index) => {
        const versionPrompt = fitImagePrompt({
          must: [variationNote(index, count)],
          body: prompt,
        });
        const started = await startImageTask({
          costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt: versionPrompt,
          size: size as ImageSize,
          referenceAssets: renderReferences,
          meterRoute: "studio.image.version",
          quality: renderQuality,
        });
        return {
          slot: optionSlot(index),
          compose,
          ...(overlay ? { overlay } : {}),
          kind: "image" as const,
          ratio,
          prompt: versionPrompt,
          referenceAssets: renderReferences,
          ...(directedPost ? { styleReferences: false as const } : {}),
          quality: renderQuality,
          ...(logoUrl && logoAt ? { logo: { url: logoUrl, corner: logoAt } } : {}),
          startedAt: Date.now(),
          state: "pending" as const,
          ...started,
        };
      }),
    );
  }
  const started = await startImageTask({
    costTier: input.controls.paymentSource === "creation" ? "standard" : undefined,
    prompt,
    size: size as ImageSize,
    referenceAssets: renderReferences,
    meterRoute: input.refine ? "studio.image.edit" : "studio.image.render",
    quality: renderQuality,
  });
  return [
    {
      slot: "main",
      compose,
      ...(overlay ? { overlay } : {}),
      kind: "image",
      ratio,
      prompt,
      referenceAssets: renderReferences,
      ...(directedPost ? { styleReferences: false as const } : {}),
      quality: renderQuality,
      ...(logoUrl && logoAt ? { logo: { url: logoUrl, corner: logoAt } } : {}),
      startedAt: Date.now(),
      state: "pending",
      ...started,
    },
  ];
}

async function keepSourcePhoto(args: {
  client: Db;
  job: JobRow;
  input: CreateJobInput;
  output: StudioJobOutput;
  reference: StudioReference;
  ratio: AspectRatio;
  logoUrl?: string | null;
}): Promise<MediaOutput> {
  const { client, job, input, reference, ratio } = args;
  await assertSafeMediaPrompt(input.intent.brief);
  await assertSafeMediaImages([reference.url], { stage: "source" });
  // Words or design on the photo are a photo design (resolvePhotoMode); here
  // the photo is posted as it is, with only the real logo if asked for.
  const addLogo = sourcePhotoWantsLogo(input.intent.brief) && !!args.logoUrl;

  // A photo far off the feed's shape (a tall phone photo for a 4:5 post) is
  // shown whole on the post's canvas over a blurred copy of itself, so the
  // network accepts it and nothing of the photo is cut or redrawn.
  let canvas: { width: number; height: number } | null = null;
  let original: Buffer | null = null;
  const openOriginal = async () => {
    if (original) return original;
    const downloaded = await downloadAssetObject(client, reference.storagePath);
    if (downloaded.error || !downloaded.data)
      throw new StudioJobError(503, "Your original photo could not be opened. Try again.");
    original = Buffer.from(await downloaded.data.arrayBuffer());
    return original;
  };
  try {
    const meta = await sharp(await openOriginal(), { failOn: "none" }).metadata();
    const turned = (meta.orientation ?? 1) >= 5;
    canvas = sourcePhotoCanvas(
      {
        width: (turned ? meta.height : meta.width) ?? 0,
        height: (turned ? meta.width : meta.height) ?? 0,
      },
      ratio,
    );
  } catch (error) {
    // Fails open: the photo is then linked exactly as uploaded.
    console.warn("[studio] source photo could not be measured", error);
  }

  // No requested visual mutation: link the upload itself. Its bytes, crop and
  // details remain exactly the ones the customer supplied.
  if (!addLogo && !canvas) {
    await linkAssetToContent(job.workspace_id, job.content_item_ids, {
      id: reference.id,
      path: reference.storagePath,
      assetType: "image",
    });
    return {
      slot: "main",
      kind: "image",
      ratio,
      status: "ready",
      assetId: reference.id,
      storagePath: reference.storagePath,
    };
  }

  const source = await openOriginal();
  const fitted = canvas
    ? `data:image/png;base64,${(await fitWhole(source, canvas.width, canvas.height)).toString("base64")}`
    : `data:${reference.mimeType};base64,${source.toString("base64")}`;
  const dataUrl = addLogo
    ? await overlayBrandLogo(
        fitted,
        args.logoUrl!,
        logoCorner(ratio === "16:9" ? "1792x1024" : ratio === "9:16" ? "1024x1792" : "1024x1024"),
      )
    : fitted;
  const saved = await persistAsset({
    workspaceId: job.workspace_id,
    idempotencyKey: `source-photo:${job.id}:${reference.id}`,
    dataUrl,
    contentItemIds: job.content_item_ids,
    assetType: "image",
    filename: `mellox-source-photo-${job.id.slice(0, 8)}`,
    metadata: {
      source: "studio_source_photo",
      source_asset_id: reference.id,
      source_preserved: true,
      logo_overlay: addLogo,
      ...(canvas ? { fitted_to_ratio: ratio } : {}),
      job_id: job.id,
    },
  });
  if (!saved.ok || !saved.asset.storage_path)
    throw new StudioJobError(503, "The edited photo could not be saved. Try again.");
  return {
    slot: "main",
    kind: "image",
    ratio,
    status: "ready",
    assetId: saved.asset.id,
    storagePath: saved.asset.storage_path,
  };
}

/* ───────────────────────── create ───────────────────────── */

export async function createStudioJob(args: {
  client: unknown;
  workspaceId: string;
  userId: string;
  input: CreateJobInput;
  /** Persist the billing hold before provider work can begin. */
  onCreated?: (job: StudioJob) => Promise<void>;
  /**
   * Answer as soon as the job exists and make the piece after the response
   * (`after()`), so a person's request never stays open for the whole
   * generation. A browser has six connections per site: one request open for
   * minutes, plus the polls around it, used to queue every other request and
   * leave the app looking frozen until the piece was done. Workers that need
   * the finished job leave this off.
   */
  background?: boolean;
  /** Background only: called with the job once it has stopped running. */
  onFinished?: (job: StudioJob) => Promise<void>;
}): Promise<StudioJob> {
  const client = db(args.client);
  const { workspaceId, input } = args;

  const { data: existing } = await client
    .from("studio_jobs")
    .select(JOB_COLS)
    .eq("workspace_id", workspaceId)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();
  if (existing) return presentJob(existing as JobRow);

  let parent: JobRow | null = null;
  if (input.parentJobId) {
    parent = await getJobRow(client, workspaceId, input.parentJobId);
    if (!parent) throw new StudioJobError(404, "The draft you're revising no longer exists.");
    if (parent.type !== input.type)
      throw new StudioJobError(400, "A revision must keep the same format.");
    const { data: active } = await client
      .from("studio_jobs")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("group_id", parent.group_id)
      .in("status", ["queued", "running"])
      .limit(1);
    if (active?.length)
      throw new StudioJobError(
        409,
        "This draft is still generating. Wait for it to finish or cancel it first.",
      );
  }

  const { brand: _brand, workspaceId: _ws, ...storedInput } = input;
  const insert = {
    workspace_id: workspaceId,
    created_by: args.userId,
    type: input.type,
    status: "running",
    stage: "context",
    title: parent?.title ?? input.intent.brief.slice(0, 120),
    input: storedInput,
    output: parent?.output ?? {},
    idempotency_key: input.idempotencyKey,
    parent_job_id: parent?.id ?? null,
    ...(parent ? { group_id: parent.group_id } : {}),
    content_item_ids: parent?.content_item_ids ?? [],
    asset_ids: parent?.asset_ids ?? [],
    attempt: (parent?.attempt ?? 0) + 1,
  };
  const { data: inserted, error } = await studioJobWriter(client)
    .from("studio_jobs")
    .insert(insert)
    .select(JOB_COLS)
    .single();
  if (error || !inserted) {
    if (String(error?.message).toLowerCase().includes("duplicate")) {
      const { data: raced } = await client
        .from("studio_jobs")
        .select(JOB_COLS)
        .eq("workspace_id", workspaceId)
        .eq("idempotency_key", input.idempotencyKey)
        .single();
      if (raced) return presentJob(raced as JobRow);
    }
    if (String(error?.message).includes("studio_jobs")) {
      throw new StudioJobError(
        503,
        "Studio jobs aren't set up in this database yet. Apply the latest migration.",
      );
    }
    throw new Error(error?.message ?? "Couldn't start generation");
  }

  const job = inserted as JobRow;
  const fail = async (err: unknown) => {
    const classified = classify(err);
    await patchJob(client, job.id, {
      status: "failed",
      error: classified,
      completed_at: new Date().toISOString(),
    });
    if (!parent)
      await markDraftsFailed(
        client,
        workspaceId,
        (await getJobRow(client, workspaceId, job.id))?.content_item_ids ?? [],
      );
  };

  if (args.background) {
    // The billing hold is stored before anything else, inside the request.
    try {
      if (args.onCreated) await args.onCreated(await presentJob(job));
    } catch (err) {
      await fail(err);
      const failed = await getJobRow(client, workspaceId, job.id);
      return presentJob(failed ?? job);
    }
    const run = async () => {
      try {
        await executeJob(client, job, input, parent);
      } catch (err) {
        await fail(err).catch((e) => console.error("[studio] could not mark job failed", e));
      }
      try {
        const done = await getJobRow(client, workspaceId, job.id);
        if (done && args.onFinished) await args.onFinished(await presentJob(done));
      } catch (err) {
        console.error("[studio] finishing job failed", job.id, err);
      }
    };
    try {
      after(run);
    } catch {
      // No request to wait behind (a worker or a test): run it detached.
      void run();
    }
    return presentJob(job);
  }

  try {
    if (args.onCreated) await args.onCreated(await presentJob(job));
    await executeJob(client, job, input, parent);
  } catch (err) {
    await fail(err);
  }
  const fresh = await getJobRow(client, workspaceId, job.id);
  return presentJob(fresh ?? job);
}

/**
 * Add current web sources to the context when the brief is the kind that ages
 * badly without them — trends, statistics, industry developments, competitor
 * comparisons. A caption, a hook or a visual idea never triggers this, and a
 * failed or unconfigured search simply leaves the context as it was.
 */
async function withLiveResearch(ctx: StudioContext, input: CreateJobInput): Promise<StudioContext> {
  if (studioTextOnlyRevision(input)) return ctx;
  const brief = [input.intent?.brief, input.intent?.goal].filter(Boolean).join(" ").trim();
  if (!brief) return ctx;
  try {
    const [{ briefNeedsResearch }, { webSearch }, { formatSourcesForPrompt }] = await Promise.all([
      import("@/lib/research/triggers"),
      import("@/server/research/web-search.server"),
      import("@/lib/research/sources"),
    ]);
    if (!briefNeedsResearch(brief)) return ctx;
    const sources = await webSearch(`${ctx.brandName} ${brief}`.trim().slice(0, 300), {
      limit: 5,
      route: "studio.research",
    });
    if (!sources.length) return ctx;
    return {
      ...ctx,
      liveResearch: {
        summary: formatSourcesForPrompt(sources, 4_000),
        sources: sources.map((source) => ({ title: source.title, url: source.url })),
      },
    };
  } catch (error) {
    console.error("[studio] live research failed, generating without sources", error);
    return ctx;
  }
}

/**
 * The product a piece is about. A read that fails stops the piece before
 * anything is spent: without it the product would be redrawn and its facts
 * missing (ADR-0035). An edit of the words alone goes on without it, and an
 * edit of an older piece may outlive its product.
 */
async function requiredProduct(workspaceId: string, productId: string, input: CreateJobInput) {
  const read = () => productContextFor(workspaceId, productId);
  if (studioTextOnlyRevision(input)) return read().catch(() => null);
  const product = await read()
    .catch(read)
    .catch((error: unknown) => {
      console.warn("[studio] product read failed", productId, error);
      throw new StudioJobError(503, "Couldn't open that product just now. Please try again.");
    });
  if (!product && !input.refine)
    throw new StudioJobError(400, "That product is no longer in your catalogue. Pick another one.");
  return product;
}

/** Every provider call made while a job runs is metered against that job (cost per piece). */
function executeJob(client: Db, job: JobRow, input: CreateJobInput, parent: JobRow | null) {
  return withWorkflow(
    { kind: "studio_job", id: job.id, stage: job.stage, workspaceId: job.workspace_id },
    () => runJob(client, job, input, parent),
  );
}

async function runJob(client: Db, job: JobRow, input: CreateJobInput, parent: JobRow | null) {
  await requireActiveJob(client, job);
  const type = job.type;
  const format = STUDIO_FORMATS[type];
  const platforms = platformsFor(type, input.controls.platforms);
  const controls = { ...input.controls, platforms };

  const loaded = await loadStudioContext(client, job.workspace_id, input.brand ?? null);
  // The product this piece is about (ADR-0035), checked against the job's
  // workspace: its stored facts lead the brand text, so the copy names it
  // exactly and claims nothing it doesn't have.
  const product = controls.productId
    ? await requiredProduct(job.workspace_id, controls.productId, input)
    : null;
  const productPhoto =
    !!product?.photoAssetId &&
    !!controls.referenceAssetIds?.some((id) => product.photoAssetIds.includes(id));
  const base = product
    ? {
        ...loaded,
        brandText: `${product.block}\n\n${loaded.brandText}`.trim(),
        visualBrandText: ((parts: (string | undefined)[]) =>
          // Context pack: the product comes first so the director's cap never cuts it.
          creativeSkillsFor(job.workspace_id).context ? [...parts.slice(1), parts[0]] : parts)([
          loaded.visualBrandText,
          `The piece is about: ${product.name}`,
          // Pictures and videos made from the product's own photo show that
          // product, not one the model imagines.
          productPhoto
            ? `The supplied product photo is the real ${product.name}. Show exactly this product: the same shape, colours, label, text and packaging. Never invent, restyle or replace it, and never show a different product.`
            : "",
        ])
          .filter(Boolean)
          .join("\n\n")
          .trim(),
      }
    : loaded;
  const loadedStyle = await loadJobLook(job.workspace_id);
  // On "Let Mox decide" each piece gets ONE style from the brand's pool, away
  // from the latest posts' styles; a revision keeps
  // the whole pool and edits the render it has.
  const pieceStyles =
    loadedStyle && !input.refine
      ? stylesForPiece(
          loadedStyle.look.pictureStyles,
          job.id,
          base.recent.map((r) => r.pictureStyle),
        )
      : null;
  const style =
    loadedStyle && pieceStyles
      ? {
          ...loadedStyle,
          look: {
            ...loadedStyle.look,
            pictureStyles: { ids: pieceStyles.ids, auto: pieceStyles.auto },
          },
        }
      : loadedStyle;
  // Research is per-brief, so it cannot live in the 60s workspace context
  // cache. Most briefs skip it entirely and cost nothing.
  const ctx = await withLiveResearch(
    { ...base, style: style?.look.customized ? style.look : null },
    input,
  );
  const visualTaste =
    input.refine && parent?.output?.visualTaste
      ? structuredClone(parent.output.visualTaste)
      : needsMedia(type, input)
        ? await loadGenerationVisualSnapshot(
            job.workspace_id,
            type === "story" && input.controls.storyMode === "video" ? "story-video" : type,
            input.controls.campaign,
          )
        : null;
  ctx.visualTaste = visualTaste;
  if (!visualTaste && needsMedia(type, input))
    ctx.visualFeedbackRules = await loadVisualFeedbackRules(job.workspace_id);
  let visualLook: LoadedLook["look"] | null = null;
  if (visualTaste) {
    visualLook = applyVisualTaste(
      style?.look ?? (await loadBrandLook(job.workspace_id)).look,
      input.refine && parent?.output?.visualTaste ? undefined : style?.dna?.look,
      visualTaste,
    );
    visualTaste.direction = {
      ...visualTaste.direction,
      visual: visualLook.visual,
      video: visualLook.video,
    };
    visualTaste.rules = `${visualTaste.rules.split("\n\nRequired resolved visual settings")[0]}\n\nRequired resolved visual settings (these override inferred observations):\n${visualStyleBlock(visualLook)}\n${videoStyleBlock(visualLook)}`;
  }

  const variations = !!parent && isVariationsRequest({ ...input, parentJobId: parent.id });
  if (variations && !parent.output?.media?.some((m) => m.slot === "main" && m.status === "ready"))
    throw new StudioJobError(409, "Make the first picture before asking for more versions.");
  // One slide or frame of a finished set, or the missing pictures of a set that
  // stopped halfway: everything else stays exactly as it is.
  const editSlot = parent ? seriesEditSlot(input) : null;
  if (editSlot && !parent!.output?.media?.some((m) => m.slot === editSlot && m.status === "ready"))
    throw new StudioJobError(409, "That slide can't be changed on its own. Change the whole set.");
  const mediaOnly =
    !!parent &&
    !!input.refine &&
    (input.refine.target === "media" || variations || !!editSlot || isFinishRequest(input));
  const addPlatforms = !!input.refine && input.refine.target === "platforms" && !!parent;
  const previousAngle = parent?.output?.angle ?? null;
  // A person's own piece makes the point they asked for (ADR-0051): no random
  // angle or opening is forced on it. Only a planned piece (Autopilot,
  // campaigns: `intent.aim`) keeps to the angles and opening its plan chose.
  const planned = !!input.intent.aim || !!input.intent.hookStyle;
  const angle: Angle =
    planned || (input.refine && ANGLE_ID(previousAngle))
      ? pickAngle(
          input.idempotencyKey,
          ctx.recent.map((r) => r.angle),
          input.refine ? ANGLE_ID(previousAngle) : undefined,
          input.intent.aim ? AIM_ANGLES[input.intent.aim] : undefined,
          ctx.taste?.lean.angle,
        )
      : BRIEF_ANGLE;
  const hook =
    input.refine || !planned
      ? undefined
      : pickHookStyle(
          input.idempotencyKey,
          ctx.recent.map((r) => r.hookStyle),
          // The plan already chose how this piece opens.
          input.intent.hookStyle,
          ctx.taste?.lean.hook,
        );
  // What the person asked for, read once (brief-read.ts, ADR-0051): every
  // writer and picture prompt is built on it.
  const briefRead = readBrief(input.intent.brief, {
    physicalProduct: sellsPhysicalProduct(ctx.brandText),
  });
  if (controls.productId && !controls.noProduct && briefRead.deliverable === "brand-moment")
    briefRead.deliverable = "product-hero";
  if (controls.productId) briefRead.productAsked = true;
  const carouselStructure =
    type === "carousel"
      ? pickCarouselStructure({
          seed: input.idempotencyKey,
          angleId: angle.id,
          template: input.intent.template,
          brief: input.intent.brief,
          recent: ctx.recent.filter((r) => r.type === "carousel").map((r) => r.structure),
          preferred: input.refine ? parent?.output?.carousel?.structure : undefined,
          lean: ctx.taste?.lean.structure,
          category: resolveCategory(input.intent)?.id,
        })
      : undefined;

  // The native carousel style (post-styles.ts): code decides from the brief
  // and the platform; a revision keeps its own.
  const carouselStyle =
    type === "carousel"
      ? ((input.refine ? carouselStyleById(parent?.output?.carouselStyle) : null) ??
        pickCarouselStyle({
          deliverable: briefRead.deliverable,
          platform: platforms[0],
          physicalProduct: sellsPhysicalProduct(ctx.brandText),
          productAsked: briefRead.productAsked,
          brief: input.intent.brief,
          seed: input.idempotencyKey,
        }))
      : undefined;

  const storyTheme: StoryTheme | undefined =
    type === "story"
      ? pickStoryTheme({
          seed: input.idempotencyKey,
          mix: input.controls.storyTheme ? [input.controls.storyTheme] : undefined,
          recent: ctx.recent.filter((r) => r.type === "story").map((r) => r.storyTheme),
          preferred: input.refine
            ? parent?.output?.story?.theme
            : input.intent.sourceContentId
              ? "repurpose"
              : input.controls.storyTheme,
          lean: ctx.taste?.lean.storyTheme,
        })
      : undefined;
  // An ad's designed layout. A revision keeps it, so an edit never swaps it.
  // A product a person picked keeps its own photo unchanged (ADR-0035), so
  // only layouts that don't redraw a product are picked.
  // What the ad is for (ad-objectives.ts): the person's choice, else what the
  // brief and goal say. A revision keeps it.
  const adObjective: AdObjective | null =
    type !== "ad"
      ? null
      : ((input.refine ? getAdObjective(parent?.output?.adObjective) : null) ??
        resolveAdObjective({
          chosen: controls.adObjective,
          goal: input.intent.goal,
          brief: input.intent.brief,
        }));
  const adFormat: AdFormat | null =
    type !== "ad"
      ? null
      : input.refine && parent?.output?.adFormat
        ? getAdFormat(parent.output.adFormat)
        : pickAdFormat({
            chosen: controls.adFormat,
            goal: input.intent.goal,
            objective: adObjective,
            hasProduct: false,
            seed: input.idempotencyKey,
            recent: ctx.recent.filter((r) => r.type === "ad").map((r) => r.adFormat),
            lean: ctx.taste?.lean.adFormat,
            // Quote and figure layouts only when the brand really has one.
            facts: `${input.intent.brief}\n${ctx.brandText}`,
          });
  const source = input.intent.sourceScript
    ? {
        kind: "script",
        title: input.intent.sourceScript.title,
        body: sourceScriptDirection(input.intent.sourceScript),
        imagePath: null,
      }
    : await loadSource(client, job.workspace_id, input.intent.sourceContentId);
  const studioReferences =
    controls.referenceAssetIds?.length && !studioTextOnlyRevision(input)
      ? await resolveStudioReferences(client, job.workspace_id, controls.referenceAssetIds)
      : [];
  // A piece made for a Trend Radar trend (ADR-0052): the writer also sees up
  // to two of the trend's own pictures, as reference for the moment only (the
  // picture is still made in the brand's style; the render never gets them).
  const radarTrend = radarForBrief(ctx.radar, input.intent.brief, controls.trendId);
  const trendRefs: StudioReference[] = radarTrend
    ? await (async () => {
        const paths = trendPicturePaths(radarTrend.media);
        const signed = await signTrendMedia(paths, 900);
        return paths
          .filter((path) => signed.has(path))
          .map((path) => ({
            id: `trend:${radarTrend.id}`,
            filename: path.split("/").pop() ?? "trend",
            mimeType: "image/webp",
            storagePath: path,
            url: signed.get(path)!,
          }));
      })()
    : [];
  const referenceImages =
    !mediaOnly && !studioTextOnlyRevision(input)
      ? await studioReferenceImages([...studioReferences, ...trendRefs])
      : undefined;
  // Context pack: with nothing attached, the writer sees the top of the
  // brand's own website (what it sells, its headline, its colours). Writer
  // only: the picture model never gets it.
  const siteGlance =
    creativeSkillsFor(job.workspace_id).context &&
    !referenceImages?.length &&
    !mediaOnly &&
    !input.refine &&
    (type === "image" || type === "carousel" || type === "ad" || type === "social")
      ? await loadSiteGlance(client as never, job.workspace_id)
      : null;
  const writerImages = referenceImages?.length
    ? referenceImages
    : siteGlance?.images.length
      ? siteGlance.images
      : undefined;

  let output: StudioJobOutput = { ...(parent?.output ?? {}) };
  // Visual-only revisions must use edits saved on the content rows.
  if (mediaOnly && (type === "carousel" || type === "story") && job.content_item_ids.length) {
    const { data: edited } = await client
      .from("content_items")
      .select("meta")
      .eq("workspace_id", job.workspace_id)
      .eq("id", job.content_item_ids[0])
      .maybeSingle();
    const meta = edited?.meta as Record<string, unknown> | null;
    if (type === "carousel" && Array.isArray(meta?.slides))
      output = { ...output, slides: normalizeSlides(meta.slides, meta.slides.length) };
    if (type === "story" && output.story?.mode === "frames" && meta) {
      const frames = framesFromMeta(meta);
      if (frames.length) output = { ...output, story: { ...output.story, frames } };
    }
  }
  if (editSlot && slideWordsAsked(input.refine!.instruction))
    output = await rewriteSeriesWords(output, editSlot, input, ctx);
  const partial: { target: string; error: string }[] = [];
  const firstStage = format.stages[1]?.id ?? "writing";
  const boundedCaption = input.controls.paymentSource === "creation" && isCaptionRevision(input);

  if (!mediaOnly) {
    await setStage(client, job.id, firstStage);
    // Surface the chosen angle right away so the composer can show the decision.
    await patchJob(client, job.id, { output: { ...output, angle: angle.label } });
    const captionOnly =
      !!parent && studioTextOnlyRevision(input) && ["image", "video", "carousel"].includes(type);
    const videoPlan =
      boundedCaption || captionOnly ? null : studioVideoPlan(job.workspace_id, type, controls);
    const skills = creativeSkillsFor(job.workspace_id);
    const skillPick = skillLinesFor({
      workspaceId: job.workspace_id,
      ctx,
      skills,
      // A campaign's voice keeps every piece in one type (typeVoiceById re-checks it).
      typeVoice: controls.typeVoice,
      visual: type !== "article",
      format: type,
      seed: job.id,
    });
    const promptArgs = {
      ctx,
      intent: input.intent,
      controls,
      briefRead,
      angle,
      hook,
      carouselStructure,
      carouselStyle,
      storyTheme,
      source,
      adFormat,
      adObjective,
      memeTemplates: isMemeTemplatesEnabled(job.workspace_id),
      skills,
      skillLines: skillPick.lines,
      schoolLine: schoolLineFor(skills, ctx, type),
      languageLine: languageLineFor(skills, ctx),
      ...storytellingGuides({
        type,
        skills,
        input,
        ctx,
        theme: storyTheme?.id,
        adObjective,
        seed: input.idempotencyKey,
      }),
      // Context pack: the brand's own WhatsApp, never for an article.
      contactLine:
        skills.context && type !== "article"
          ? whatsAppLine(
              whatsAppLink(
                (ctx as unknown as { brand?: { socials?: unknown } | null }).brand?.socials,
              ),
              platforms,
            )
          : null,
      refine: input.refine,
      current: parent?.output,
      video: videoPlan
        ? {
            kind: videoPlan.kind,
            plan: videoPlan.plan,
            // A post's own picture, or a photo the person chose to bring to life.
            fromPicture: Boolean(source?.imagePath) || opensOnChosenPhoto(videoPlan.kind, controls),
            people: videoPlan.people,
            voice: videoVoice(input),
            hook: videoHookFor(job.id, ctx, videoPlan),
          }
        : undefined,
    };
    const built = boundedCaption
      ? buildCreationCaptionEditPrompt(promptArgs)
      : captionOnly
        ? buildCaptionPrompt({
            ...promptArgs,
            visual:
              type === "carousel"
                ? `A carousel whose slides say:\n${(parent!.output.slides ?? [])
                    .map(
                      (s, i) =>
                        `${i + 1}. ${[s.kicker, s.heading, s.body].filter(Boolean).join(" · ")}`,
                    )
                    .join("\n")}`
                : (parent!.output.concept ?? parent!.output.altText ?? input.intent.brief),
          })
        : buildTextPrompt(type, promptArgs);
    if (firstStage !== "writing" && format.stages.some((s) => s.id === "writing")) {
      await setStage(client, job.id, "writing");
    }
    let rejected: string | null = null;
    let driftedFromBrief = false;
    let usableVariants: NonNullable<StudioJobOutput["variants"]> = [];
    // A complete first draft that only earned a softer second take: it ships if
    // that take fails.
    let usableDraft: { output: StudioJobOutput; partial: typeof partial; fit: number } | null =
      null;
    const keepUsableDraft = (draft: NonNullable<typeof usableDraft>, reason: unknown) => {
      console.warn("[studio] second take failed; kept the first draft", job.id, reason);
      output = draft.output;
      partial.splice(0, partial.length, ...draft.partial);
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      partial.length = 0;
      await requireActiveJob(client, job);
      const take = async () => {
        const parsed = (await runStructuredPrompt({
          // A draft that drifted from the brief is rewritten once by the
          // stronger writer (ADR-0051); everything else retries on its route.
          // A long carousel is planned by the stronger writer from the start.
          route:
            (attempt === 1 && driftedFromBrief) ||
            (type === "carousel" && !input.refine && (controls.slideCount ?? 6) >= 7)
              ? "studio.plan.escalate"
              : built.route,
          system: built.system,
          user:
            attempt === 0
              ? `${built.user}${
                  siteGlance?.images.length
                    ? `

${siteGlance.note}`
                    : ""
                }`
              : `${built.user}\n\n## Required correction\nThe previous candidate was rejected: ${rejected ?? "it was incomplete or repeated recent work"} Meet the requested format and length exactly. Keep the subject, purpose and facts of the person's brief exactly; change only the wording and the opening line, never the topic. If current web research is supplied, cite its exact URL beside the relevant article claim.`,
          schema: built.schema as never,
          maxTokens: built.maxTokens,
          temperature: built.temperature,
          regenerate: true,
          images: writerImages,
        })) as Record<string, unknown>;
        return shapeOutput({
          client,
          job,
          type: captionOnly ? "social" : type,
          parsed,
          platforms,
          ctx,
          input,
          angle,
          hook,
          partial,
          storyTheme,
          sourceContentId: source ? input.intent.sourceContentId : undefined,
          briefRead,
        });
      };
      let candidate: Awaited<ReturnType<typeof take>>;
      try {
        candidate = await take();
      } catch (error) {
        const stopped = error instanceof StudioJobError && error.status === 409;
        if (!usableDraft || stopped) throw error;
        keepUsableDraft(usableDraft, classify(error).message);
        break;
      }
      if (type === "social") {
        const byPlatform = new Map(
          [...usableVariants, ...(candidate.variants ?? [])]
            .filter((variant) => variant.body.trim().length >= 20)
            .map((variant) => [variant.platform, variant] as const),
        );
        usableVariants = [...byPlatform.values()];
      }
      // Give the model a second chance first; then keep the requested platform
      // set complete even if it repeats an omission or uses an unknown id.
      if (type === "social" && (attempt === 1 || input.refine)) {
        candidate = {
          ...candidate,
          variants: completeVariants(platforms, usableVariants, input.intent.brief),
        };
      }
      // Only a planned piece is pushed away from recent work; a person's own
      // brief is theirs to repeat (a second hiring post is still a hiring post).
      const similar =
        input.refine || !planned ? null : findSimilarRecent(type, candidate, ctx.recent);
      // The words on the picture still say what the person asked for (brief-fit.ts).
      const fitOf = (candidate: StudioJobOutput): string[] =>
        input.refine || captionOnly || !BRIEF_FIT_TYPES.has(type)
          ? []
          : briefFitIssues({
              read: briefRead,
              headline: candidate.onImageText ?? candidate.slides?.[0]?.heading,
              lines: [
                ...(candidate.onImageLines ?? []),
                ...(candidate.slides ?? []).flatMap((slide) => [slide.heading, slide.body]),
                // An ad's words, its headline included (a line, not the 8-word headline check).
                ...(candidate.adOnImage
                  ? [
                      candidate.adOnImage.headline,
                      candidate.adOnImage.support,
                      candidate.adOnImage.badge,
                      ...(candidate.adOnImage.points ?? []),
                    ]
                  : []),
                ...(candidate.ads ?? []).flatMap((ad) => [
                  ad.headline,
                  ad.primaryText,
                  ad.description,
                ]),
              ].filter((line): line is string => !!line),
              visual: [
                candidate.concept,
                (candidate as StudioJobOutput & { visualConcept?: string }).visualConcept,
                candidate.title,
                candidate.carouselLook,
                ...(candidate.slides ?? []).map((slide) => slide.visual),
              ]
                .filter(Boolean)
                .join(" "),
              // This year and what live research found are known too.
              knownFacts: [
                input.intent.brief,
                ctx.brandText,
                source?.body,
                new Date().getUTCFullYear(),
                ctx.liveResearch?.summary,
                ...(ctx.liveResearch?.sources ?? []).map((s) => s.title),
              ]
                .filter(Boolean)
                .join("\n"),
            });
      const fit = fitOf(candidate);
      // The second take is judged too: it is kept unless it fits the brief worse.
      if (attempt === 1 && usableDraft && fit.length > usableDraft.fit) {
        keepUsableDraft(usableDraft, fit.join(" "));
        break;
      }
      const offBrief = attempt === 1 ? null : fit.join(" ") || null;
      // Round 9 shadow: the drawn words alone, recorded and never enforced.
      if (
        creativeSkillsFor(job.workspace_id).relevance &&
        !captionOnly &&
        BRIEF_FIT_TYPES.has(type)
      ) {
        const drift = drawnWordsDrift({
          read: briefRead,
          headline: candidate.onImageText ?? candidate.slides?.[0]?.heading,
          lines: candidate.onImageLines ?? [],
        });
        candidate = { ...candidate, briefFitShadow: drift ?? undefined };
      }
      // Same opening as an earlier piece: worth one more try, never a failure.
      const repeatedOpening =
        input.refine || attempt === 1 ? null : findRepeatedOpening(candidate, ctx.recent);
      // The same joke, punchline or meme as an earlier post: one more try with the reason.
      const repeatedJoke =
        input.refine || attempt === 1 ? null : findRepeatedJoke(candidate, ctx.recent);
      // A template meme whose words don't fit its boxes: one more try with the reason
      // (a second miss is made as an original scene, below).
      const memeIssue = attempt === 1 ? null : memeConceptIssue(candidate);
      // Copy review (copy-qa.ts): generic AI phrasing or on-picture words too
      // long to read. Soft: one more take with the reason, then kept as is.
      const genericCopy =
        input.refine || attempt === 1 || type === "article"
          ? null
          : copyIssue(candidate, input.intent.brief);
      // `stories` pack: a carousel that repeats itself or never pays off its
      // cover gets one more take, then is kept.
      const flatStory =
        input.refine || attempt === 1 || !skills.stories || !candidate.slides?.length
          ? null
          : carouselNarrativeIssues(
              candidate.slides.map((slide) => ({ title: slide.heading, body: slide.body })),
            ).join(" ") || null;
      // `language` pack: translated-sounding wording gets one more take.
      const foreignCopy =
        input.refine || attempt === 1
          ? null
          : nativeCopyIssue({
              skills,
              ctx,
              brief: input.intent.brief,
              texts: [
                candidate.onImageText,
                ...(candidate.onImageLines ?? []),
                ...(candidate.variants ?? []).map((variant) => variant.body),
                ...(candidate.slides ?? []).flatMap((slide) => [slide.heading, slide.body]),
              ],
            });
      // A video's storyboard is checked on every take, edits included: it is
      // what the paid render is made from.
      const storyboardIssue =
        videoPlan && candidate.videoPlan
          ? storyboardIssues(candidate.videoPlan.storyboard, {
              kind: videoPlan.kind,
              plan: videoPlan.plan,
              knownFacts: `${input.intent.brief}\n${ctx.brandText}\n${source?.body ?? ""}`,
              fromPicture: promptArgs.video?.fromPicture,
              people: videoPlan.people,
              competitors: ctx.competitorNames,
            }).join(" ") || null
          : videoPlan && !captionOnly
            ? "The storyboard is missing."
            : null;
      const qualityIssue =
        storyboardIssue ??
        (input.refine
          ? null
          : studioOutputQualityIssue(
              type,
              candidate,
              controls,
              platforms.length,
              carouselStructure?.id,
            ));
      const uncitedResearch =
        type === "article" &&
        !!ctx.liveResearch?.sources.length &&
        !hasResearchCitation(
          candidate.article?.markdown ?? "",
          ctx.liveResearch.sources.map((s) => s.url),
        );
      if (
        !similar &&
        !uncitedResearch &&
        !qualityIssue &&
        !repeatedOpening &&
        !repeatedJoke &&
        !memeIssue &&
        !genericCopy &&
        !flatStory &&
        !foreignCopy &&
        !offBrief
      ) {
        output = candidate;
        break;
      }
      // The second draft is fine except for its links: list the research's
      // own sources under it instead of failing the whole article.
      const cited: StudioJobOutput | null =
        uncitedResearch && !similar && !qualityIssue && candidate.article
          ? {
              ...candidate,
              article: {
                ...candidate.article,
                markdown: withResearchSources(
                  candidate.article.markdown,
                  ctx.liveResearch?.sources ?? [],
                ),
              },
            }
          : null;
      if (attempt === 1 && cited && !repeatedOpening && !repeatedJoke) {
        output = cited;
        break;
      }
      const unusable = similar || uncitedResearch || qualityIssue;
      if (attempt === 0 && (cited || !unusable))
        usableDraft = { output: cited ?? candidate, partial: [...partial], fit: fit.length };
      else if (usableDraft && unusable) {
        keepUsableDraft(usableDraft, qualityIssue ?? "similar or uncited");
        break;
      }
      driftedFromBrief = !!offBrief;
      rejected = offBrief
        ? offBrief
        : qualityIssue
          ? qualityIssue
          : uncitedResearch
            ? "It did not cite the research it was given."
            : similar
              ? `It was too close to “${similar.title}”.`
              : memeIssue
                ? memeIssue
                : flatStory
                  ? flatStory
                  : foreignCopy
                    ? foreignCopy
                    : genericCopy
                      ? genericCopy
                      : repeatedJoke
                        ? `It told the same joke as an earlier post (“${repeatedJoke.joke}”). Write a brand-new joke: a different situation, setup and punchline, and a different meme layout.`
                        : `It opened the same way as “${repeatedOpening!.opening}”.`;
      candidate = { ...candidate, rewriteReason: rejected.slice(0, 300) };
      if (usableDraft) usableDraft.output.rewriteReason = rejected.slice(0, 300);
      // Only the words are at fault: they go back alone, with the reason, and
      // the picture idea stays. The better of the two is kept, never a third take.
      const wordsOnly =
        attempt === 0 &&
        !unusable &&
        !similar &&
        !memeIssue &&
        !repeatedJoke &&
        !flatStory &&
        !fit.some(isSubjectDrift) &&
        canRepairWords(type, candidate);
      if (wordsOnly) {
        const captionFault =
          !fit.length &&
          !foreignCopy &&
          (!genericCopy || !copyIssue({ ...candidate, variants: [] }, input.intent.brief)) &&
          (!repeatedOpening || !findRepeatedOpening({ ...candidate, variants: [] }, ctx.recent));
        const lines = draftLines(candidate, captionFault ? "caption" : "all");
        try {
          await requireActiveJob(client, job);
          const answer = (await runStructuredPrompt({
            route: built.route,
            system: `You are the copywriter for ${ctx.brandName}. A draft was sent back for its words only. Correct what the note says and nothing else: keep the message, the facts, the language, the voice and about the same length. Never add a figure, offer or claim. Return JSON: {"lines":[{"name":string,"text":string}]} with only the lines you changed.`,
            user: JSON.stringify({
              note: rejected,
              brief: input.intent.brief.slice(0, 1500),
              lines,
            }),
            schema: WordsRepairSchema as never,
            maxTokens: 1500,
            temperature: 0.4,
            regenerate: true,
          })) as z.infer<typeof WordsRepairSchema>;
          const repaired = applyLines(candidate, lines, answer.lines);
          output = fitOf(repaired).length <= fit.length ? repaired : candidate;
        } catch (error) {
          if (error instanceof StudioJobError && error.status === 409) throw error;
          console.warn(
            "[studio] words not corrected; kept the draft",
            job.id,
            classify(error).message,
          );
          output = candidate;
        }
        break;
      }
      if (attempt === 1 && qualityIssue)
        throw new StudioJobError(502, `${qualityIssue} Try again.`);
      if (attempt === 1 && uncitedResearch)
        throw new StudioJobError(
          502,
          "This article needs a citation to the current research used. Try again.",
        );
      if (attempt === 1 && similar)
        throw new StudioJobError(
          502,
          `This draft was too similar to “${similar.title}”. Try a more specific brief or a different angle.`,
        );
    }
  }

  // A figure nobody gave the writer is named for the person, never retried.
  if (type === "article" && !mediaOnly && output.article) {
    // Free: what the publish gate would refuse (a second H1, a skipped level,
    // an over-long title) is fixed before the article is saved.
    const article = repairArticle(output.article);
    output = { ...output, article };
    const unknown = unsourcedFigures(
      [article.dek, article.metaDescription, ...article.takeaways, article.markdown].join("\n"),
      [
        input.intent.brief,
        input.refine?.instruction,
        ctx.brandText,
        source?.body,
        ctx.liveResearch?.summary,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    // An edit starts from the earlier article: its old note is judged again.
    const others = (output.warnings ?? []).filter((note) => !note.startsWith(FIGURES_NOTE));
    output = {
      ...output,
      warnings: unknown.length
        ? [...others, `${FIGURES_NOTE} ${unknown.slice(0, 5).join(", ")}.`]
        : others,
    };
  }
  // Copy must read human: no em dashes anywhere, whatever the model returned.
  output = humanizeOutput({
    ...output,
    briefRead,
    angle: angle.label,
    partial: partial.length ? partial : undefined,
  });
  if (visualTaste) output.visualTaste = visualTaste;
  if (adFormat) output.adFormat = adFormat.id;
  if (adObjective) output.adObjective = adObjective.id;
  if (visualTaste?.direction.composed && !["video", "carousel", "story"].includes(type))
    output.artwork = {
      headline: composedHeadline(output, input.intent.brief, creativeSkillsFor(job.workspace_id)),
      brandName: ctx.brandName,
    };
  if (
    (type === "video" || (type === "story" && input.controls.storyMode === "video")) &&
    input.controls.videoPreview
  )
    output.storyboard = { status: "preview" };
  else if (output.storyboard) output.storyboard = { ...output.storyboard, status: "rendering" };
  // Second pass: rewrite only the captions that still read like AI marketing
  // copy (cliché phrasing, robotic structure). Most ship untouched — this
  // only ever replaces a variant with a validated, fact-preserving rewrite,
  // never blocks the job if the model call fails.
  if (!mediaOnly && output.variants?.length) {
    await requireActiveJob(client, job);
    output = {
      ...output,
      variants: boundedCaption
        ? output.variants
        : await naturalizeVariants(output.variants, {
            brandName: ctx.brandName,
            brandText: ctx.brandText,
            styleText: ctx.style ? writingStyleBlock(ctx.style, "social") : undefined,
            protectedTerms: ctx.style ? styleProtectedTerms(ctx.style) : undefined,
          }),
    };
    // Round 9 (FEATURE_FLAG_TRACKED_LINKS_ENABLED): own-site links on
    // clickable networks become short links whose clicks are counted.
    if (output.variants?.length && !studioTextOnlyRevision(input)) {
      const { trackCaptionLinks } = await import("@/server/links/tracked.server");
      output = {
        ...output,
        variants: await trackCaptionLinks({
          workspaceId: job.workspace_id,
          jobId: job.id,
          website: ctx.website,
          variants: output.variants,
        }),
      };
    }
  }
  // Brand check (src/lib/studio/brand-check): banned and avoided words, the
  // brand's language, figures on the picture and leftover placeholders, on
  // every format. A finding is a warning: a person sees it, and Autopilot's
  // Full mode holds the piece. Free, and it never fails a job.
  if (!mediaOnly && !boundedCaption) {
    // A planned piece's brief was written by Mellox, so it excuses no word.
    const personBrief = planned
      ? (input.refine?.instruction ?? "")
      : [input.intent.brief, input.refine?.instruction].filter(Boolean).join("\n");
    const found = brandWarnings(output, {
      look: ctx.style,
      memories: await loadMemories(job.workspace_id),
      brief: personBrief,
      knownFacts: [
        input.intent.brief,
        ctx.brandText,
        ...ctx.insights,
        ctx.liveResearch?.summary,
        ...(ctx.liveResearch?.sources ?? []).map((s) => s.title),
        source?.title,
        source?.body,
      ]
        .filter(Boolean)
        .join("\n"),
      names: [ctx.brandName, product?.name ?? ""],
    });
    if (found.length)
      output = { ...output, warnings: [...new Set([...(output.warnings ?? []), ...found])] };
  }
  if (addPlatforms && parent?.output) {
    output = mergeAddedPlatforms(parent.output, output, platforms);
  }
  if (parent && studioTextOnlyRevision(input)) {
    output = retainStudioMedia(parent.output, output, input.refine!.target);
  }
  if (visualTaste?.warnings.length)
    output.warnings = [...new Set([...(output.warnings ?? []), ...visualTaste.warnings])];
  // Keep caption generation and its rewrite on the existing writing style.
  // The approved visual layer is applied only when designing/rendering media.
  if (visualLook) ctx.style = visualLook;
  const textOnlyEdit = !!parent && studioTextOnlyRevision(input);
  // A model can answer the literal text "undefined"; that is no title.
  const ownTitle = output.title?.trim();
  const title = (
    ownTitle && !/^(undefined|null)$/i.test(ownTitle) ? ownTitle : input.intent.brief
  ).slice(0, 120);
  // A caption edit or one changed slide keeps the look the set already has.
  if (type === "carousel" && output.slides?.length && !editSlot && !textOnlyEdit) {
    output = {
      ...output,
      ...(carouselStyle ? { carouselStyle: carouselStyle.id } : {}),
      carousel: carouselSpec({
        job,
        input,
        ctx,
        dna: base.brand,
        parent,
        structure: carouselStructure?.id ?? "list",
        ratio: mediaRatio(type, input, platforms),
      }),
    };
  }

  // Every carousel is designed by the image model, slide by slide, like a
  // Story (ADR-0051). Code-drawn slides (text on a flat colour) are kept only
  // for connected (seamless) slides, the brand's own photos (below) and a
  // brand whose saved look sets its type afterward (carouselSpec). Priced per
  // slide; the old "artwork" switch is gone.
  // The brand's own photos and screenshots go on the slides as they are
  // (a case study shows the real work). A revision keeps the ones it had.
  if (
    type === "carousel" &&
    output.carousel &&
    output.slides?.length &&
    (controls.referenceMode ?? "preserve") === "preserve"
  ) {
    const photos = studioReferences.length
      ? await carouselPhotos(db(client), job.workspace_id, studioReferences)
      : (output.carousel.photos ?? []);
    if (photos.length) {
      output = {
        ...output,
        carousel: {
          ...output.carousel,
          photos,
          // Real pictures are placed by code, so the slides are drawn, not generated.
          design: isSeamless(output.carousel.design)
            ? output.carousel.design
            : { ...output.carousel.design, flow: "composed" },
        },
        slides: assignPhotos(output.slides, photos.length),
      };
    }
  }
  if (type === "story" && output.story?.mode === "frames" && output.story.frames.length) {
    output = {
      ...output,
      story: { ...output.story, spec: storyLook({ job, input, ctx, dna: base.brand, parent }) },
    };
  }

  // A product poster's staging is decided here, so the post records it
  // (meta.art_direction) and the next poster is staged on another one; a
  // picture edit keeps the staging it had (ADR-0040).
  const heroProduct =
    controls.referenceMode === "hero" && product && controls.productId
      ? {
          id: controls.productId,
          name: product.name,
          category: product.category,
          description: product.description,
          benefits: product.benefits,
        }
      : null;
  const heroLook = heroProduct
    ? mediaOnly
      ? parentHeroLook(parent)
      : await planHeroLook({ job, input, ctx, output, product: heroProduct })
    : null;
  const heroStaging = heroLook?.staging ?? null;
  if (heroLook)
    output = {
      ...output,
      artDirection: heroLook.staging,
      heroLook,
      ...(heroLook.headline ? { onImageText: heroLook.headline } : {}),
    };

  // Drafts before rendering so the asset can link to them.
  const polishStage: StageId = format.stages.some((s) => s.id === "polish") ? "polish" : "save";
  if (!mediaOnly) {
    await requireActiveJob(client, job);
    if (polishStage === "polish") await setStage(client, job.id, "polish");
    const rows = draftRows(type, output, platforms);
    // A caption edit never rewrites what the post stores about its pictures:
    // the publisher checks that record before it sends them.
    if (textOnlyEdit)
      for (const row of rows) {
        delete row.meta.slides;
        delete row.meta.carousel;
        delete row.meta.story;
      }
    const ids = await writeDrafts(
      client,
      job,
      rows,
      {
        angle: angle.id,
        ...(hook ? { hook_style: hook.id } : {}),
        intent_goal: input.intent.goal ?? null,
        idea_id: input.intent.ideaId ?? null,
        template: input.intent.template ?? null,
        ...(adFormat ? { ad_format: adFormat.id } : {}),
        // What the piece showed, so the next one features another product and
        // is staged on another layout (src/lib/products/feature.ts).
        ...(product ? { product_id: controls.productId } : {}),
        ...(output.postStyle || output.artDirection
          ? { art_direction: output.postStyle || output.artDirection }
          : {}),
        ...(pieceStyles?.picked ? { picture_style: pieceStyles.picked } : {}),
        ...(radarTrend ? { trend_id: radarTrend.id } : {}),
        // The exact words drawn on the picture and the director's technique,
        // so the next piece is told what this one said (round 9, ADR-0053).
        ...(output.onImageText?.trim() && needsMedia(type, input)
          ? { on_image_text: output.onImageText.trim().slice(0, 160) }
          : {}),
        ...(output.technique ? { technique: output.technique } : {}),
        ...((choice) => (choice && typeVoiceId(choice) ? { type_voice: typeVoiceId(choice) } : {}))(
          needsMedia(type, input)
            ? brandTypeChoice({
                workspaceId: job.workspace_id,
                ctx,
                skills: creativeSkillsFor(job.workspace_id),
              })
            : null,
        ),
        // The kind of post and the joke it told, so no later post repeats it (novelty.ts).
        ...(resolveCategory(input.intent) ? { category: resolveCategory(input.intent)!.id } : {}),
        ...(output.memeLayout ? { meme_layout: output.memeLayout } : {}),
        ...(output.memeFormat ? { meme_format: output.memeFormat } : {}),
        ...(output.memeMode ? { meme_mode: output.memeMode } : {}),
        ...(outputJoke(output) ? { joke: outputJoke(output) } : {}),
        ...(output.heroLook ? { hero_look: output.heroLook } : {}),
        // What the video was made as, so the next one opens and plays differently.
        ...(output.videoPlan
          ? {
              video_kind: output.videoPlan.kind,
              ...(output.videoPlan.hook ? { video_hook: output.videoPlan.hook } : {}),
            }
          : {}),
        // The job's headline, so every surface titles the piece consistently.
        job_title: title,
        brand_version: brandVersion(input.brand),
        ...(visualTaste ? { visual_profile_id: visualTaste.profileId } : {}),
        storyboard_preview: output.storyboard?.status === "preview",
        ...(output.storyboard ? { requires_visual_video: true } : {}),
        ...(needsMedia(type, input) ? { aspect_ratio: mediaRatio(type, input, platforms) } : {}),
      },
      addPlatforms,
    );
    job.content_item_ids = ids;
    if (parent && !needsMedia(type, input) && type !== "carousel" && type !== "story") {
      const asset = parent?.output?.media?.find(
        (item) => item.status === "ready" && item.assetId && item.storagePath,
      );
      if (asset?.assetId && asset.storagePath) {
        await linkAssetToContent(job.workspace_id, ids, {
          id: asset.assetId,
          path: asset.storagePath,
          assetType: asset.kind,
        });
      }
    }
    await patchJob(client, job.id, { content_item_ids: ids, output, title });
    invalidateStudioContext(job.workspace_id);
  }

  const canKeepSourcePhoto =
    needsMedia(type, input) &&
    !addPlatforms &&
    !variations &&
    (controls.referenceMode ?? "preserve") === "preserve" &&
    ["social", "image", "ad"].includes(type) &&
    !!studioReferences[0];
  if (canKeepSourcePhoto) {
    await requireActiveJob(client, job);
    await setStage(client, job.id, "render");
    const configuredBrand = brandLite(
      ((style?.dna && Object.keys(style.dna).length ? style.dna : input.brand) ??
        null) as CreateJobInput["brand"],
    );
    const preserved = await keepSourcePhoto({
      client,
      job,
      input,
      output,
      reference: studioReferences[0],
      ratio: mediaRatio(type, input, platforms),
      logoUrl: configuredBrand?.logoUrl,
    });
    output = {
      ...output,
      media: [...(output.media ?? []).filter((media) => media.slot !== preserved.slot), preserved],
    };
    if (preserved.assetId)
      job.asset_ids = [...new Set([...(job.asset_ids ?? []), preserved.assetId])];
    await patchJob(client, job.id, { output, asset_ids: job.asset_ids, title });
  }

  // Round 9 (flag `jobdone`): two of the person's own photos of a real job,
  // before and after, set side by side by code. Nothing is generated; if a
  // photo can't be read the piece is made the usual way.
  let jobDoneDrawn = false;
  if (
    creativeSkillsFor(job.workspace_id).jobdone &&
    (type === "social" || type === "image") &&
    !addPlatforms &&
    !variations &&
    !canKeepSourcePhoto &&
    !input.refine &&
    controls.referenceMode === "design" &&
    studioReferences.length === 2 &&
    asksBeforeAfter(input.intent.brief)
  ) {
    try {
      await requireActiveJob(client, job);
      await setStage(client, job.id, "render");
      await assertSafeMediaImages(
        studioReferences.map((r) => r.url),
        { stage: "source" },
      );
      const open = async (ref: (typeof studioReferences)[number]) => {
        const downloaded = await downloadAssetObject(client, ref.storagePath);
        if (downloaded.error || !downloaded.data) throw new Error("photo could not be opened");
        return Buffer.from(await downloaded.data.arrayBuffer());
      };
      const [first, second] = await Promise.all(studioReferences.map(open));
      const swap = afterComesFirst(input.intent.brief);
      const ratio = mediaRatio(type, input, platforms);
      const { drawJobDone } = await import("./job-done.server");
      const bytes = await drawJobDone({
        before: swap ? second : first,
        after: swap ? first : second,
        ratio,
      });
      const saved = await persistAsset({
        workspaceId: job.workspace_id,
        idempotencyKey: `studio-jobdone:${job.id}`,
        bytes,
        mimeType: "image/jpeg",
        contentItemIds: job.content_item_ids,
        assetType: "image",
        filename: `mellox-job-done-${job.id.slice(0, 8)}`,
        metadata: { source: "studio_job_done", job_id: job.id },
      });
      if (saved.ok && saved.asset.storage_path) {
        const media = {
          slot: "main",
          kind: "image" as const,
          ratio,
          status: "ready" as const,
          assetId: saved.asset.id,
          storagePath: saved.asset.storage_path,
        };
        output = {
          ...output,
          media: [...(output.media ?? []).filter((m) => m.slot !== "main"), media],
        };
        job.asset_ids = [...new Set([...(job.asset_ids ?? []), saved.asset.id])];
        await patchJob(client, job.id, { output, asset_ids: job.asset_ids, title });
        jobDoneDrawn = true;
      }
    } catch (error) {
      console.warn("[studio] job-done post not drawn; making it the usual way", error);
    }
  }

  // A classic meme (ADR-0047) is the real template with its words drawn by
  // code: no image model and no image cost. A template meme that can't be
  // drawn (words that don't fit, a script the font lacks) or with the flag off
  // becomes an original scene with the same words.
  if (
    type === "image" &&
    output.memeFormat &&
    !addPlatforms &&
    !canKeepSourcePhoto &&
    !jobDoneDrawn
  ) {
    const template = memeTemplate(output.memeFormat);
    const usable =
      !!template && isMemeTemplatesEnabled(job.workspace_id) && !memeConceptIssue(output);
    const classic =
      usable && output.memeMode === "classic" && !variations
        ? await classicMemePicture(output)
        : null;
    if (classic) {
      await requireActiveJob(client, job);
      await setStage(client, job.id, "render");
      const ratio = mediaRatio(type, input, platforms);
      const meta = await sharp(classic).metadata();
      const canvas = sourcePhotoCanvas({ width: meta.width ?? 0, height: meta.height ?? 0 }, ratio);
      const bytes = canvas ? await fitWhole(classic, canvas.width, canvas.height) : classic;
      const saved = await persistAsset({
        workspaceId: job.workspace_id,
        idempotencyKey: `studio-meme:${job.id}:${output.memeFormat}`,
        bytes,
        mimeType: canvas ? "image/png" : "image/jpeg",
        contentItemIds: job.content_item_ids,
        assetType: "image",
        filename: `mellox-meme-${job.id.slice(0, 8)}`,
        metadata: {
          source: "studio_meme",
          meme_format: output.memeFormat,
          meme_mode: "classic",
          job_id: job.id,
        },
      });
      if (saved.ok && saved.asset.storage_path) {
        const media = {
          slot: "main",
          kind: "image" as const,
          ratio,
          status: "ready" as const,
          assetId: saved.asset.id,
          storagePath: saved.asset.storage_path,
        };
        output = {
          ...output,
          media: [...(output.media ?? []).filter((m) => m.slot !== "main"), media],
        };
        job.asset_ids = [...new Set([...(job.asset_ids ?? []), saved.asset.id])];
        await patchJob(client, job.id, { output, asset_ids: job.asset_ids, title });
      }
    } else if (!usable || output.memeMode === "classic") {
      const lines = (output.onImageLines ?? []).filter((l) => l.trim());
      output = {
        ...output,
        memeMode: "original",
        memeLayout: fallbackMemeLayout(lines.length),
        onImageLines: lines.slice(0, 3),
        concept:
          `${output.concept ?? ""}\nAn original phone-photo scene in the spirit of the "${template?.name ?? "classic"}" meme: the same situation and reaction, with fictional people.`.trim(),
      };
    }
  }
  const memeDrawn =
    type === "image" &&
    output.memeMode === "classic" &&
    output.media?.some((m) => m.slot === "main" && m.status === "ready");

  // A connected carousel is drawn by code over one generated background:
  // pictures generated slide by slide can never meet at the slide edges.
  // Text the slide fonts can't draw is made the ordinary way instead.
  if (
    type === "carousel" &&
    output.slides?.length &&
    output.carousel &&
    (isSeamless(output.carousel.design) || output.carousel.design.flow === "composed") &&
    !carouselRenderable(
      { slides: output.slides, brand: output.carousel.brand },
      { arabic: creativeSkillsFor(job.workspace_id).scripts },
    )
  ) {
    const { flow: _flow, ...plain } = output.carousel.design;
    output = {
      ...output,
      carousel: { ...output.carousel, design: plain },
      warnings: [
        ...new Set([
          ...(output.warnings ?? []),
          "Connected slides couldn't be drawn for this text, so each slide was made on its own.",
        ]),
      ],
    };
  }
  const connected =
    type === "carousel" &&
    (isSeamless(output.carousel?.design) || output.carousel?.design.flow === "composed");

  if (
    needsMedia(type, input) &&
    !addPlatforms &&
    !canKeepSourcePhoto &&
    !memeDrawn &&
    !jobDoneDrawn
  ) {
    await requireActiveJob(client, job);
    await setStage(client, job.id, "render");
    let referenceUrl: string | null = null;
    let referencePath: string | null = null;
    const currentMedia = parent?.output?.media?.find((m) => m.status === "ready");
    const savedFrame =
      currentMedia?.kind === "image"
        ? currentMedia.storagePath
        : parent?.output?.storyboard?.storagePath;
    // "Create video" on a storyboard opens on the real post or product photo
    // the plan was written for, never on the storyboard's quick drawing of it.
    const opensOnRealPicture =
      parent?.output?.storyboard?.status === "preview" &&
      !!output.videoPlan &&
      (!!source?.imagePath || opensOnChosenPhoto(output.videoPlan.kind, controls));
    if (
      mediaOnly &&
      !variations &&
      !editSlot &&
      !isFinishRequest(input) &&
      !opensOnRealPicture &&
      savedFrame &&
      isWorkspaceStoragePath(savedFrame, job.workspace_id)
    ) {
      referenceUrl = await signAssetPath(savedFrame);
      referencePath = savedFrame;
    }
    try {
      const tasks = await startMedia({
        client,
        job,
        input,
        ctx,
        output,
        platforms,
        referenceUrl,
        referencePath,
        // A video made from a finished post opens on its picture. A revision
        // already starts from its own last frame instead.
        sourceImagePath:
          (type === "video" || (type === "story" && input.controls.storyMode === "video")) &&
          !referenceUrl
            ? (source?.imagePath ?? null)
            : null,
        // An edit of a photo design starts from the design it is editing.
        previousLayerPath:
          mediaOnly && !variations
            ? (parent?.provider_tasks?.find((t) => t.slot === "main")?.photoDesign?.layerPath ??
              null)
            : null,
        hero: heroProduct ? { product: heroProduct, staging: heroStaging } : null,
        style,
      });
      for (const task of tasks) {
        if (output.visualTaste) task.referenceAssets = undefined;
        if (referencePath) task.referenceAssetPath = referencePath;
      }
      const media: MediaOutput[] = tasks
        .filter((t) => !isMotionSlot(t.slot))
        .map((t) => ({
          slot: t.slot,
          kind: t.kind,
          ratio: t.ratio,
          status: "pending",
        }));
      // Versions made for an earlier take are dropped; a variations job
      // replaces them with its own.
      const keepOldMedia = (parent?.output?.media ?? []).filter(
        (m) => !tasks.some((t) => t.slot === m.slot) && !isOptionSlot(m.slot),
      );
      await patchJob(client, job.id, {
        provider_tasks: tasks,
        output: { ...output, media: inSeriesOrder([...keepOldMedia, ...media]) },
        title,
      });
      return; // advanced by polling
    } catch (err) {
      const classified = classify(err);
      if (connected && output.slides && output.carousel) {
        // No background picture this time: the slides are still drawn, plain.
        console.warn("[studio] connected carousel drawn without a picture", classified.message);
        await storeCarouselSlides({
          workspaceId: job.workspace_id,
          contentItemIds: job.content_item_ids,
          slides: output.slides,
          spec: output.carousel,
        });
      } else if (format.media === "optional-image") {
        // The copy is still good — succeed with a visible partial failure.
        output = {
          ...output,
          partial: [...(output.partial ?? []), { target: "media", error: classified.message }],
        };
      } else {
        throw err;
      }
    }
  }

  await patchJob(client, job.id, {
    status: "succeeded",
    stage: "polish",
    output,
    asset_ids: job.asset_ids,
    title,
    completed_at: new Date().toISOString(),
  });
  if (!mediaOnly) {
    await revealDrafts(
      client,
      job.workspace_id,
      job.content_item_ids,
      !!input.approve && output.storyboard?.status !== "preview",
    );
    await retireSourceDraft(client, job.workspace_id, input.fromContentId, job.id);
  }
}

const FIGURES_NOTE =
  "Check these figures before publishing. They aren't in your brief or brand facts:";

/**
 * Percentages, money and counts from a thousand up that `known` never states.
 * Small counts ("3 steps", "20 minutes") and digits inside links are left alone.
 */
function unsourcedFigures(markdown: string, known: string): string[] {
  const text = markdown.replace(/https?:\/\/[^\s)\]]+/g, " ");
  return inventedFigures(text, known).filter(
    (figure) =>
      /%|[$€£₹]|^rs/i.test(figure) ||
      /\dk$/i.test(figure) ||
      Number(figure.replace(/[^\d.]/g, "")) >= 1000,
  );
}

/** Formats whose words are set in a picture and checked against the brief. */
const BRIEF_FIT_TYPES: ReadonlySet<StudioType> = new Set(["image", "carousel", "ad"]);

function ANGLE_ID(label: string | null): string | undefined {
  if (!label) return undefined;
  const lower = label.toLowerCase();
  const map: Record<string, string> = {
    "contrarian take": "contrarian",
    "practical how-to": "how-to",
    "proof and results": "proof",
    "customer story": "story",
    "myth vs reality": "myth",
    "data point": "data",
    "objection handling": "objection",
    "behind the scenes": "behind-scenes",
    checklist: "checklist",
    "before and after": "comparison",
  };
  return map[lower];
}

/** The concept writer's layout, unless one of the brand's latest pictures used it. */
function freshLayout(id: unknown, recent: ArchetypeId[]): boolean {
  const layout = archetypeById(id);
  return !!layout && !recent.includes(layout.id);
}

/** The post style a picture post is made in (post-styles.ts, ADR-0051). */
function chosenPostStyle(
  picked: unknown,
  read: BriefRead | undefined,
  ctx: StudioContext,
  input: CreateJobInput,
): PostStyle {
  const offered = offeredPostStyles({
    read: read ?? readBrief(input.intent.brief),
    platform: input.controls.platforms?.[0],
    physicalProduct: sellsPhysicalProduct(ctx.brandText),
    recent: ctx.recent.map((r) => r.artDirection),
    // A revision stays in its style: its own post is not a reason to move.
    refine: !!input.refine,
    seed: `${ctx.brandName}:${input.intent.brief}`,
  });
  const writerPick = postStyleById(picked);
  return (
    (writerPick && offered.some((s) => s.id === writerPick.id) ? writerPick : offered[0]) ??
    POST_STYLES[0]
  );
}

/**
 * The director's plan for the picture of a text post (post-plan.ts): the
 * concept, headline, lines and technique. Null when the call fails.
 */
async function directPicture(args: {
  ctx: StudioContext;
  input: CreateJobInput;
  platforms: PlatformId[];
  angle: Angle;
  hook?: ReturnType<typeof pickHookStyle>;
  briefRead?: BriefRead;
  partial: { target: string; error: string }[];
  skills?: CreativeSkills;
  skillLines?: string[];
  schoolLine?: string | null;
  languageLine?: string | null;
  pictureCaption?: string;
}): Promise<Record<string, unknown> | null> {
  const built = buildPostPlanPrompt({
    ctx: args.ctx,
    intent: args.input.intent,
    controls: { ...args.input.controls, platforms: args.platforms },
    briefRead: args.briefRead,
    angle: args.angle,
    hook: args.hook,
    refine: args.input.refine,
    skills: args.skills,
    skillLines: args.skillLines,
    schoolLine: args.schoolLine,
    languageLine: args.languageLine,
    pictureCaption: args.pictureCaption,
  });
  try {
    const plan = (await runStructuredPrompt({
      route: built.route,
      system: built.system,
      user: built.user,
      schema: built.schema as never,
      maxTokens: built.maxTokens,
      temperature: built.temperature,
      regenerate: true,
    })) as Record<string, unknown>;
    const concept = String(plan.concept ?? "").trim();
    if (!concept) return null;
    const lines = Array.isArray(plan.onImageLines)
      ? (plan.onImageLines as unknown[])
          .map((line) =>
            String(line ?? "")
              .replace(/^\s*(eyebrow|body|item|button)\s*:\s*/i, "")
              .trim(),
          )
          .filter(Boolean)
          .slice(0, 2)
      : [];
    const technique = techniqueById(String(plan.technique ?? ""));
    return {
      concept,
      onImageText: String(plan.onImageText ?? "").trim(),
      onImageLines: lines,
      picturePurpose: String(plan.strategy ?? "").trim(),
      ...(technique ? { technique: technique.id } : {}),
    };
  } catch (err) {
    args.partial.push({ target: "picture", error: classify(err).message });
    return null;
  }
}

async function shapeOutput(args: {
  client: Db;
  job: JobRow;
  type: StudioType;
  parsed: Record<string, unknown>;
  platforms: PlatformId[];
  ctx: StudioContext;
  input: CreateJobInput;
  angle: Angle;
  hook?: ReturnType<typeof pickHookStyle>;
  partial: { target: string; error: string }[];
  storyTheme?: StoryTheme;
  sourceContentId?: string;
  /** What the person asked for (brief-read.ts): picks the post style. */
  briefRead?: BriefRead;
}): Promise<StudioJobOutput> {
  const { client, job, type, parsed, platforms, ctx, input, angle, partial } = args;
  const title = String(parsed.title ?? "").trim() || input.intent.brief.slice(0, 80);

  switch (type) {
    case "social": {
      const { variants } = finalizeVariants(platforms, parsed as never);
      // A caption edit never plans a picture.
      if (!input.controls.includeImage || studioTextOnlyRevision(input)) return { title, variants };
      // A text post with a picture: the picture is planned by the same
      // director as an image post (ADR-0052), so service and text posts get a
      // designed idea, not a generic scene. It fails open to the brief's own
      // picture idea (preflightPictureBrief).
      const picture = await directPicture({
        pictureCaption: (variants as { body?: string }[] | undefined)?.[0]?.body,
        skills: creativeSkillsFor(job.workspace_id),
        schoolLine: schoolLineFor(creativeSkillsFor(job.workspace_id), ctx, "image"),
        languageLine: languageLineFor(creativeSkillsFor(job.workspace_id), ctx),
        skillLines: skillLinesFor({
          workspaceId: job.workspace_id,
          ctx,
          skills: creativeSkillsFor(job.workspace_id),
        }).lines,
        ctx,
        input,
        platforms,
        angle,
        hook: args.hook,
        briefRead: args.briefRead,
        partial,
      });
      return { title, variants, ...(picture ?? {}) };
    }
    case "carousel": {
      const caption = String(parsed.caption ?? "");
      const hashtags = (parsed.hashtags as string[]) ?? [];
      return {
        title,
        slides: normalizeSlides(parsed.slides, input.controls.slideCount ?? 6),
        ...(String(parsed.look ?? "").trim()
          ? { carouselLook: String(parsed.look).trim().slice(0, 1200) }
          : {}),
        variants: platforms.map((p) => finalizeVariant(p, { title, body: caption, hashtags })),
      };
    }
    case "article": {
      const markdown = String(parsed.markdown ?? "").replace(/^#\s+.+\n+/, "");
      return {
        title,
        article: {
          title,
          dek: String(parsed.dek ?? ""),
          metaDescription: String(parsed.metaDescription ?? ""),
          takeaways: (parsed.takeaways as string[]) ?? [],
          markdown,
          wordCount: countWords(markdown),
          faq: ((parsed.faq as { question: string; answer: string }[]) ?? []).filter(
            (f) => f.question && f.answer,
          ),
          slug: String(parsed.slug ?? ""),
          category: String(parsed.category ?? ""),
          tags: (parsed.tags as string[]) ?? [],
        },
      };
    }
    case "script": {
      const p = platforms[0] ?? "instagram";
      const caption = finalizeVariant(p, {
        body: String(parsed.caption ?? ""),
        hashtags: (parsed.hashtags as string[]) ?? [],
      });
      return {
        title,
        script: {
          title,
          hook: String(parsed.hook ?? ""),
          beats: parsed.beats as NonNullable<StudioJobOutput["script"]>["beats"],
          cta: String(parsed.cta ?? ""),
          caption: caption.body,
          durationSec: input.controls.durationSec ?? 30,
        },
      };
    }
    case "story": {
      const theme = args.storyTheme?.id ?? "tip";
      const mentions = cleanMentions(input.controls.mentions ?? []);
      if (input.controls.storyMode === "video") {
        const planned = shapeVideoPlan(job.workspace_id, type, input, parsed, {
          jobId: job.id,
          ctx,
        });
        return {
          title,
          story: {
            mode: "video",
            theme,
            frames: [],
            mentions,
            ...(args.sourceContentId ? { sourceContentId: args.sourceContentId } : {}),
          },
          ...({
            concept: planned?.concept ?? String(parsed.concept ?? ""),
            altText: String(parsed.altText ?? ""),
          } as object),
          ...(planned ? { videoPlan: planned.videoPlan } : {}),
        };
      }
      return {
        title,
        story: {
          mode: "frames",
          theme,
          frames: normalizeFrames(parsed.frames, {
            theme: args.storyTheme,
            count: input.controls.frameCount ?? 3,
          }),
          mentions,
          ...(args.sourceContentId ? { sourceContentId: args.sourceContentId } : {}),
        },
      };
    }
    case "ad":
      return {
        title,
        ads: parsed.variants as StudioJobOutput["ads"],
        ...({ visualConcept: String(parsed.visualConcept ?? "") } as object),
        ...(techniqueById(String(parsed.technique ?? ""))
          ? ({ technique: techniqueById(String(parsed.technique))!.id } as object)
          : {}),
        ...(parsed.onImage ? { adOnImage: parsed.onImage as StudioJobOutput["adOnImage"] } : {}),
        ...((parsed.search as StudioJobOutput["adSearch"])?.headlines?.length
          ? { adSearch: parsed.search as StudioJobOutput["adSearch"] }
          : {}),
      };
    case "image":
    case "video": {
      await requireActiveJob(client, job);
      const planned =
        type === "video"
          ? shapeVideoPlan(job.workspace_id, type, input, parsed, { jobId: job.id, ctx })
          : null;
      const concept = planned?.concept ?? String(parsed.concept ?? "");
      const visual = [concept, parsed.onImageText ? `Text in visual: ${parsed.onImageText}` : ""]
        .filter(Boolean)
        .join("\n");
      await setStage(client, job.id, "captions");
      const captionPrompt = buildCaptionPrompt({
        ctx,
        intent: input.intent,
        controls: { ...input.controls, platforms },
        angle,
        hook: args.hook,
        visual,
      });
      let variants: StudioJobOutput["variants"] = [];
      try {
        const captions = await runStructuredPrompt({
          route: captionPrompt.route,
          system: captionPrompt.system,
          user: captionPrompt.user,
          schema: captionPrompt.schema,
          maxTokens: captionPrompt.maxTokens,
          temperature: captionPrompt.temperature,
          regenerate: true,
        });
        const result = finalizeVariants(platforms, captions);
        variants = result.variants;
      } catch (err) {
        partial.push({ target: "captions", error: classify(err).message });
      }
      return {
        title,
        variants: completeVariants(platforms, variants, input.intent.brief),
        ...({
          concept: visual,
          // A layout the last pictures used is set aside, so a new piece
          // looks different; a revision keeps the one it had.
          ...(freshLayout(parsed.artDirection, input.refine ? [] : recentLayouts(ctx.recent))
            ? { artDirection: archetypeById(parsed.artDirection)!.id }
            : {}),
          // The native post style (post-styles.ts): the writer's pick when it is
          // one of the offered styles, else the best fit; a revision keeps its own.
          ...(type === "image"
            ? { postStyle: chosenPostStyle(parsed.postStyle, args.briefRead, ctx, input).id }
            : {}),
          // The idea technique the director picked (creative-system.ts, ADR-0052).
          ...(type === "image" && techniqueById(String(parsed.technique ?? ""))
            ? { technique: techniqueById(String(parsed.technique))!.id }
            : {}),
          onImageText: String(parsed.onImageText ?? "").trim(),
          // Who the picture is for and what it must do (not shown).
          picturePurpose: String(parsed.strategy ?? "").trim(),
          // A meme on a real template (ADR-0047): its id, how it is made and its words.
          ...(memeTemplate(parsed.memeFormat) &&
          ["classic", "remix"].includes(readMemeMode(parsed.memeMode) ?? "") &&
          Array.isArray(parsed.onImageLines)
            ? {
                memeFormat: memeTemplate(parsed.memeFormat)!.id,
                memeMode: readMemeMode(parsed.memeMode)!,
                onImageLines: (parsed.onImageLines as unknown[])
                  .map((line) => String(line ?? "").trim())
                  .slice(0, 8),
              }
            : // A meme's exact lines and layout (categories.ts), only when the layout is real.
              memeLayout(parsed.memeLayout) && Array.isArray(parsed.onImageLines)
              ? {
                  memeLayout: memeLayout(parsed.memeLayout)!.id,
                  memeMode: "original",
                  onImageLines: (parsed.onImageLines as unknown[])
                    .map((line) => String(line ?? "").trim())
                    .filter(Boolean)
                    .slice(0, memeLayout(parsed.memeLayout)!.lines.length),
                }
              : // The director's supporting lines (ADR-0051 round 3): at most two,
                // the brief's own details, typeset verbatim.
                Array.isArray(parsed.onImageLines) && type === "image"
                ? {
                    onImageLines: (parsed.onImageLines as unknown[])
                      .map((line) =>
                        String(line ?? "")
                          .replace(/^\s*(eyebrow|body|item|button)\s*:\s*/i, "")
                          .trim(),
                      )
                      .filter(Boolean)
                      .slice(0, 2),
                  }
                : Array.isArray(parsed.onImageLines) &&
                    wantsSupportingLines(ctx.visualTaste?.direction, input.controls.campaign)
                  ? {
                      onImageLines: (parsed.onImageLines as unknown[])
                        .map((line) => String(line ?? "").trim())
                        .filter((line) => /^(eyebrow|body|item|button):\s*\S/i.test(line))
                        .slice(0, 7),
                    }
                  : {}),
          altText: String(parsed.altText ?? ""),
        } as object),
        ...(planned ? { videoPlan: planned.videoPlan } : {}),
      };
    }
  }
}

/* ───────────────────────── media providers ───────────────────────── */

/**
 * A Studio video with no model on its job (one made before settleVideoControls)
 * is made on the same default the price was quoted for, never on Premium.
 */
const STUDIO_VIDEO_MODEL = DEFAULT_STUDIO_VIDEO_MODEL;

async function startStudioVideo(opts: {
  modelKey?: import("@/lib/ugc/models").UgcModelKey;
  prompt: string;
  aspectRatio: string;
  durationSec: number;
  resolution: UgcResolution | "480P" | "720P" | "1080P";
  audio: boolean;
  imageUrls: string[];
  styleReferenceCount?: number;
  clips?: VideoRenderRequest["clips"];
  chain?: VideoRenderRequest["chain"];
  dissolve?: boolean;
  /** The first image opens the video exactly (a post's framed picture). */
  firstFrame?: boolean;
  lastFrameUrl?: string;
}): Promise<{
  taskId: string;
  model: string;
  provider: string;
  route: string;
  referenceWarning?: string;
}> {
  // The most expensive call in the product: quota + spend ceiling apply.
  await enforceBudget("video");
  const videoModel = activeModel(opts.modelKey ?? STUDIO_VIDEO_MODEL);
  // VIDEO_MAX_USD_PER_JOB holds at render time too, not only at the quote.
  const capResolution = (
    videoModel.resolutions.includes(opts.resolution.toLowerCase() as UgcResolution)
      ? opts.resolution.toLowerCase()
      : videoModel.defaultResolution
  ) as UgcResolution;
  if (
    !withinVideoCap(videoModel, capResolution, opts.durationSec, Math.min(4, opts.imageUrls.length))
  )
    throw new StudioJobError(
      400,
      "This video is too long for this option. Choose a shorter length or another option.",
    );
  const submitted = await routedVideoProvider.submit({
    model: videoModel,
    prompt: opts.prompt,
    durationSec: opts.durationSec,
    aspectRatio: opts.aspectRatio as UgcAspectRatio,
    resolution: opts.resolution.toLowerCase() as UgcResolution,
    audio: opts.audio,
    imageUrls: opts.imageUrls,
    requireReferences: opts.imageUrls.length > 0,
    styleReferenceCount: opts.styleReferenceCount,
    clips: opts.clips,
    chain: opts.chain,
    dissolve: opts.dissolve,
    firstFrame: opts.firstFrame,
    lastFrameUrl: opts.lastFrameUrl,
  });
  if (!submitted.ok) {
    // A safety answer keeps its own words and category, never "provider".
    if (submitted.code === "refusal" || submitted.code === "safety_unavailable") {
      const refusal = new MediaSafetyError(submitted.code === "safety_unavailable");
      refusal.message = submitted.message;
      throw refusal;
    }
    throw new StudioJobError(submitted.retryable ? 503 : 502, submitted.message);
  }
  return {
    taskId: submitted.taskId,
    model: submitted.providerModel,
    provider: submitted.provider,
    route: "video",
    ...((submitted.request.visual_references as { limited?: boolean; used?: number } | undefined)
      ?.limited
      ? {
          referenceWarning: `This video provider uses ${(submitted.request.visual_references as { used: number }).used} reference image(s). Other style evidence is applied through the saved brand rules.`,
        }
      : {}),
  };
}

/**
 * One more passing error while collecting a video. True while the task should
 * stay pending for the next poll; false once too many came in a row.
 */
function keepCollecting(task: ProviderTask, error?: unknown, now = Date.now()): boolean {
  task.checkErrors = (task.checkErrors ?? 0) + 1;
  task.checkErrorsSince ??= now;
  if (error !== undefined) {
    const message = error instanceof Error ? error.message : String(error);
    task.lastCheckError = message.slice(0, 300);
  }
  return (
    task.checkErrors < VIDEO_CHECK_ERRORS ||
    now - task.checkErrorsSince < VIDEO_CHECK_ERROR_WINDOW_MS
  );
}

/** A clean read or a fresh render starts the count of passing errors again. */
function resetCheckErrors(task: ProviderTask): void {
  task.checkErrors = 0;
  task.checkErrorsSince = undefined;
}

/**
 * Submit a video again after the provider ended it with an outage. The same
 * prompt and settings; images are signed again from their workspace paths.
 */
async function resubmitStudioVideo(
  row: JobRow,
  task: ProviderTask,
  /** The checks' reasons, when a one-clip video is made again because they failed it. */
  note?: { clips: number[]; text: Record<number, string> },
): Promise<Pick<ProviderTask, "taskId" | "model" | "provider"> | null> {
  const video = task.video;
  if (!video) return null;
  const own = (
    await Promise.all(
      video.imagePaths
        .filter((path) => isWorkspaceStoragePath(path, row.workspace_id))
        .map((path) => signAssetPath(path)),
    )
  ).filter((url): url is string => !!url);
  // An image the person chose that can no longer be opened would change the video.
  if (own.length < video.imagePaths.length) return null;
  const style =
    video.styleReferences && row.output?.visualTaste
      ? await resolveVisualReferenceUrls(row.workspace_id, row.output.visualTaste)
      : [];
  const imageUrls = [...new Set([...own, ...style])].slice(0, 4);
  const clipPrompts = video.clipPrompts?.map((prompt, i) =>
    note && (note.clips.includes(i) || video.clipPrompts!.length === 1) && note.text[i]
      ? `${prompt}\n\nFIX FROM THE LAST TRY: ${note.text[i]}`
      : prompt,
  );
  const clipSeconds = row.output?.videoPlan?.clipSeconds;
  const firstFrameUrl = video.firstFramePath ? own[0] : undefined;
  // The chosen end frame is signed again from its own workspace path.
  const endUrl =
    firstFrameUrl &&
    video.lastFramePath &&
    isWorkspaceStoragePath(video.lastFramePath, row.workspace_id)
      ? await signAssetPath(video.lastFramePath)
      : undefined;
  if (video.lastFramePath && firstFrameUrl && !endUrl) return null;
  const started = await startStudioVideo({
    ...video,
    firstFrame: !!firstFrameUrl,
    lastFrameUrl: endUrl ?? (video.loopsToSource ? firstFrameUrl : undefined),
    prompt: clipPrompts?.[0] ?? task.prompt,
    imageUrls,
    styleReferenceCount: imageUrls.length - Math.min(own.length, imageUrls.length),
    clips:
      clipPrompts && clipSeconds?.length === clipPrompts.length
        ? clipPrompts.map((prompt, i) => ({ seconds: clipSeconds[i], prompt }))
        : undefined,
    chain: video.chain
      ? {
          workspaceId: row.workspace_id,
          key: `${row.id}:${row.attempt}:${(task.resubmits ?? 0) + (task.qaRedos ?? 0)}`,
          leadImages: video.firstFramePath ? 1 : 0,
        }
      : undefined,
    dissolve: video.dissolve,
  });
  return {
    taskId: started.taskId,
    model: started.model,
    provider: started.provider,
  };
}

/**
 * A finished storyboard video: checked (src/lib/studio/video/checks.ts), made
 * again where it failed (once, at Mellox's cost), or given its ending.
 */
const SOUNDTRACK_WAIT_MS = 4 * 60_000;

async function finishStoryboardVideo(
  row: JobRow,
  task: ProviderTask,
  check: Extract<MediaCheck, { state: "success" }>,
): Promise<
  | { state: "redo" }
  | { state: "wait" }
  | { state: "failed" }
  | { state: "ok"; dataUrl: string; warnings: string[] }
> {
  const plan = row.output.videoPlan!;
  const video = task.video!;
  // The voice and music usually finish before the clips. A slow one is
  // waited for a few minutes before the checks run (they cost a call), then
  // left out: sound never holds a video back for long.
  const sound = video.soundtrack ? await collectSoundtrack(video.soundtrack) : null;
  if (sound?.pending) {
    video.soundtrackWaitSince ??= Date.now();
    if (Date.now() - video.soundtrackWaitSince < SOUNDTRACK_WAIT_MS) return { state: "wait" };
  }
  // A completed voice or music bed will be mixed after the visual checks.
  // Do not reject an otherwise valid silent provider clip before that happens.
  const soundtrackAvailable = Boolean(sound?.voiceUrl || sound?.musicUrl);
  let dataUrl = check.dataUrl;
  if (!dataUrl) {
    const { safeFetch } = await import("@/server/safe-fetch");
    const response = await safeFetch(check.url!, {
      maxBytes: 120 * 1024 * 1024,
      timeoutMs: 30_000,
      onOverflow: "error",
    });
    if (!response.ok) throw new Error("Could not download the finished video.");
    dataUrl = `data:video/mp4;base64,${Buffer.from(response.bytes).toString("base64")}`;
  }
  let at = 0;
  const clips = plan.clipSeconds.map((seconds) => {
    const clip = { start: at, seconds };
    at += seconds;
    return clip;
  });
  let reference: Buffer | null = null;
  if (video.firstFramePath && isWorkspaceStoragePath(video.firstFramePath, row.workspace_id)) {
    // The reference only sharpens the check and gives the ending; a read that
    // fails leaves it out instead of stopping the video.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const stored = await downloadAssetObject(
        supabaseAdmin as unknown as SupabaseClient,
        video.firstFramePath,
      );
      if (stored.data) {
        const bytes = Buffer.from(await stored.data.arrayBuffer());
        // The checker and the ending read it as a JPEG.
        reference = await sharp(bytes, { failOn: "none" })
          .rotate()
          .jpeg({ quality: 90 })
          .toBuffer();
      }
    } catch (error) {
      console.warn("[studio] video reference unreadable", row.id, classify(error).message);
      reference = null;
    }
  }
  const result = await checkStudioVideo({
    dataUrl,
    kind: plan.kind,
    plan: clips,
    storyboard: plan.storyboard,
    audio: requiresSourceAudio({ requested: video.audio, soundtrackAvailable }),
    reference,
    logoWanted: wantsLogoInVideo(row.input?.intent?.brief),
    // A video that opens on the product's own photo must show that product.
    opensOnProduct:
      !row.input?.intent?.sourceContentId &&
      openingPhotoFor(plan.kind, row.input?.controls ?? {}) === "product",
  });
  const warnings: string[] = [];
  // The frames the checker saw are kept for staff, never shown as the piece.
  for (const [index, frame] of result.frames.entries())
    await persistAsset({
      workspaceId: row.workspace_id,
      idempotencyKey: `video-check:${row.id}:${task.taskId}:${task.qaRedos ?? 0}:${index}`,
      bytes: frame.bytes,
      assetType: "image",
      mimeType: "image/jpeg",
      metadata: { source: "video_review_frame", job_id: row.id, time: frame.time },
    }).catch(() => null);
  const redone = task.qaRedos ?? 0;
  if (result.failures.length) {
    const redo = redoPlan(result.failures, clips.length, { chained: !!video.chain, redone });
    if (!redo) {
      plan.check = { passed: false, redone, notes: result.failures.map((f) => f.reason) };
      // Safety is checked before this point by routedVideoProvider.check(). A
      // file-level defect still fails, but a finished safe video that only
      // misses the subjective visual bar after its free repair is delivered
      // for review instead of becoming the late, generic failure users saw.
      if (!canDeliverWithVisualWarning(result.failures, result.technicalFailures))
        return { state: "failed" };
      warnings.push(
        "We made the best available version after an automatic repair. Please review it before publishing.",
      );
    } else {
      if (isComposedTask(task.taskId)) {
        if (!(await redoComposedClips(task.taskId, redo.clips, redo.notes)))
          return { state: "failed" };
      } else {
        const restarted = await resubmitStudioVideo(row, task, {
          clips: redo.clips,
          text: redo.notes,
        });
        if (!restarted) return { state: "failed" };
        Object.assign(task, restarted);
      }
      task.qaRedos = redone + 1;
      resetCheckErrors(task);
      task.startedAt = Date.now();
      return { state: "redo" };
    }
  }
  const kind = videoKind(plan.kind);
  // The made voice and music go under the whole video, the clips' own sound ducked beneath.
  let hasAudio = video.audio && result.probe.hasAudio;
  // The video above has passed its checks. The finishing touches below (sound,
  // words, ending) each fail open: one that can't be added is left out with a
  // note, never the reason a checked, paid video is thrown away.
  const finishing = async (
    step: string,
    work: (current: string) => Promise<string>,
  ): Promise<boolean> => {
    const before = dataUrl!;
    try {
      const next = await work(before);
      videoBuffer(next);
      dataUrl = next;
      return true;
    } catch (error) {
      console.warn(`[studio] video ${step} left out`, row.id, classify(error).message);
      dataUrl = before;
      return false;
    }
  };
  let voiceMixed = false;
  let silent = false;
  if (soundtrackAvailable && sound) {
    const original = dataUrl;
    const mixed = await finishing("soundtrack", (current) =>
      mixSoundtrack(current, sound, {
        seconds: result.probe.duration,
        onMixed: (parts) => {
          voiceMixed = parts.voice;
        },
        // The clips' own sound stays only when they speak the voiceover themselves.
        keepClipAudio: !sound.musicUrl || (plan.voice && !video.soundtrack?.voice),
      }),
    );
    // A silent clip with a voice or music laid under it now has sound to keep.
    if (!mixed) voiceMixed = false;
    if (dataUrl !== original) hasAudio = true;
    else if (!hasAudio) {
      silent = true;
      warnings.push("The soundtrack could not be added, so this video is silent.");
    }
  }
  // The clips were told not to speak because a voiceover was being made.
  if (video.soundtrack?.voice && !voiceMixed && !silent)
    warnings.push(
      "The voiceover couldn't be added to this video. Watch it before publishing, or make it again.",
    );
  // The storyboard's words, spelled exactly, before the ending (never on the post or the card).
  const cues = textCues(plan.storyboard, clips, plan.kind, {
    duration: result.probe.duration,
    fromPicture: !!video.firstFramePath,
  });
  if (
    cues.length &&
    !(await finishing("words", (current) =>
      overlayWords(current, cues, {
        duration: result.probe.duration,
        width: result.probe.width,
        height: result.probe.height,
        style: video.wordStyle ?? {},
      }),
    ))
  )
    warnings.push(
      "The on-screen words could not be added to this video. Add them in your editor before publishing if you need them.",
    );
  const still = await (async () => {
    try {
      return kind.ending === "back-to-source"
        ? reference
        : kind.ending === "end-card" && plan.storyboard.endCard?.headline && video.endCardStyle
          ? await renderEndCard({
              ...video.endCardStyle,
              headline: plan.storyboard.endCard.headline,
              detail: plan.storyboard.endCard.detail,
              ratio: task.ratio,
            })
          : null;
    } catch (error) {
      console.warn("[studio] video end card left out", row.id, classify(error).message);
      return null;
    }
  })();
  if (
    still &&
    !(await finishing(
      "ending",
      async (current) =>
        (
          await endOnStill(current, still, {
            duration: result.probe.duration,
            width: result.probe.width,
            height: result.probe.height,
            audio: hasAudio,
          })
        ).dataUrl,
    ))
  )
    warnings.push("The closing frame could not be added, so this video ends on its last shot.");
  // Make sure what is saved is still a real video file.
  videoBuffer(dataUrl);
  if (sound)
    meterSoundtrack(sound, {
      workspaceId: row.workspace_id,
      userId: getRequestScope().userId ?? null,
    });
  plan.check ??= { passed: true, redone, notes: [passedNote(plan.kind, clips.length)] };
  if (result.visualUnavailable)
    warnings.push("The picture check was unavailable for this video. Watch it before publishing.");
  return {
    state: "ok",
    dataUrl,
    warnings,
  };
}

type MediaCheck =
  | { state: "pending" }
  | { state: "failed"; message: string; code?: string; retryable?: boolean }
  | { state: "success"; url?: string; dataUrl?: string; costUsd: number | null };

function isSafetyRefusal(error: unknown): boolean {
  return error instanceof MediaSafetyError && error.code === "refusal";
}

/**
 * A follow-up render was refused (a low balance, an outage) after this job
 * already had a picture: keep that picture instead of failing the piece.
 *   - a quality redo: the first render, already finished and reviewed;
 *   - a photo design: the person's own photos, in the layer this job drew or
 *     laid out by code at the post's size.
 * Null when there is nothing to keep.
 */
async function recoverRefusedImage(
  c: SupabaseClient,
  row: JobRow,
  task: ProviderTask,
): Promise<{
  dataUrl: string;
  finished: boolean;
  review: ImageReview | null;
  warning?: string;
} | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (task.firstRender) {
    const first = task.firstRender;
    // Our own unlinked asset, saved by this job before the redo.
    const stored = await downloadAssetObject(
      supabaseAdmin as unknown as SupabaseClient,
      first.storagePath,
    ).catch(() => null);
    task.firstRender = undefined;
    if (stored?.data)
      return {
        dataUrl: `data:image/png;base64,${Buffer.from(await stored.data.arrayBuffer()).toString("base64")}`,
        finished: true,
        review: first.review,
      };
  }
  if (task.photoDesign) {
    const size = (IMAGE_SIZE_BY_RATIO[task.ratio] ?? "1024x1280").split("x").map(Number);
    const recovered = await recoverPhotoDesign({
      client: c,
      workspaceId: row.workspace_id,
      jobId: row.id,
      slot: task.slot,
      task: task.photoDesign,
      width: size[0] || 1024,
      height: size[1] || 1280,
    });
    if (recovered)
      return {
        dataUrl: recovered.dataUrl,
        finished: false,
        review: null,
        warning: recovered.warning,
      };
  }
  return null;
}

/**
 * Models don't always return the shape asked for (3:4 for 4:5, a square for
 * 9:16): bring every finished model image to exactly the requested ratio.
 * A near miss is cover-cut; a picture far off the shape is shown whole over a
 * blurred copy of itself so no words at its edges are cut. A design layer
 * (key-coloured windows) and the carousel backdrop are always cover-cut, since
 * a blurred key colour would read as a window. Fails open.
 */
async function fitPortraitImage(
  dataUrl: string,
  ratio: AspectRatio,
  opts: { coverOnly?: boolean } = {},
): Promise<string> {
  try {
    const match = /^data:image\/(?:png|jpe?g|webp);base64,(.+)$/i.exec(dataUrl);
    if (!match) return dataUrl;
    const input = Buffer.from(match[1], "base64");
    const dimensions = await sharp(input).metadata();
    if (!dimensions.width || !dimensions.height) return dataUrl;
    const target = RATIOS[ratio] ? RATIOS[ratio].w / RATIOS[ratio].h : null;
    if (!target) return dataUrl;
    const actual = dimensions.width / dimensions.height;
    const mismatch = Math.max(actual / target, target / actual);
    if (mismatch < 1.01) return dataUrl;
    const named = IMAGE_SIZE_BY_RATIO[ratio]?.split("x").map(Number);
    const long = Math.max(1024, Math.min(1792, Math.max(dimensions.width, dimensions.height)));
    const [width, height] =
      named && named.length === 2
        ? named
        : target >= 1
          ? [long, Math.round(long / target)]
          : [Math.round(long * target), long];
    let bytes: Buffer;
    if (opts.coverOnly || mismatch <= 1.2) {
      bytes = await sharp(input)
        .resize(width, height, { fit: "cover", position: "centre" })
        .png()
        .toBuffer();
    } else {
      bytes = await fitWhole(input, width, height);
    }
    return `data:image/png;base64,${bytes.toString("base64")}`;
  } catch (error) {
    console.warn("[studio] image could not be fitted to its ratio", error);
    return dataUrl;
  }
}

/** One status read of a render; the finished file comes back as a URL or its bytes. */
async function checkMediaTask(task: ProviderTask): Promise<MediaCheck> {
  if (task.kind === "image") {
    if (!isImageTask(task.taskId)) {
      // A render started on the retired KIE image path before this release.
      return {
        state: "failed",
        message: "This render was started on a retired image service. Try again.",
      };
    }
    const image = await checkImageTask(task.taskId);
    if (image.state !== "success") return image;
    return { state: "success", dataUrl: image.dataUrl, costUsd: image.costUsd };
  }
  const provider = task.provider ?? "kie";
  const check = await routedVideoProvider.check(task.taskId, provider);
  if (check.state === "pending") return { state: "pending" };
  if (check.state === "failed")
    return {
      state: "failed",
      message: check.message,
      code: check.code,
      retryable: check.retryable,
    };
  // The safety review may already have downloaded it; never fetch the file twice.
  const downloaded =
    check.downloaded ?? (await routedVideoProvider.download?.(check.videoUrl, provider));
  return downloaded
    ? { state: "success", dataUrl: downloaded.dataUrl, costUsd: check.costUsd }
    : { state: "success", url: check.videoUrl, costUsd: check.costUsd };
}

/* ───────────────────────── poll / advance ───────────────────────── */

/** A picture edit keeps the poster's look; only the render changes. */
function parentHeroLook(parent: JobRow | null | undefined): HeroLook | null {
  if (parent?.output?.heroLook) return parent.output.heroLook;
  const staging =
    stagingById(parent?.provider_tasks?.find((t) => t.slot === "main")?.productHero?.staging) ??
    stagingById(parent?.output?.artDirection);
  return staging ? { staging: staging.id, palette: "tint", light: "", set: "" } : null;
}

/**
 * This product poster's look and words (ADR-0040): code picks the staging,
 * colour mood, light and set off the brand's latest posters, then the concept
 * writer gives it its own idea and a fresh headline, both checked.
 */
async function planHeroLook(args: {
  job: JobRow;
  input: CreateJobInput;
  ctx: StudioContext;
  output: StudioJobOutput;
  product: HeroProduct;
}): Promise<HeroLook> {
  const { job, input, ctx, output, product } = args;
  const noWords = (ctx.style ? imageStyleInput(ctx.style)?.maxWords : undefined) === 0;
  const recentLooks = ctx.recent
    .map((r) => r.heroLook)
    .filter((l): l is Partial<HeroLook> => !!l?.staging);
  const fixedHeadline = quotedHeadline(input.intent.brief);
  const plan = planProductHero({
    seed: job.group_id,
    brief: input.intent.brief,
    product,
    headline: fixedHeadline ?? heroHeadline(output),
    noWords,
    recent: recentStagings(ctx.recent),
    recentLooks,
    context: input.controls.campaign ?? null,
    lean: ctx.taste?.lean.layout,
  });
  const concept = await writeHeroConcept({
    brandName: ctx.brandName,
    product,
    staging: plan.staging,
    look: plan.look,
    occasion: plan.occasion,
    topic: plan.topic,
    texture: plan.texture,
    ingredients: plan.ingredients,
    benefits: plan.copy.benefits ?? [],
    brief: input.intent.brief,
    caption: output.variants?.[0]?.body ?? null,
    draftHeadline: heroHeadline(output),
    fixedHeadline,
    audience: ctx.audience ?? null,
    allowText: plan.allowText,
    recent: recentLooks,
    // Round 9 (packs `sectors`): what this business shows and why it sells.
    // The type voice goes to the render prompt, not to the scene writer.
    skillLines: ((pick) => (pick.type ? pick.lines.slice(1) : pick.lines))(
      skillLinesFor({
        workspaceId: job.workspace_id,
        ctx,
        skills: creativeSkillsFor(job.workspace_id),
        typeVoice: input.controls.typeVoice,
        visual: true,
        format: job.type,
        seed: job.id,
      }),
    ),
  });
  return {
    ...plan.look,
    concept: concept.scene,
    headline: fixedHeadline ?? concept.headline ?? plan.look.headline ?? null,
    support: concept.support ?? plan.look.support ?? null,
  };
}

/** The words a product poster leads with: the piece's own on-image line, else a short title. */
function heroHeadline(output: StudioJobOutput): string | null {
  const line = output.onImageText?.trim() || output.adOnImage?.headline?.trim();
  if (line) return line;
  const title = output.title?.trim();
  return title && title.split(/\s+/).length <= 7 ? title : null;
}

/** The visual review compares a product poster with the real product. */
async function productReviewIdentity(client: Db, row: JobRow, hero: ProductHeroTask) {
  const [product] = await productHeroReferences(
    { referencePaths: [hero.productPath] },
    row.workspace_id,
  );
  const taste = row.output?.visualTaste;
  return {
    rules: [
      "Product identity: the first reference image is the real product. The poster must show this same product, with the same shape, proportions, colours, cap and label words, staged in its scene rather than pasted in a frame or card.",
      taste?.rules ?? "",
    ]
      .filter(Boolean)
      .join(" "),
    references: [
      ...(product ? [product] : []),
      ...(taste ? await resolveVisualReferenceUrls(row.workspace_id, taste) : []),
    ].slice(0, 3),
  };
}

/**
 * The words a Story frame or carousel slide was asked to draw, for its review:
 * the prompt itself is too long to send whole. Null when it has none to check
 * (an ad, a wordless background, artwork whose type is drawn by code).
 */
function seriesExactWords(row: JobRow, task: ProviderTask): string | null {
  if (row.type !== "story" && row.type !== "carousel") return null;
  if (row.type === "story" && row.output?.visualTaste?.direction.composed) return null;
  const words = sentWords(task.prompt) ?? [];
  const frame = row.type === "story" ? /^frame:(\d+)$/.exec(task.slot) : null;
  const options = frame ? (row.output?.story?.frames?.[Number(frame[1])]?.options ?? []) : [];
  const all = [...words, ...options];
  return all.length
    ? `Exact words: ${all.map((w) => JSON.stringify(w)).join(", ")}. No other words.`
    : null;
}

/** What an image model is told when it changes one picture of a set. */
const SERIES_EDIT_RULE = (piece: "slide" | "frame", hasLead: boolean) =>
  [
    `EDIT OF ONE FINISHED ${piece.toUpperCase()}: the first attached image is this ${piece} as it is now. Change only what the revision request asks and set the exact words below; keep every other part as it is (picture, layout, type, colours).`,
    hasLead
      ? `The second attached image is ${piece} 1 of the same set, for its shared look only. Never copy its words or its picture.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Which pictures of a set are drawn, and what they are drawn from. A new set
 * draws them all. One changed slide starts from its own picture with slide 1
 * beside it; a set that stopped halfway draws what is missing from slide 1.
 */
async function seriesStart(job: JobRow, input: CreateJobInput, output: StudioJobOutput) {
  const own = seriesEditSlot(input);
  const finishing = isFinishRequest(input);
  const pathOf = (slot: string) => {
    const path = output.media?.find((m) => m.slot === slot && m.status === "ready")?.storagePath;
    return path && isWorkspaceStoragePath(path, job.workspace_id) ? path : null;
  };
  const ownPath = own ? pathOf(own) : null;
  const first = job.type === "carousel" ? "slide:0" : "frame:0";
  // A Story's frames are meant to differ, so only an edit is shown frame 1.
  const leadPath =
    (own && own !== first) || (finishing && job.type === "carousel") ? pathOf(first) : null;
  const [ownUrl, leadUrl] = await Promise.all(
    [ownPath, leadPath].map((path) => (path ? signAssetPath(path) : null)),
  );
  return {
    own: ownUrl ? own : null,
    leadUrl,
    makes: (slot: string) => (own ? slot === own : finishing ? !pathOf(slot) : true),
    references: (rest: string[]) =>
      ownUrl || leadUrl
        ? [...new Set([ownUrl, leadUrl, ...rest].filter((url): url is string => !!url))].slice(0, 4)
        : rest,
    paths: {
      ...(ownUrl && ownPath ? { referenceAssetPath: ownPath } : {}),
      ...(leadUrl && leadPath
        ? ownUrl
          ? { seriesLeadPath: leadPath }
          : { referenceAssetPath: leadPath }
        : {}),
    },
  };
}

const WordsRepairSchema = z.object({
  lines: z.array(z.object({ name: z.string().max(60), text: z.string().max(4000) })).max(60),
});

const SeriesWordsSchema = z.object({
  kicker: z.string().max(80).default(""),
  heading: z.string().min(1).max(240),
  body: z.string().max(600).default(""),
});

/** The new words of one slide or frame. The rest of the set is reference only. */
async function rewriteSeriesWords(
  output: StudioJobOutput,
  slot: string,
  input: CreateJobInput,
  ctx: StudioContext,
): Promise<StudioJobOutput> {
  const index = slotIndex(slot);
  const pieces = output.slides ?? output.story?.frames ?? [];
  const current = pieces[index];
  if (!current) return output;
  const say = (piece: { kicker?: string; heading: string; body: string }) => ({
    kicker: piece.kicker ?? "",
    heading: piece.heading,
    body: piece.body,
  });
  const next = (await runStructuredPrompt({
    route: "studio.captions",
    system: `You change the words on ONE ${input.type === "story" ? "Story frame" : "carousel slide"} for ${ctx.brandName}. Do exactly what the person asks and nothing more: words they give are used letter for letter, and any field they don't mention is returned unchanged. Keep the language and about the same length. Never add a fact, figure, offer or name that isn't already in the set or the request. Return JSON: {"kicker":string,"heading":string,"body":string}.`,
    user: JSON.stringify({
      request: input.refine!.instruction,
      change: { number: index + 1, ...say(current) },
      wholeSetForReference: pieces.map(say),
    }),
    schema: SeriesWordsSchema as never,
    maxTokens: 600,
    temperature: 0.3,
    regenerate: true,
  })) as z.infer<typeof SeriesWordsSchema>;
  const words = {
    kicker: next.kicker.trim() || undefined,
    heading: next.heading.trim() || current.heading,
    body: next.body.trim(),
    // The highlighted words must still be in the heading.
    emphasis:
      current.emphasis && next.heading.includes(current.emphasis) ? current.emphasis : undefined,
  };
  if (output.slides)
    return {
      ...output,
      slides: output.slides.map((s, i) => (i === index ? { ...s, ...words } : s)),
    };
  return {
    ...output,
    story: {
      ...output.story!,
      frames: output.story!.frames.map((f, i) => (i === index ? { ...f, ...words } : f)),
    },
  };
}

async function retryReferenceUrls(client: Db, row: JobRow, task: ProviderTask) {
  // A design layer is made from its contact sheet, never from the photos.
  if (task.photoDesign) return photoDesignReferences(task.photoDesign, row.workspace_id);
  // A product poster is always remade from the product itself.
  if (task.productHero) return productHeroReferences(task.productHero, row.workspace_id);
  // A meme remix is always redrawn from its template.
  if (task.meme) {
    const template = memeTemplate(task.meme.templateId);
    const url = template ? await memeTemplateDataUrl(template) : null;
    return url ? [url] : [];
  }
  const ids = row.input?.controls?.referenceAssetIds;
  if (!ids?.length && !row.output?.visualTaste) return task.referenceAssets;
  const supplied = await resolveStudioReferences(client, row.workspace_id, ids);
  const previous =
    task.referenceAssetPath && isWorkspaceStoragePath(task.referenceAssetPath, row.workspace_id)
      ? await signAssetPath(task.referenceAssetPath)
      : null;
  const lead =
    task.seriesLeadPath && isWorkspaceStoragePath(task.seriesLeadPath, row.workspace_id)
      ? await signAssetPath(task.seriesLeadPath)
      : null;
  const style =
    task.styleReferences === false
      ? []
      : row.output?.visualTaste
        ? await resolveVisualReferenceUrls(row.workspace_id, row.output.visualTaste)
        : (task.referenceAssets ?? []);
  return [
    ...new Set([
      ...(previous ? [previous] : []),
      ...(lead ? [lead] : []),
      ...supplied.map((reference) => reference.url),
      ...style,
    ]),
  ].slice(0, 4);
}

export function advanceStudioJob(client: unknown, row: JobRow): Promise<JobRow> {
  return withWorkflow(
    { kind: "studio_job", id: row.id, stage: "poll", workspaceId: row.workspace_id },
    () => advanceJob(client, row),
  );
}

async function advanceJob(client: unknown, row: JobRow): Promise<JobRow> {
  const c = db(client);
  if (studioJobIsStale(row)) {
    const { data, error } = await studioJobWriter(c)
      .from("studio_jobs")
      .update({
        status: "failed",
        error: {
          category: "timeout",
          message:
            "This generation was interrupted. Your previous version is safe. Please try again.",
          retryable: true,
        },
        completed_at: new Date().toISOString(),
        lease_until: null,
      })
      .eq("id", row.id)
      .eq("stage_at", row.stage_at)
      .in("status", ["running", "queued"])
      .select(JOB_COLS)
      .maybeSingle();
    if (error) throw new Error("Could not recover interrupted generation.");
    if (data) {
      if (!row.parent_job_id) await markDraftsFailed(c, row.workspace_id, row.content_item_ids);
      return data as JobRow;
    }
    return (await getJobRow(c, row.workspace_id, row.id)) ?? row;
  }
  if (row.status !== "running") return row;
  const pending = (row.provider_tasks ?? []).filter((t) => t.state === "pending");
  if (!pending.length) return row;

  const now = Date.now();
  const { data: leased } = await studioJobWriter(c)
    .from("studio_jobs")
    .update({ lease_until: new Date(now + LEASE_MS).toISOString() })
    .eq("id", row.id)
    .eq("status", "running")
    .or(`lease_until.is.null,lease_until.lt.${new Date(now).toISOString()}`)
    .select(JOB_COLS);
  if (!leased?.length) return row; // another poll is advancing it
  // `row` was read before the lease: another poll may have moved the job on
  // since, so work only from what the lease returned (never pay twice).
  row = { ...row, ...(leased[0] as Partial<JobRow>) };
  if (!(row.provider_tasks ?? []).some((t) => t.state === "pending")) {
    await studioJobWriter(c)
      .from("studio_jobs")
      .update({ lease_until: null })
      .eq("id", row.id)
      .eq("status", "running");
    return row;
  }

  const tasks = [...row.provider_tasks];
  const media = [...(row.output?.media ?? [])];
  const assetIds = [...(row.asset_ids ?? [])];
  const warnings = [
    ...(row.output?.warnings ?? []),
    ...tasks.flatMap((task) => (task.referenceWarning ? [task.referenceWarning] : [])),
  ];
  let stage: StageId = row.stage;

  const advanceTask = async (task: ProviderTask): Promise<void> => {
    if (task.state !== "pending") return;
    const slot = media.findIndex((m) => m.slot === task.slot);
    const setMedia = (patch: Partial<MediaOutput>) => {
      if (slot >= 0) media[slot] = { ...media[slot], ...patch };
    };
    try {
      // A carousel slide waiting for slide 1: start it once slide 1 is ready,
      // with slide 1 as its first reference (ADR-0051). If slide 1 failed for
      // good the set can't be delivered, so nothing more is rendered.
      if (task.anchor && !task.anchor.started) {
        const lead = tasks.find((t) => t.slot === task.anchor!.slot);
        if (lead && lead.state === "pending") return;
        if (lead?.state === "failed") {
          task.state = "failed";
          task.failure = lead.failure ?? {
            category: "provider",
            message: "The first slide couldn't be made. Please try again.",
            retryable: true,
          };
          setMedia({ status: "failed", error: task.failure.message });
          return;
        }
        const leadPath =
          lead?.state === "done"
            ? media.find((m) => m.slot === task.anchor!.slot)?.storagePath
            : undefined;
        const leadUrl =
          leadPath && isWorkspaceStoragePath(leadPath, row.workspace_id)
            ? await signAssetPath(leadPath)
            : null;
        await requireActiveJob(c, row);
        // A brand with a learned style stores no links on the task: the photos
        // the person chose are signed again, so every slide sees them.
        const own =
          task.referenceAssets ??
          (
            await resolveStudioReferences(
              c,
              row.workspace_id,
              row.input?.controls?.referenceAssetIds,
            ).catch((error: unknown) => {
              console.warn("[studio] slide photos unavailable", row.id, error);
              return [];
            })
          ).map((reference) => reference.url);
        const references = [...new Set([...(leadUrl ? [leadUrl] : []), ...own])].slice(0, 4);
        const started = await startImageTask({
          costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt: leadUrl
            ? task.prompt
            : task.prompt.replace(
                /^The first (?:reference|attached) image is slide 1 of this carousel.*$/m,
                "",
              ),
          size: IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize,
          referenceAssets: references,
          meterRoute: "studio.image.slide",
          quality: task.quality,
        });
        Object.assign(task, {
          ...started,
          referenceAssets: references,
          // Retries and redos keep slide 1 first.
          ...(leadPath ? { referenceAssetPath: leadPath } : {}),
          anchor: { ...task.anchor, started: true },
          startedAt: Date.now(),
        });
        return;
      }
      // Set when a refused or lost follow-up render is replaced by a picture this job
      // already has (the first render before a redo, or the person's photos
      // laid out by code): it is saved as it is, with no second review.
      let restored: {
        dataUrl: string;
        finished: boolean;
        review: ImageReview | null;
        warning?: string;
      } | null = null;
      // A recap still waiting for its animated photos has not started yet.
      const waitingToStart = !!task.clipEdit && !task.clipEdit.startedAt;
      const timedOut = !waitingToStart && studioProviderTaskIsTimedOut(task, now);
      // A picture whose result never arrived (its background render was cut
      // off by a restart, or its result was lost on the way back) is made
      // again once at Mellox's cost, unless the result is in after all.
      if (
        timedOut &&
        task.kind === "image" &&
        isImageTask(task.taskId) &&
        (task.lostRestarts ?? 0) < IMAGE_LOST_RESTARTS &&
        (await checkImageTask(task.taskId)).state === "pending"
      ) {
        const restarted = await (async () => {
          await requireActiveJob(c, row);
          return startImageTask({
            costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
            prompt: task.prompt,
            size: IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize,
            model: task.model,
            referenceAssets: await retryReferenceUrls(c, row, task),
            quality: task.quality,
            background: task.photoDesign?.background,
            meterRoute: "studio.image.rerender",
          });
        })().catch((error: unknown) => {
          // A job someone stopped stays stopped; anything else falls back to the plain timeout.
          if (error instanceof StudioJobError && error.status === 409) throw error;
          console.warn("[studio] lost image restart failed", row.id, classify(error).message);
          return null;
        });
        if (restarted) {
          console.warn("[studio] image render lost; started again", row.id, task.taskId);
          Object.assign(task, {
            taskId: restarted.taskId,
            lostRestarts: (task.lostRestarts ?? 0) + 1,
            startedAt: Date.now(),
          });
          return;
        }
      }
      if (
        timedOut &&
        !(
          task.kind === "image" &&
          isImageTask(task.taskId) &&
          (await checkImageTask(task.taskId)).state !== "pending"
        )
      ) {
        if (task.kind === "image")
          restored = await recoverRefusedImage(c, row, task).catch(() => null);
        if (!restored) {
          task.state = "failed";
          task.failure = {
            category: "timeout",
            message: "The image render took too long. Try again.",
            retryable: true,
          };
          setMedia({ status: "failed", error: task.failure.message });
          return;
        }
        console.warn("[studio] follow-up render lost; kept the picture", row.id, task.slot);
        if (restored.warning) warnings.push(restored.warning);
      }
      if (task.clipEdit) {
        const fail = (failure?: JobErrorInfo) => {
          task.state = "failed";
          task.failure = failure ?? {
            category: "provider",
            message: CLIP_EDIT_FAILED,
            retryable: true,
          };
          setMedia({ status: "failed", error: task.failure.message });
        };
        const waiting = (task.clipEdit.waitFor ?? []).map((s) => tasks.find((t) => t.slot === s));
        const missed = waiting.find(
          (t) => !t || t.state === "failed" || (t.state === "done" && !t.assetPath),
        );
        if (missed !== undefined || waiting.some((t) => !t)) {
          fail(missed?.failure);
          return;
        }
        if (waiting.some((t) => t!.state === "pending")) return;
        const parked = task.clipEdit.startedAt ? await readClipEdit(task.taskId) : null;
        if (!parked || (parked.state === "running" && now - parked.at > CLIP_EDIT_STALL_MS)) {
          // Not started yet (it waited for animated photos), or it stopped.
          if (task.clipEdit.startedAt) {
            if ((task.resubmits ?? 0) >= VIDEO_RESUBMITS) {
              fail();
              return;
            }
            task.resubmits = (task.resubmits ?? 0) + 1;
          }
          await requireActiveJob(c, row);
          task.clipEdit.startedAt = now;
          task.startedAt = now;
          startClipEdit({
            client: c,
            workspaceId: row.workspace_id,
            jobId: row.id,
            taskId: task.taskId,
            task: task.clipEdit,
            contentItemIds: row.content_item_ids ?? [],
            motionPaths: waiting.map((t) => t!.assetPath!),
          });
          return;
        }
        if (parked.state === "running") return;
        if (parked.state === "failed") {
          // A refused motion graphic says so; anything else is the clip message.
          fail(
            task.clipEdit.mode === "motion"
              ? { category: "quality", message: parked.message, retryable: true }
              : undefined,
          );
          return;
        }
        stage = "save";
        task.state = "done";
        warnings.push(...parked.warnings);
        assetIds.push(parked.assetId);
        setMedia({
          status: "ready",
          assetId: parked.assetId,
          storagePath: parked.storagePath,
          error: undefined,
        });
        return;
      }
      let check: MediaCheck = restored
        ? { state: "success", dataUrl: restored.dataUrl, costUsd: null }
        : await checkMediaTask(task);
      if (check.state === "pending") {
        if (task.checkErrors || task.checkErrorsSince) resetCheckErrors(task);
        return;
      }
      if (check.state === "failed") {
        // Image attempts are metered where they ran; a failed video costs nothing.
        const next =
          task.kind === "image" && check.retryable !== false && check.code !== "safety_unavailable"
            ? task.fallbacks[0]
            : undefined;
        // Pictures sent together (Story frames, carousel slides, versions):
        // OpenRouter holds each one's worst-case cost, so on a low balance most
        // of a burst is refused (402/429) in a split second while one is made.
        // The refusal waits (awaitingRetry) and is sent again one at a time once
        // nothing else is rendering (retriesToStart, after this loop), on the
        // same model, instead of failing the whole set (image-retry.ts).
        if (
          shouldRetryRefusal({ task, code: check.code }) &&
          (task.resubmits ?? 0) < IMAGE_BALANCE_RESUBMITS
        ) {
          task.awaitingRetry = true;
          return;
        }
        if (next) {
          await requireActiveJob(c, row);
          const size = IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize;
          const restarted = await (async () =>
            startImageTask({
              costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
              prompt: task.prompt,
              size,
              model: next,
              referenceAssets: await retryReferenceUrls(c, row, task),
              quality: task.quality,
              background: task.photoDesign?.background,
              meterRoute: "studio.image.rerender",
            }))().catch((error: unknown) => {
            // A redo that can't start again falls back to its first picture, below.
            if (!task.firstRender || isSafetyRefusal(error)) throw error;
            console.warn("[studio] redo fallback not started", row.id, classify(error).message);
            return null;
          });
          if (restarted) {
            Object.assign(task, {
              taskId: restarted.taskId,
              model: next,
              fallbacks: task.fallbacks.slice(1),
              startedAt: Date.now(),
            });
            return;
          }
        }
        // The provider's task has ended, so a new submission can never run the
        // same video twice. Only an outage-type failure is made again, never a
        // refusal. A failed video costs nothing.
        if (
          task.kind === "video" &&
          task.video &&
          check.retryable === true &&
          check.code !== "refusal" &&
          (task.resubmits ?? 0) < VIDEO_RESUBMITS
        ) {
          await requireActiveJob(c, row);
          const restarted = await resubmitStudioVideo(row, task).catch((error: unknown) => {
            console.warn("[studio] video resubmit failed", classify(error).message);
            return null;
          });
          if (restarted) {
            Object.assign(task, {
              ...restarted,
              resubmits: (task.resubmits ?? 0) + 1,
              checkErrors: 0,
              checkErrorsSince: undefined,
              startedAt: Date.now(),
            });
            return;
          }
        }
        // Never lose a picture this job already has over a refused follow-up
        // (a quality redo, a second design layer): a safety refusal still fails.
        const safetyRefusal = check.code === "refusal" || check.code === "safety_unavailable";
        // A checker outage is not a refusal: a first picture that already passed
        // the output check is still good.
        const checkerDown = check.code === "safety_unavailable" && !!task.firstRender;
        if (task.kind === "image" && (!safetyRefusal || checkerDown)) {
          restored = await recoverRefusedImage(c, row, task).catch(() => null);
          if (restored)
            console.warn("[studio] follow-up render refused; kept the picture", row.id, task.slot);
        }
        if (!restored) {
          task.state = "failed";
          task.failure = {
            category: safetyRefusal ? "safety" : "provider",
            message:
              check.code === "insufficient_credits"
                ? task.kind === "video"
                  ? VIDEOS_PAUSED
                  : PICTURES_PAUSED
                : userSafeMessage(check.message, "The render failed. Please try again."),
            retryable: check.retryable ?? true,
          };
          // The provider's own words stay in the log, never on the piece.
          console.warn("[studio] render failed", row.id, task.slot, check.code, check.message);
          setMedia({ status: "failed", error: task.failure.message });
          return;
        }
        if (restored.warning) warnings.push(restored.warning);
        check = { state: "success", dataUrl: restored.dataUrl, costUsd: null };
      }
      stage = "save";
      await setStage(c, row.id, "save");
      // A storyboard video is checked before anyone sees it. A bad clip is
      // made again once at Mellox's cost; a video that still fails is not
      // delivered, and the person is not charged.
      const storyboarded =
        task.kind === "video" && !!task.video?.clipPrompts && !!row.output?.videoPlan;
      if (storyboarded) {
        let finishError: unknown;
        const finished = await finishStoryboardVideo(row, task, check).catch((error: unknown) => {
          finishError = error;
          console.warn(
            "[studio] video finishing failed",
            row.id,
            error instanceof Error ? error.message : classify(error).message,
          );
          return { state: "error" as const };
        });
        if (finished.state === "redo" || finished.state === "wait") {
          await requireActiveJob(c, row);
          return;
        }
        // A passing error (a slow download, a busy encoder) is tried again on the next poll.
        if (finished.state === "error" && keepCollecting(task, finishError)) return;
        if (finished.state === "failed" || finished.state === "error") {
          task.state = "failed";
          task.failure = {
            category: "quality",
            message:
              finished.state === "failed"
                ? NOT_DELIVERED_MESSAGE
                : "The video couldn't be finished. You weren't charged. Please try again.",
            retryable: true,
          };
          setMedia({ status: "failed", error: task.failure.message });
          return;
        }
        check.dataUrl = finished.dataUrl;
        check.url = undefined;
        warnings.push(...finished.warnings);
      }
      if (
        task.kind === "video" &&
        row.output?.visualTaste &&
        !isMotionSlot(task.slot) &&
        !storyboarded
      ) {
        try {
          const { sampleVideoFrames } = await import("@/server/brand-visuals/video-frames.server");
          const { safeFetch } = await import("@/server/safe-fetch");
          const bytes = check.dataUrl
            ? Buffer.from(check.dataUrl.split(",")[1], "base64")
            : Buffer.from(
                (
                  await safeFetch(check.url!, {
                    maxBytes: 50 * 1024 * 1024,
                    timeoutMs: 15_000,
                    onOverflow: "error",
                  })
                ).bytes,
              );
          const sampled = await sampleVideoFrames(
            bytes,
            /^data:video\/webm/i.test(check.dataUrl ?? "") ? "video/webm" : "video/mp4",
          );
          const references = await resolveVisualReferenceUrls(
            row.workspace_id,
            row.output.visualTaste,
          );
          // Frames reviewed a few at a time; their notes are kept in frame order.
          const taste = row.output.visualTaste;
          const notes = await mapBounded(sampled.frames, VIDEO_PARALLEL, async (frame, index) => {
            const review = await reviewGeneratedImage(
              `data:image/png;base64,${frame.bytes.toString("base64")}`,
              `${row.output?.concept ?? row.title} · Video frame at ${frame.time.toFixed(1)} seconds`,
              undefined,
              { rules: taste.rules, references },
            );
            await persistAsset({
              workspaceId: row.workspace_id,
              idempotencyKey: `video-review:${row.id}:${task.taskId}:${index}`,
              bytes: frame.bytes,
              assetType: "image",
              mimeType: "image/png",
              metadata: { source: "video_review_frame", job_id: row.id, time: frame.time },
            });
            if (review?.status === "warn")
              return review.issues.map((issue) => `Video brand review: ${issue}`);
            return review
              ? []
              : ["Video brand review was unavailable. Check the video before publishing."];
          });
          warnings.push(...notes.flat());
          warnings.push("Check audio and caption timing before publishing this video.");
        } catch {
          warnings.push(
            "Video frame review was unavailable. Check the finished video before publishing.",
          );
        }
      }
      // A meme remix: the words go on the picture as drawn, then it is shown
      // whole on the post's canvas (cropping would cut its boxes).
      const remixed =
        task.meme && check.dataUrl && !restored
          ? await finishMemeRemix(check.dataUrl, task.meme)
          : null;
      if (task.meme && !remixed)
        warnings.push(
          "The meme's words couldn't be added to the picture. Check it before posting.",
        );
      let finalImage = restored
        ? restored.dataUrl
        : remixed
          ? await (async () => {
              const meta = await sharp(remixed).metadata();
              const canvas = sourcePhotoCanvas(
                { width: meta.width ?? 0, height: meta.height ?? 0 },
                task.ratio,
              );
              const bytes = canvas ? await fitWhole(remixed, canvas.width, canvas.height) : remixed;
              return `data:image/${canvas ? "png" : "jpeg"};base64,${bytes.toString("base64")}`;
            })()
          : check.dataUrl && task.kind === "image"
            ? await fitPortraitImage(check.dataUrl, task.ratio, {
                coverOnly: !!task.photoDesign || task.slot === BACKDROP_SLOT,
              })
            : check.dataUrl;
      if (task.photoDesign && finalImage && !restored) {
        const designed = await finishPhotoDesign({
          client: c,
          workspaceId: row.workspace_id,
          jobId: row.id,
          slot: task.slot,
          taskId: task.taskId,
          layerDataUrl: finalImage,
          task: task.photoDesign,
        });
        if (designed.state === "retry") {
          await requireActiveJob(c, row);
          const restarted = await startImageTask({
            costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
            prompt: designed.prompt,
            size: IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize,
            referenceAssets: await retryReferenceUrls(c, row, task),
            quality: task.quality,
            background: task.photoDesign.background,
            meterRoute: "studio.image.rerender",
          });
          task.photoDesign.attempts += 1;
          Object.assign(task, {
            taskId: restarted.taskId,
            model: restarted.model,
            fallbacks: restarted.fallbacks,
            prompt: designed.prompt,
            startedAt: Date.now(),
          });
          return;
        }
        if (designed.state === "failed") {
          console.warn("[studio] photo design could not hold the photos", designed.reason);
          task.state = "failed";
          task.failure = { category: "provider", message: PHOTO_DESIGN_FAILED, retryable: true };
          setMedia({ status: "failed", error: PHOTO_DESIGN_FAILED });
          return;
        }
        finalImage = designed.dataUrl;
        if (designed.warning) warnings.push(designed.warning);
      }
      if (
        task.compose &&
        finalImage &&
        !restored &&
        row.output?.visualTaste &&
        row.output.artwork
      ) {
        const art = await persistAsset({
          workspaceId: row.workspace_id,
          idempotencyKey: `studio-art:${row.id}:${task.slot}:${task.taskId}`,
          dataUrl: finalImage,
          assetType: "image",
          metadata: { source: "visual_composition_background", job_id: row.id },
        });
        if (!art.ok || !art.asset.storage_path)
          throw new Error("The editable image background could not be saved.");
        row.output.artwork = { ...row.output.artwork, artStoragePath: art.asset.storage_path };
        const { composeVisualArtwork } = await import("@/server/brand-visuals/compose.server");
        const composed = await composeVisualArtwork({
          art: Buffer.from(finalImage.split(",")[1], "base64"),
          snapshot: row.output.visualTaste,
          headline: row.output.artwork.headline,
          brandName: row.output.artwork.brandName,
          ratio: task.ratio,
          onWarning: (message) => warnings.push(message),
        });
        finalImage = `data:image/jpeg;base64,${composed.toString("base64")}`;
      }
      if (task.overlay && finalImage && !restored && row.output) {
        try {
          const art = await persistAsset({
            workspaceId: row.workspace_id,
            idempotencyKey: `studio-art:${row.id}:${task.slot}:${task.taskId}`,
            dataUrl: finalImage,
            assetType: "image",
            metadata: { source: "headline_overlay_background", job_id: row.id },
          });
          if (!art.ok || !art.asset.storage_path) throw new Error("background not saved");
          const { drawHeadlineOverlay } = await import("./headline-overlay.server");
          const drawn = await drawHeadlineOverlay({
            art: Buffer.from(finalImage.split(",")[1], "base64"),
            overlay: task.overlay,
          });
          finalImage = `data:image/jpeg;base64,${drawn.toString("base64")}`;
          if (task.slot === "main")
            row.output.artwork = {
              ...task.overlay,
              layout: "overlay",
              artStoragePath: art.asset.storage_path,
            };
        } catch (error) {
          // The picture is kept without its headline rather than failing the post.
          console.warn("[studio] headline overlay not drawn", error);
          warnings.push(OVERLAY_FAILED_NOTE);
        }
      }
      // A storyboard frame is a preview, never published: no vision review.
      const boardFrame = isBoardSlot(task.slot) || row.output?.storyboard?.status === "preview";
      // What the picture must do decides how it is judged (meme, sale, design).
      const reviewKind = reviewKindOf({
        category: resolveCategory(row.input?.intent ?? {}),
        type: row.type,
        goal: row.input?.intent?.goal,
      });
      // Slides 2 and on are compared with slide 1, the look they must share.
      const leadPath =
        row.type === "carousel" && /^slide:[1-9]\d*$/.test(task.slot) && !restored
          ? media.find((m) => m.slot === "slide:0" && m.status === "ready")?.storagePath
          : undefined;
      const leadForReview =
        leadPath && isWorkspaceStoragePath(leadPath, row.workspace_id)
          ? await signAssetPath(leadPath).catch(() => null)
          : null;
      let imageReview: ImageReview | null = restored
        ? restored.review
        : task.kind === "image" && finalImage && !boardFrame
          ? await reviewGeneratedImage(
              finalImage,
              (task.productHero
                ? [
                    row.title,
                    "A product poster: the brand's real product, cut out of its own photo, staged as the hero of a designed scene. Flag: the product shown inside a frame, card, box or window instead of in the scene; the product's shape, colours or label words differing from the reference product image; a second or invented product; clip-art or props that don't belong; misspelled or extra words.",
                    task.productHero.words.length
                      ? `Exact words: ${task.productHero.words.map((w) => JSON.stringify(w)).join(", ")}`
                      : "No words are expected on it apart from the product's own label.",
                  ]
                : task.photoDesign
                  ? [
                      row.title,
                      "A designed social post built around the brand's own real photos, which are placed in it unchanged. Judge the design around the photos, its words and legibility; flag any text, badge or shape that covers a person's face.",
                      task.photoDesign.plan.copy.length
                        ? `Exact words: ${task.photoDesign.plan.copy.map((line) => JSON.stringify(line.text)).join(", ")}`
                        : "No words are expected on it.",
                    ]
                  : row.type === "image" || row.type === "social"
                    ? // A post's picture is judged on its topic and its own
                      // banner words, never on the caption.
                      [
                        `Post topic (the picture must clearly be about this): ${postTopic({ title: row.output?.title ?? row.title, caption: row.output?.variants?.[0]?.body })}`,
                        // Round 9 relevance: the reviewer reads what the person asked for.
                        creativeSkillsFor(row.workspace_id).relevance && row.input?.intent?.brief
                          ? `The person's brief: ${String(row.input.intent.brief).replace(/\s+/g, " ").slice(0, 400)}`
                          : "",
                        `Scene asked for: ${(row.output?.concept ?? "").slice(0, 2600)}`,
                        // Exactly the words the prompt sent (headline and
                        // supporting lines), never words it didn't ask for.
                        ((sent) =>
                          sent?.length
                            ? `Exact words: ${sent.map((w) => JSON.stringify(w)).join(", ")}. No other words.`
                            : "No words are expected on it. Flag any caption-like sentence or paragraph drawn in it as extra text.")(
                          sentWords(task.prompt),
                        ),
                        `${
                          pictureJobFor({
                            deliverable: row.output?.briefRead?.deliverable,
                            productAsked: row.output?.briefRead?.productAsked,
                            goal: row.input?.intent?.goal,
                          }).review
                        } Clean and professional. Flag the picture as off-topic if it shows something unrelated to the post topic.${
                          creativeSkillsFor(row.workspace_id).relevance
                            ? " Also off-topic: a picture any rival business could post by swapping the logo."
                            : ""
                        }`,
                      ]
                    : [
                        row.title,
                        seriesExactWords(row, task),
                        row.output?.concept,
                        task.prompt.slice(-1900),
                        task.prompt.slice(0, 350),
                      ]
              )
                .concat(
                  task.logo
                    ? "The brand's logo is added after this review: never flag it as missing."
                    : "",
                )
                .filter(Boolean)
                .join("\n"),
              undefined,
              task.productHero
                ? await productReviewIdentity(c, row, task.productHero)
                : leadForReview
                  ? {
                      rules: row.output?.visualTaste?.rules ?? "",
                      references: [leadForReview],
                      series: true,
                    }
                  : row.output?.visualTaste
                    ? {
                        rules: row.output.visualTaste.rules,
                        // A picture made without the brand's old posts is judged
                        // on the written rules, not against posts it never saw.
                        references:
                          task.styleReferences === false
                            ? []
                            : await resolveVisualReferenceUrls(
                                row.workspace_id,
                                row.output.visualTaste,
                              ),
                      }
                    : undefined,
              reviewKind,
            )
          : null;
      const artIssues =
        imageReview?.issues.filter(
          (issue) =>
            !(task.compose || task.overlay) ||
            !/typograph|font|spelling|text|letter|logo|headline/i.test(issue),
        ) ?? [];
      // At most one more picture, at Mellox's cost: for a defect a person
      // can't live with (wrong words, wrong product, covered face, broken
      // anatomy), or for a picture clearly below the creative bar for its
      // kind with specific fixes (creativeRedo). Other notes stay notes.
      // Round 9 (flag `besttwo`): a new brand's first three picture posts get
      // a second take at Mellox's cost, and the better one is kept.
      const bestOfTwo =
        !restored &&
        !task.reviewAttempts &&
        task.kind === "image" &&
        task.slot === "main" &&
        !task.photoDesign &&
        !task.productHero &&
        !task.meme &&
        !boardFrame &&
        (row.type === "image" || row.type === "social") &&
        !row.input?.refine &&
        creativeSkillsFor(row.workspace_id).besttwo &&
        (await isNewBrandForPictures(c, row.workspace_id));
      const decision = creativeRedo(
        imageReview ? { ...imageReview, issues: artIssues } : null,
        reviewKind,
        // A kept picture is never sent for another render.
        restored ? Number.MAX_SAFE_INTEGER : (task.reviewAttempts ?? 0),
        { bestOfTwo },
      );
      const hardNow = hardImageDefects(artIssues).length > 0;
      // Round 10 quality ledger: what the delivered take scored (the kept
      // first take's numbers when it wins).
      const ledger = {
        score: decision.score,
        hard: hardNow,
        keptFirst: false,
        redoScore: null as number | null,
      };
      // The redo came back: keep the first picture if it was clearly better.
      // An unreviewed redo never replaces a reviewed picture without a hard defect.
      if (task.firstRender && finalImage) {
        const keepFirst =
          (!imageReview && !task.firstRender.hard) ||
          keepFirstRender(task.firstRender, {
            score: decision.score,
            hard: hardNow,
          });
        if (keepFirst) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          // Our own unlinked asset, saved by this job a moment ago.
          const stored = await downloadAssetObject(
            supabaseAdmin as unknown as SupabaseClient,
            task.firstRender.storagePath,
          ).catch(() => null);
          if (stored?.data) {
            finalImage = `data:image/png;base64,${Buffer.from(await stored.data.arrayBuffer()).toString("base64")}`;
            imageReview = task.firstRender.review;
            Object.assign(ledger, {
              score: task.firstRender.score,
              hard: task.firstRender.hard,
              keptFirst: true,
              redoScore: decision.score,
            });
            // The kept take's own word-free picture stays the one "Edit text" uses.
            if (task.firstRender.artStoragePath && row.output?.artwork)
              row.output.artwork = {
                ...row.output.artwork,
                artStoragePath: task.firstRender.artStoragePath,
              };
          }
        }
        task.firstRender = undefined;
      }
      if (decision.redo && finalImage) {
        await requireActiveJob(c, row);
        void recordQualityEvent({
          workspaceId: row.workspace_id,
          jobId: row.id,
          slot: task.slot,
          attempt: task.reviewAttempts ?? 0,
          final: false,
          studioType: row.type,
          reviewKind,
          review: imageReview,
          score: decision.score,
          hard: hardNow,
          redoReason: decision.reason,
          words: sentWords(task.prompt),
          caption: row.output?.variants?.[0]?.body ?? null,
          model: task.model,
          renderMs: Date.now() - task.startedAt,
          jobMs: Date.now() - Date.parse(row.created_at),
        });
        // Every redo keeps the first picture, so the better of the two wins
        // (keepFirstRender): a redo that isn't better never replaces it.
        if (imageReview) {
          const first = await persistAsset({
            workspaceId: row.workspace_id,
            idempotencyKey: `studio-review-first:${row.id}:${task.slot}:${task.taskId}`,
            dataUrl: finalImage,
            contentItemIds: [],
            assetType: "image",
            metadata: { source: "studio_review_first", job_id: row.id, image_review: imageReview },
          });
          if (first.ok && first.asset.storage_path)
            task.firstRender = {
              storagePath: first.asset.storage_path,
              score: decision.score,
              hard: hardNow,
              review: imageReview,
              ...(decision.reason === "best" ? { best: true } : {}),
              ...(row.output?.artwork?.artStoragePath
                ? { artStoragePath: row.output.artwork.artStoragePath }
                : {}),
            };
        }
        // The fix goes first so the image model's prompt limit can't cut it off.
        const repairPrompt = fitImagePrompt({
          must: [
            [
              decision.reason === "hard"
                ? "The previous render was rejected by visual quality review. Correct these specific visible defects and create a fresh, polished composition:"
                : decision.reason === "best"
                  ? `Make a second, different take on the same brief: a fresh composition of the same idea, not a copy of the first.${decision.fixes.length ? " Worth improving:" : ""}`
                  : "The previous render was below the creative bar. Make a fresh, stronger composition that applies these specific changes:",
              ...decision.fixes.map((issue) => `- ${issue}`),
              "Preserve the supplied brand identity and exact verified copy. Do not recreate the problem.",
              leadForReview
                ? "Keep the shared look of slide 1 (background, grid, type, colours) exactly: this is one slide of a set."
                : "",
            ].join("\n"),
          ],
          body: task.prompt,
        });
        const restarted = await (async () =>
          startImageTask({
            costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
            prompt: repairPrompt,
            size: IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize,
            referenceAssets: await retryReferenceUrls(c, row, task),
            quality: task.quality,
            background: task.photoDesign?.background,
            meterRoute: "studio.image.rerender",
          }))().catch((error: unknown) => {
          // The redo is optional: one that can't start (a budget, an outage)
          // leaves the finished picture, with its review notes.
          if (isSafetyRefusal(error)) throw error;
          console.warn("[studio] redo not started; kept the picture", row.id, error);
          return null;
        });
        if (restarted) {
          Object.assign(task, {
            taskId: restarted.taskId,
            model: restarted.model,
            fallbacks: restarted.fallbacks,
            prompt: repairPrompt,
            reviewAttempts: 1,
            startedAt: Date.now(),
          });
          return;
        }
        task.firstRender = undefined;
      }
      if (imageReview?.status === "warn")
        warnings.push(...imageReview.issues.map((issue) => `Visual review: ${issue}`));
      if (task.kind === "image" && !imageReview && !boardFrame && !restored)
        warnings.push("Visual review was unavailable. Check this artwork before publishing.");
      // The logo goes in a corner that is clear of words and the product
      // (measured, pickLogoCorner); with no clear corner it is left off.
      let savedImage = finalImage;
      if (finalImage && task.kind === "image" && task.logo) {
        const placed = await placeBrandLogo(finalImage, task.logo.url, task.logo.corner);
        savedImage = placed.dataUrl;
        if (placed.placement?.skipped) warnings.push(LOGO_LEFT_OFF_NOTE);
      }
      const assetToSave: Parameters<typeof persistAsset>[0] = {
        workspaceId: row.workspace_id,
        idempotencyKey: `studio:${row.id}:${task.slot}:${task.taskId}`,
        ...(savedImage ? { dataUrl: savedImage } : { sourceUrl: check.url }),
        // A version waits for a person to choose it before it becomes the post's picture.
        contentItemIds:
          isOptionSlot(task.slot) || isMotionSlot(task.slot) || isBoardSlot(task.slot)
            ? []
            : row.content_item_ids,
        assetType: task.kind,
        filename: `mellox-${row.type}-${task.ratio.replace(":", "x")}-${row.id.slice(0, 8)}`,
        platform: null,
        model: task.model,
        attempt: row.attempt,
        seed: row.group_id,
        promptVersion: "studio-2",
        metadata: {
          source: task.photoDesign
            ? "studio_photo_design"
            : task.productHero
              ? PRODUCT_HERO_SOURCE
              : "studio",
          job_id: row.id,
          aspect_ratio: task.ratio,
          studio_type: row.type,
          ...(task.photoDesign
            ? {
                source_asset_ids: task.photoDesign.assetIds,
                source_preserved: true,
                design_layer_path: task.photoDesign.layerPath ?? null,
              }
            : {}),
          ...(task.productHero
            ? {
                product_hero: {
                  product_id: task.productHero.productId,
                  source_asset_id: task.productHero.sourceAssetId,
                  cutout_asset_id: task.productHero.cutoutAssetId,
                  staging: task.productHero.staging,
                  palette: task.productHero.palette,
                },
              }
            : {}),
          ...(imageReview ? { image_review: imageReview } : {}),
        },
      };
      let persisted = await persistAsset(assetToSave);
      // The picture is made and reviewed: a storage hiccup only saves it again
      // (the save is idempotent), it never costs another render.
      for (
        let again = 1;
        task.kind === "image" &&
        !persisted.ok &&
        persisted.status >= 500 &&
        again <= IMAGE_SAVE_RETRIES;
        again++
      ) {
        await new Promise((resolve) => setTimeout(resolve, IMAGE_SAVE_RETRY_MS * again));
        persisted = await persistAsset(assetToSave);
      }
      // A finished video that couldn't be stored yet is still at the
      // provider: the next poll tries again (the save is idempotent).
      if (!persisted.ok && task.kind === "video" && keepCollecting(task, persisted.message)) return;
      if (task.kind === "video") {
        recordUsage({
          provider: task.provider === "kie" ? "kie" : "openrouter",
          model: task.model,
          kind: "video",
          units: 1,
          estCostUsd: check.costUsd ?? undefined,
          latencyMs: Date.now() - task.startedAt,
        });
      }
      if (!persisted.ok) {
        console.warn("[studio] finished media not saved", row.id, task.slot, persisted.message);
        task.state = "failed";
        task.failure = {
          category: "provider",
          message: `The finished ${task.kind === "video" ? "video" : "picture"} couldn't be saved. Please try again.`,
          retryable: true,
        };
        setMedia({ status: "failed", error: task.failure.message });
        return;
      }
      task.state = "done";
      if (task.kind === "image" && !boardFrame && !restored)
        void recordQualityEvent({
          workspaceId: row.workspace_id,
          jobId: row.id,
          slot: task.slot,
          attempt: task.reviewAttempts ?? 0,
          final: true,
          studioType: row.type,
          reviewKind,
          review: imageReview,
          score: ledger.score,
          hard: ledger.hard,
          keptFirst: ledger.keptFirst,
          redoScore: ledger.redoScore,
          words: sentWords(task.prompt),
          caption: row.output?.variants?.[0]?.body ?? null,
          model: task.model,
          renderMs: Date.now() - task.startedAt,
          jobMs: Date.now() - Date.parse(row.created_at),
        });
      if (isMotionSlot(task.slot)) task.assetPath = persisted.asset.storage_path ?? undefined;
      if (row.output?.storyboard) {
        if (task.kind === "video")
          row.output.storyboard = { ...row.output.storyboard, status: "ready" };
        else if (row.output.storyboard.status === "preview" && task.slot === "main")
          row.output.storyboard = {
            ...row.output.storyboard,
            assetId: persisted.asset.id,
            storagePath: persisted.asset.storage_path ?? undefined,
          };
      }
      assetIds.push(persisted.asset.id);
      setMedia({
        status: "ready",
        assetId: persisted.asset.id,
        storagePath: persisted.asset.storage_path ?? undefined,
        error: undefined,
      });
    } catch (err) {
      const failure = classify(err);
      // A paid video is finished or still rendering at the provider. A slow
      // download or a dropped connection while collecting it must not throw
      // it away: the next poll reads it again. Refusals and settled errors
      // still end it at once.
      if (
        task.kind === "video" &&
        failure.retryable &&
        failure.category !== "safety" &&
        failure.category !== "budget" &&
        keepCollecting(task, err)
      ) {
        console.warn("[studio] video check will be retried", failure.message);
        return;
      }
      task.state = "failed";
      task.failure =
        task.kind === "video" && failure.retryable
          ? {
              ...failure,
              message:
                "The video service stopped responding while we collected your video. Please try again.",
            }
          : failure;
      setMedia({ status: "failed", error: task.failure.message });
    }
  };

  // Finished pictures are checked, reviewed and saved side by side (a carousel's
  // slides finish together), and the lease is kept alive while that runs, so a
  // second poll never picks up the same slides and the set reaches the Library
  // in about one review's time instead of one per slide.
  const heartbeat = setInterval(() => {
    void studioJobWriter(c)
      .from("studio_jobs")
      .update({ lease_until: new Date(Date.now() + LEASE_MS).toISOString() })
      .eq("id", row.id)
      .eq("status", "running")
      .then(
        () => undefined,
        () => undefined,
      );
  }, LEASE_MS / 3);
  try {
    // Slides waiting for slide 1 go last, so they see it finished in this same poll.
    const waiting = tasks.filter((t) => t.state === "pending" && t.anchor && !t.anchor.started);
    await inPool(
      tasks.filter((t) => !waiting.includes(t)),
      ADVANCE_CONCURRENCY,
      advanceTask,
    );
    for (const task of waiting) await advanceTask(task);
    // Refused pictures are sent again one at a time once nothing else renders.
    for (const task of retriesToStart(tasks)) {
      try {
        await requireActiveJob(c, row);
        const restarted = await startImageTask({
          costTier: row.input.controls.paymentSource === "creation" ? "standard" : undefined,
          prompt: task.prompt,
          size: IMAGE_SIZE_BY_RATIO[task.ratio] as ImageSize,
          model: task.model || undefined,
          referenceAssets: await retryReferenceUrls(c, row, task),
          quality: task.quality,
          background: task.photoDesign?.background,
          meterRoute: "studio.image.rerender",
        });
        Object.assign(task, {
          taskId: restarted.taskId,
          model: restarted.model,
          resubmits: (task.resubmits ?? 0) + 1,
          awaitingRetry: false,
          startedAt: Date.now(),
        });
      } catch (err) {
        if (err instanceof StudioJobError) throw err;
        if (task.firstRender && !isSafetyRefusal(err)) {
          // A refused redo that can't be sent again: the next poll puts its
          // first picture back instead of failing the piece.
          task.awaitingRetry = false;
          task.resubmits = IMAGE_BALANCE_RESUBMITS;
          continue;
        }
        const failure = classify(err);
        task.state = "failed";
        task.awaitingRetry = false;
        task.failure = failure;
        const at = media.findIndex((m) => m.slot === task.slot);
        if (at >= 0) media[at] = { ...media[at], status: "failed", error: failure.message };
      }
    }
  } finally {
    clearInterval(heartbeat);
  }

  const done = tasks.every((t) => t.state !== "pending");
  const patch: Record<string, unknown> = {
    provider_tasks: tasks,
    output: { ...row.output, media, warnings: [...new Set(warnings)] },
    asset_ids: [...new Set(assetIds)],
    lease_until: null,
    stage,
  };

  const variationsJob =
    !!row.parent_job_id &&
    !!row.input &&
    isVariationsRequest({ ...row.input, type: row.type, parentJobId: row.parent_job_id });
  if (done && variationsJob) {
    // The post keeps its picture either way; only the versions can fail.
    const options = media.filter((m) => isOptionSlot(m.slot));
    const ready = options.filter((m) => m.status === "ready").length;
    const missed = options.length - ready;
    Object.assign(
      patch,
      ready
        ? {
            status: "succeeded",
            completed_at: new Date().toISOString(),
            output: {
              ...row.output,
              media,
              warnings: [
                ...new Set([
                  ...warnings,
                  ...(missed
                    ? [
                        `${missed} of ${options.length} versions couldn't be made. You weren't charged for them.`,
                      ]
                    : []),
                ]),
              ],
            },
          }
        : {
            status: "failed",
            completed_at: new Date().toISOString(),
            output: { ...row.output, media: media.filter((m) => !isOptionSlot(m.slot)) },
            error: tasks.find((task) => task.failure)?.failure ?? {
              category: "provider",
              message: "No new versions could be made. Your picture is unchanged.",
              retryable: true,
            },
          },
    );
  } else if (done) {
    const failed = media.filter((m) => m.status === "failed");
    const format = STUDIO_FORMATS[row.type];
    const mediaRequired =
      format.media === "image" ||
      format.media === "video" ||
      row.type === "carousel" ||
      row.type === "story";
    const isRefine = !!row.parent_job_id;
    // A connected carousel is drawn by code; its background picture is a
    // bonus, so a failed one never fails the carousel.
    const connected =
      row.type === "carousel" &&
      (isSeamless(row.output?.carousel?.design) ||
        row.output?.carousel?.design.flow === "composed");
    const incompleteSeries =
      !connected && (row.type === "carousel" || row.type === "story") && failed.length > 0;
    if (
      failed.length &&
      !connected &&
      mediaRequired &&
      (incompleteSeries || !media.some((m) => m.status === "ready"))
    ) {
      Object.assign(patch, {
        status: "failed",
        error: tasks.find((task) => task.slot === failed[0].slot)?.failure ?? {
          category: "provider",
          message: userSafeMessage(failed[0].error, "The render failed. Please try again."),
          retryable: true,
        },
        completed_at: new Date().toISOString(),
      });
      if (!isRefine) await markDraftsFailed(c, row.workspace_id, row.content_item_ids);
    } else {
      Object.assign(patch, {
        status: "succeeded",
        completed_at: new Date().toISOString(),
        output: {
          ...row.output,
          media,
          warnings: [...new Set(warnings)],
          partial: [
            ...(row.output?.partial ?? []),
            ...(connected ? [] : failed).map((m) => ({
              target: "media",
              error: m.error ?? "The visual failed to render.",
            })),
          ].filter(Boolean),
        },
      });
      let linked = true;
      if (connected && row.output?.slides && row.output.carousel) {
        const picture = media.find((m) => m.slot === BACKDROP_SLOT && m.status === "ready");
        const stored = await storeCarouselSlides({
          workspaceId: row.workspace_id,
          contentItemIds: row.content_item_ids,
          slides: row.output.slides,
          spec: row.output.carousel,
          coverPath: picture?.storagePath ?? null,
        });
        linked = !!stored;
      } else if (row.type === "carousel" && row.output?.slides && row.output.carousel) {
        linked = await linkGeneratedCarousel({
          workspaceId: row.workspace_id,
          contentItemIds: row.content_item_ids,
          slides: row.output.slides,
          spec: row.output.carousel,
          assets: row.output.slides.map((_, i) => {
            const m = media.find((entry) => entry.slot === `slide:${i}`);
            return { id: m?.assetId ?? "", path: m?.storagePath ?? "" };
          }),
        });
      }
      if (row.type === "story" && row.output?.story?.mode === "frames") {
        if (row.output.visualTaste?.direction.composed && row.output.story.spec) {
          const stored = await storeStoryFrames({
            workspaceId: row.workspace_id,
            contentItemIds: row.content_item_ids,
            frames: row.output.story.frames,
            look: row.output.story.spec,
            backgroundPaths: row.output.story.frames.map(
              (_, i) => media.find((m) => m.slot === `frame:${i}`)?.storagePath ?? null,
            ),
          });
          linked = !!stored;
          if (stored) {
            const { data: composedAssets } = await c
              .from("assets")
              .select("id,storage_path")
              .eq("workspace_id", row.workspace_id)
              .in("storage_path", stored.paths);
            for (const [i, path] of stored.paths.entries()) {
              const asset = composedAssets?.find((a) => a.storage_path === path);
              const m = media.find((entry) => entry.slot === `frame:${i}`);
              if (m) {
                m.storagePath = path;
                m.assetId = asset?.id;
              }
              if (asset) assetIds.push(asset.id);
            }
          }
        } else
          linked = await linkGeneratedStory({
            workspaceId: row.workspace_id,
            contentItemIds: row.content_item_ids,
            frames: row.output.story.frames,
            assets: row.output.story.frames.map((_, i) => {
              const m = media.find((entry) => entry.slot === `frame:${i}`);
              return { id: m?.assetId ?? "", path: m?.storagePath ?? "" };
            }),
          });
      }
      patch.asset_ids = [...new Set(assetIds)];
      if (!linked) {
        Object.assign(patch, {
          status: "failed",
          error: {
            category: "provider",
            message: "The complete image series could not be saved. Try again.",
            retryable: true,
          },
        });
        if (!isRefine) await markDraftsFailed(c, row.workspace_id, row.content_item_ids);
      } else {
        await revealDrafts(
          c,
          row.workspace_id,
          row.content_item_ids,
          !!row.input?.approve && row.output?.storyboard?.status !== "preview",
          media.find((m) => m.kind === "video" && m.status === "ready" && m.assetId)
            ? {
                assetId: media.find((m) => m.kind === "video" && m.status === "ready")!.assetId!,
                jobId: row.id,
              }
            : undefined,
        );
        await retireSourceDraft(c, row.workspace_id, row.input?.fromContentId, row.id);
      }
    }
  }

  await patchJob(c, row.id, patch);
  return (await getJobRow(c, row.workspace_id, row.id)) ?? row;
}

/* ───────────────────────── cancel ───────────────────────── */

export async function cancelStudioJob(
  client: unknown,
  workspaceId: string,
  id: string,
): Promise<StudioJob> {
  const c = db(client);
  const row = await getJobRow(c, workspaceId, id);
  if (!row) throw new StudioJobError(404, "Job not found");
  if (row.status !== "running" && row.status !== "queued") return presentJob(row);

  const { data, error } = await studioJobWriter(c)
    .from("studio_jobs")
    .update({
      status: "cancelled",
      completed_at: new Date().toISOString(),
      provider_tasks: (row.provider_tasks ?? []).map((t) => ({
        ...t,
        state: t.state === "pending" ? "failed" : t.state,
      })),
    })
    .eq("id", id)
    .in("status", ["running", "queued"])
    .select(JOB_COLS);
  if (error) throw new StudioJobError(503, "Could not stop this generation. Try again.");
  if (!data?.length) return presentJob((await getJobRow(c, workspaceId, id)) ?? row);
  const cancelled = (data?.[0] as JobRow | undefined) ?? row;

  // A brand-new creation leaves nothing behind; a revision keeps the drafts it
  // was revising (they were never changed by the unfinished render).
  if (!row.parent_job_id && row.content_item_ids.length) {
    const { data: rows } = await c
      .from("content_items")
      .select("id, status, meta")
      .in("id", row.content_item_ids);
    const drop = (
      (rows ?? []) as Array<{ id: string; status: string; meta: Record<string, unknown> | null }>
    )
      .filter((r) => r.status === "draft" && r.meta?.studio_state === "generating")
      .map((r) => r.id);
    if (drop.length) await c.from("content_items").delete().in("id", drop);
  }
  return presentJob(cancelled);
}

/* ───────────────────────── versions ───────────────────────── */

const LOCKED_STATUSES = ["scheduled", "publishing", "published", "partial_failed"];

async function assertPostEditable(client: Db, workspaceId: string, ids: string[]) {
  if (!ids.length) return;
  const { data } = await client
    .from("content_items")
    .select("status")
    .in("id", ids)
    .eq("workspace_id", workspaceId);
  if ((data ?? []).some((row) => LOCKED_STATUSES.includes(String(row.status))))
    throw new StudioJobError(
      409,
      "This post is already scheduled or published. Unschedule it before changing it.",
    );
}

/**
 * Make one of a job's versions (variations.ts) the post's picture. The old
 * picture becomes a version, so a person can switch back. Free: nothing is
 * rendered.
 */
export async function chooseStudioVariation(
  client: unknown,
  workspaceId: string,
  id: string,
  slot: string,
): Promise<StudioJob> {
  const c = db(client);
  const row = await getJobRow(c, workspaceId, id);
  if (!row) throw new StudioJobError(404, "Job not found");
  if (row.status !== "succeeded") throw new StudioJobError(409, "This version isn't ready yet.");
  const media = row.output?.media ?? [];
  const option = media.find((m) => m.slot === slot && isOptionSlot(m.slot));
  const main = media.find((m) => m.slot === "main");
  if (
    !option ||
    option.status !== "ready" ||
    !option.assetId ||
    !isWorkspaceStoragePath(option.storagePath, workspaceId)
  )
    throw new StudioJobError(404, "That version is no longer available.");
  await assertPostEditable(c, workspaceId, row.content_item_ids);
  await linkAssetToContent(workspaceId, row.content_item_ids, {
    id: option.assetId,
    path: option.storagePath!,
    assetType: option.kind,
  });
  const next = media.map((m) =>
    m.slot === slot
      ? { ...option, slot: "main" }
      : m.slot === "main" && main
        ? { ...main, slot }
        : m,
  );
  const { data, error } = await studioJobWriter(c)
    .from("studio_jobs")
    .update({ output: { ...row.output, media: next.map(({ url: _url, ...m }) => m) } })
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .eq("status", "succeeded")
    .select(JOB_COLS)
    .maybeSingle();
  if (error || !data) throw new StudioJobError(503, "Couldn't switch the picture. Try again.");
  invalidateStudioContext(workspaceId);
  return presentJob(data as JobRow);
}

/** Pieces whose earlier version can be put back as it was. Series are drawn by code. */
const RESTORABLE = new Set<StudioType>(["social", "image", "ad", "video", "script", "article"]);

/**
 * Undo an edit: put the post back to an earlier version of the same piece,
 * with that version's words and picture. Free: nothing is generated.
 */
export async function restoreStudioVersion(
  client: unknown,
  workspaceId: string,
  currentId: string,
  targetId: string,
): Promise<StudioJob> {
  const c = db(client);
  const [current, target] = await Promise.all([
    getJobRow(c, workspaceId, currentId),
    getJobRow(c, workspaceId, targetId),
  ]);
  if (!current || !target) throw new StudioJobError(404, "That version is no longer available.");
  if (
    current.group_id !== target.group_id ||
    target.status !== "succeeded" ||
    Date.parse(target.created_at) > Date.parse(current.created_at)
  )
    throw new StudioJobError(409, "Only an earlier version of this piece can be restored.");
  if (["running", "queued"].includes(current.status))
    throw new StudioJobError(409, "Wait for the current change to finish first.");
  if (!RESTORABLE.has(target.type))
    throw new StudioJobError(400, "Earlier versions of this format can't be restored yet.");
  const ids = current.content_item_ids.length ? current.content_item_ids : target.content_item_ids;
  await assertPostEditable(c, workspaceId, ids);
  const platforms = platformsFor(target.type, target.input?.controls?.platforms ?? []);
  const rows = draftRows(target.type, target.output, platforms);
  const written = await writeDrafts(c, { ...target, content_item_ids: ids }, rows, {
    restored_from_job: current.id,
    job_title: (target.title ?? "").slice(0, 120),
  });
  const main = target.output?.media?.find((m) => m.slot === "main" && m.status === "ready");
  if (main?.assetId && isWorkspaceStoragePath(main.storagePath, workspaceId))
    await linkAssetToContent(workspaceId, written, {
      id: main.assetId,
      path: main.storagePath!,
      assetType: main.kind,
    });
  // Later edits start from the restored version, so it points at today's rows.
  if (written.join() !== target.content_item_ids.join()) {
    const { error } = await studioJobWriter(c)
      .from("studio_jobs")
      .update({ content_item_ids: written })
      .eq("id", target.id)
      .eq("workspace_id", workspaceId);
    if (error) throw new StudioJobError(503, "Couldn't restore this version. Try again.");
  }
  invalidateStudioContext(workspaceId);
  return presentJob({ ...target, content_item_ids: written });
}
