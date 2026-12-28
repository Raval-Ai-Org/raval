// A Studio job, charged. The one place that pairs `createStudioJob` with its
// credit or video hold, shared by the jobs route (a person pressing Generate)
// and Autopilot (the worker, acting as a stored member). Same price either way.
import "server-only";
import { NON_SELLING, readBrief } from "@/lib/studio/brief-read";
import {
  studioChargeFor,
  studioCreditUnits,
  studioJobRenders,
  studioVideoCredits,
  studioTextOnlyRevision,
  type StudioCharge,
} from "@/lib/studio/billing";
import { isVariationsRequest, variationCount } from "@/lib/studio/variations";
import { canFinish, isFinishRequest, seriesEditSlot } from "@/lib/studio/series-edit";
import type { CreateJobInput, StudioJob } from "@/lib/studio/jobs";
import { createStudioJob } from "@/server/studio/runner.server";
import { beginDeferredMetered } from "@/server/billing/metered.server";
import { CREDIT_ACTIONS, videoFeatureFor, type CreditAction } from "@/lib/billing/catalog";
import { InsufficientBalanceError } from "@/server/billing/errors";
import { saveStudioBillingLink, settleStudioBilling } from "@/server/billing/studio-async.server";
import { runWithScope } from "@/server/request-context";
import type { WorkspaceRole } from "@/server/api-auth";
import { VIDEO_BILLING_HOLD_MS } from "@/lib/ugc/duration";
import { resolveStudioClips, resolveStudioReferences } from "./references.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { creationPointsFor, isCaptionRevision } from "@/lib/billing/creation";
import { getEntitlements } from "@/server/billing/entitlements.server";
import { requireBillingFeature } from "@/server/billing/feature.server";
import {
  captionEditsRemaining,
  linkCaptionEdit,
  reserveCaptionEdit,
  settleCaptionEdit,
} from "@/server/billing/creation.server";
import { HttpError } from "@/server/http-error";
import {
  imageFundsPaused,
  PICTURES_PAUSED,
  videoFundsPaused,
  VIDEOS_PAUSED,
  WRITING_PAUSED,
} from "@/server/ai/image-funds.server";
import { textFundsOut } from "@/server/ai/provider-funds.server";
import { quoteStudioVideo, shortClipCreditsForRecap } from "./video-quote.server";
import { MOTION_MAX_SECONDS, MOTION_MIN_SECONDS } from "@/lib/studio/motion/document";

/** A motion graphic with no length chosen: long enough for three beats and the end hold. */
const MOTION_DEFAULT_SECONDS = 12;
import { shortClipPlan } from "@/lib/studio/short-clip";
import { resolvePhotoMode } from "@/lib/studio/photo-design/mode";
import {
  isClipEditEnabled,
  isPhotoDesignEnabled,
  isProductHeroEnabled,
  isVideoStoryboardEnabled,
} from "@/lib/feature-flags";
import { needsStoryboard } from "@/lib/studio/video/board";
import { RECAP_AI_SECONDS } from "@/lib/studio/clip-edit";
import { pickFeaturedProduct, productPhotoControls } from "@/lib/products/feature";
import { isAiVideo, settleVideoControls } from "@/lib/studio/video/settle";
import { workspaceSellsService } from "./business-kind.server";

const BILLING_ROUTE: Record<CreateJobInput["type"], string> = {
  social: "studio.social",
  image: "studio.captions",
  carousel: "studio.carousel",
  story: "studio.story",
  video: "video",
  article: "studio.article",
  script: "studio.script",
  ad: "studio.ad",
};

export { studioJobRenders } from "@/lib/studio/billing";

const FREE_VIDEOS_USED =
  "Your free videos for this month are used. Check the price in credits and generate again.";
const PREMIUM_VIDEOS_USED =
  "Your premium videos for this month are used. Check the price in credits and generate again.";

/** Whether this job sends clips to a video provider (KIE or OpenRouter). */
export function rendersAtVideoProvider(
  input: Pick<CreateJobInput, "type" | "controls" | "parentJobId" | "refine">,
): boolean {
  if (!studioJobRenders(input)) return false;
  if (isAiVideo(input.type, input.controls)) return true;
  return (
    input.type === "video" &&
    input.controls.videoMode === "recap" &&
    input.controls.recapMotion === "ai"
  );
}

/** How many pictures an image model draws for this request (a whole set, not one). */
export function picturesIn(
  input: Pick<CreateJobInput, "type" | "controls" | "refine" | "parentJobId">,
): number {
  if (isVariationsRequest(input)) return variationCount(input.controls);
  if (seriesEditSlot(input)) return 1;
  if (input.type === "carousel") return input.controls.slideCount ?? 6;
  if (input.type === "story") return input.controls.frameCount ?? 3;
  return 1;
}

export type BilledStudioJob = {
  job: StudioJob;
  /** Refreshed from the wallet so held and spent credits stay distinct. */
  balance: number | null;
  /** What the job is priced at: credits, or video units for a video. */
  charge: { meter: "credits" | "video" | "premium_video" | "creation"; amount: number };
};

export async function createBilledStudioJob(args: {
  /** The RLS client for a person's request, or the service client for a worker. */
  client: unknown;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  input: CreateJobInput;
  /**
   * Which product to pick when none was chosen: one the brief names
   * (default, what Studio shows a person before they press Generate), or,
   * for a worker acting without a person, also one for a selling brief.
   */
  autoProduct?: "named" | "any";
  /**
   * A worker's new piece may carry the brand's own Inspo photos by itself,
   * only sometimes and in rotation (src/lib/inspo/media-rotation.ts). The
   * seed keeps the decision the same on a retry. Never used when a product
   * or photos were already chosen.
   */
  ownMediaSeed?: string;
  /**
   * A person's request: answer once the job exists and make it after the
   * response (see `createStudioJob`). Workers leave this off.
   */
  background?: boolean;
}): Promise<BilledStudioJob> {
  const { client, workspaceId, userId, role, input } = args;
  // Finishing a set that stopped halfway: the same request with the same
  // settings, read from the stored job, so only its missing pictures are made.
  if (isFinishRequest(input)) {
    const { getJobRow } = await import("./runner.server");
    const failed = await getJobRow(client as never, workspaceId, input.parentJobId!);
    if (!failed || !canFinish(failed))
      throw new HttpError(
        409,
        "This piece can't be finished from where it stopped. Make it again.",
      );
    input.controls = { ...failed.input.controls };
    input.intent = { ...failed.input.intent };
  }
  // No money for words or pictures at any provider right now: say so at once,
  // before any hold or writer spend, instead of failing the job ~40 s later.
  if (await textFundsOut()) throw new HttpError(503, WRITING_PAUSED);
  const drawsPicture =
    studioJobRenders(input) &&
    input.type !== "video" &&
    !(input.type === "story" && input.controls.storyMode === "video");
  if (drawsPicture && (await imageFundsPaused(picturesIn(input))))
    throw new HttpError(503, PICTURES_PAUSED);
  // The same for a video a provider renders, its storyboard included: a plan
  // nobody can film is money spent on nothing. Videos drawn by code (motion
  // graphics, camera-move recaps, the website reel, own clips) need no provider.
  if (rendersAtVideoProvider(input) && (await videoFundsPaused().catch(() => false)))
    throw new HttpError(503, VIDEOS_PAUSED);
  // A piece about a catalogue product (ADR-0035) must name one of this
  // workspace's products, and is made with that product's own photos unless
  // the person chose photos themselves. A product the brief names is picked
  // for the person too; a worker also features one for a selling brief that
  // names none (src/lib/products/feature.ts). Decided here, before pricing, so
  // the charge matches what runs.
  // An edit keeps what its piece had; "Generate again" is a new take and is
  // made the same way as the first one.
  const revision = Boolean(input.refine) || studioTextOnlyRevision(input);
  if (!input.controls.productId && !input.controls.noProduct && !revision) {
    const picked = await autoPickProduct(workspaceId, input, args.autoProduct ?? "named");
    if (picked) input.controls.productId = picked;
  }
  // Set when the product's own main photo was just chosen for a hero.
  let heroFromProduct = false;
  if (input.controls.productId) {
    const { productForGeneration } = await import("@/server/products/service.server");
    const product = await productForGeneration(workspaceId, input.controls.productId);
    if (!product) throw new HttpError(400, "That product is no longer in this workspace.");
    const photos = productPhotoControls({
      type: input.type,
      controls: input.controls,
      photoIds: product.kind === "product" ? product.photoAssetIds : [],
      revision,
      designEnabled: isPhotoDesignEnabled(workspaceId),
      heroEnabled: isProductHeroEnabled(workspaceId),
    });
    if (photos) {
      input.controls.referenceAssetIds = photos.referenceAssetIds;
      input.controls.referenceMode = photos.referenceMode;
      if (photos.referenceMode === "design") input.controls.photoFidelity = "exact";
      heroFromProduct = photos.referenceMode === "hero";
    }
  }
  // The brand's own Inspo photos, now and then, on a worker's picture post
  // or carousel that has no product and no photos of its own. Decided here,
  // before pricing, so the charge matches what runs.
  if (
    args.ownMediaSeed &&
    !revision &&
    !input.controls.productId &&
    !input.controls.referenceAssetIds?.length &&
    !input.controls.sourceVideoAssetIds?.length &&
    isPhotoDesignEnabled(workspaceId) &&
    (input.type === "image" ||
      input.type === "carousel" ||
      (input.type === "social" && input.controls.includeImage))
  ) {
    const { pickInspoMediaFor } = await import("@/server/inspo/media-pool.server");
    const pick = await pickInspoMediaFor(
      workspaceId,
      input.type,
      args.ownMediaSeed,
      input.intent?.brief ?? "",
    );
    if (pick) {
      input.controls.referenceAssetIds = pick.assetIds;
      // Site art (a mascot, an illustration) is drawn into the scene in the
      // brand's own world; own photos are placed exactly.
      input.controls.referenceMode = pick.mode ?? "design";
      if (input.controls.referenceMode === "design") input.controls.photoFidelity = "exact";
    }
  }
  // A person's brief that names their own Media ("use our launch event
  // photos", a folder or a label) is made with those photos, the way a named
  // product is picked by itself. Decided before pricing.
  if (
    !args.ownMediaSeed &&
    !revision &&
    !input.controls.productId &&
    !input.controls.referenceAssetIds?.length &&
    !input.controls.sourceVideoAssetIds?.length &&
    isPhotoDesignEnabled(workspaceId) &&
    (input.type === "image" ||
      input.type === "carousel" ||
      (input.type === "social" && input.controls.includeImage))
  ) {
    const brief = input.intent?.brief ?? "";
    const { briefAsksForOwnMedia } = await import("@/lib/inspo/media-library");
    if (briefAsksForOwnMedia(brief)) {
      const { namedInspoMediaFor } = await import("@/server/inspo/media-pool.server");
      const pick = await namedInspoMediaFor(workspaceId, input.type, brief);
      if (pick) {
        input.controls.referenceAssetIds = pick.assetIds;
        input.controls.referenceMode = pick.mode ?? "design";
        if (input.controls.referenceMode === "design") input.controls.photoFidelity = "exact";
      }
    }
  }
  // Site art chosen anywhere (a campaign's plan, a chat or assistant draft, a
  // person's pick) is drawn into the picture in the brand's world, never
  // pasted in like a photo.
  if (
    !revision &&
    !input.controls.productId &&
    input.controls.referenceMode === "design" &&
    input.controls.referenceAssetIds?.length
  ) {
    const { allSiteArt } = await import("@/server/inspo/media-pool.server");
    if (await allSiteArt(workspaceId, input.controls.referenceAssetIds)) {
      input.controls.referenceMode = "inspire";
      delete input.controls.photoFidelity;
    }
  }
  // A product hero is only ever made from the picked product's own photo
  // (ADR-0040): anything else asking for it designs around the photos.
  if (input.controls.referenceMode === "hero" && !heroFromProduct) {
    const own =
      input.controls.productId && isProductHeroEnabled(workspaceId)
        ? await import("@/server/products/service.server").then(({ productForGeneration }) =>
            productForGeneration(workspaceId, input.controls.productId!),
          )
        : null;
    const ids = input.controls.referenceAssetIds ?? [];
    if (!own || own.kind !== "product" || ids.length !== 1 || !own.photoAssetIds.includes(ids[0])) {
      input.controls.referenceMode = "design";
      input.controls.photoFidelity = "exact";
    }
  }
  // "Post as is" with words or design asked for, a picture edit or more
  // versions designs with the photo instead; decided here so the price
  // matches what runs. Designing can be switched off per workspace.
  const photoMode = resolvePhotoMode(input);
  if (photoMode === "design" && !isPhotoDesignEnabled(workspaceId)) {
    if (input.controls.referenceMode === "design")
      throw new HttpError(404, "Designing with your own photos isn't available here.");
  } else input.controls.referenceMode = photoMode;
  // The brand's own clips or photos as a video: can be switched off per workspace.
  const ownFootage =
    input.type === "video" &&
    (input.controls.videoMode === "brand" || input.controls.videoMode === "recap");
  if (ownFootage && !isClipEditEnabled(workspaceId))
    throw new HttpError(404, "Making videos from your own clips isn't available here.");
  if (ownFootage) {
    // Priced on what really runs: animated photos are five seconds each, and
    // there is no model quote for footage that is the brand's own. Animated
    // photos keep the video option picked for them (Economy and Standard are
    // short clips, in credits).
    const animated = input.controls.videoMode === "recap" && input.controls.recapMotion === "ai";
    input.controls.videoPreview = false;
    delete input.controls.videoQuote;
    if (!animated) delete input.controls.videoModelKey;
    if (animated)
      input.controls.durationSec =
        (input.controls.referenceAssetIds?.length ?? 0) * RECAP_AI_SECONDS;
  }
  // A motion graphic is drawn by code: no video model, no quote, one price.
  if (input.type === "video" && input.controls.videoMode === "motion") {
    input.controls.videoPreview = false;
    input.controls.videoKind = "motion-graphics";
    delete input.controls.videoQuote;
    delete input.controls.videoModelKey;
    input.controls.durationSec = Math.min(
      MOTION_MAX_SECONDS,
      Math.max(
        MOTION_MIN_SECONDS,
        Math.round(input.controls.durationSec ?? MOTION_DEFAULT_SECONDS),
      ),
    );
  }
  // A new AI video's kind, model and length in whole clips, decided before
  // pricing (src/lib/studio/video/settle.ts). A video with no model chosen is
  // made on Standard, never silently on Premium.
  if (!studioTextOnlyRevision(input))
    input.controls = settleVideoControls({
      type: input.type,
      controls: input.controls,
      brief: input.intent.brief,
      template: input.intent.template,
      source: {
        picture: Boolean(input.intent.sourceContentId),
        script: Boolean(input.intent.sourceScript),
        product: Boolean(input.controls.productId),
        service: await workspaceSellsService(client as never, workspaceId),
      },
    });
  // A person's new long or premium AI video is storyboarded first
  // (src/lib/studio/video/board.ts): the plan and a frame per scene for the
  // storyboard's small price, and the video only when they press Create (a
  // media-only revision of this job, which renders exactly its plan). A
  // worker keeps what its plan asked; an edit of a storyboard is not forced.
  if (
    args.autoProduct !== "any" &&
    !input.parentJobId &&
    !input.refine &&
    isVideoStoryboardEnabled(workspaceId) &&
    needsStoryboard(input)
  ) {
    input.controls.videoPreview = true;
    delete input.controls.videoQuote;
  }
  // Reject foreign/deleted references before reserving credits or starting work.
  if (!studioTextOnlyRevision(input)) {
    await resolveStudioReferences(
      client as SupabaseClient,
      workspaceId,
      input.controls.referenceAssetIds,
    );
    if (ownFootage && input.controls.videoMode === "brand")
      await resolveStudioClips(
        client as SupabaseClient,
        workspaceId,
        input.controls.sourceVideoAssetIds,
      );
  }
  const action: StudioCharge = studioChargeFor({
    type: input.type,
    includeImage: input.controls.includeImage,
    length: input.controls.length,
    regenerate: Boolean(input.regenerate || input.parentJobId),
    storyMode: input.controls.storyMode,
    videoPreview: input.controls.videoPreview,
    textOnly: studioTextOnlyRevision(input),
    referenceMode: input.controls.referenceMode,
    referenceAssetIds: input.controls.referenceAssetIds,
    photoFidelity: input.controls.photoFidelity,
    articleQuality: input.controls.articleQuality,
    variations: isVariationsRequest(input),
    seriesEdit: !!seriesEditSlot(input),
    videoMode: input.controls.videoMode,
    recapMotion: input.controls.recapMotion,
    videoModelKey: input.controls.videoModelKey,
    durationSec: input.controls.durationSec,
    videoResolution: input.controls.videoResolution,
  });
  const billingRoute =
    studioTextOnlyRevision(input) && ["video", "image", "social"].includes(input.type)
      ? "studio.captions"
      : input.type === "story" && input.controls.storyMode === "video"
        ? "video"
        : BILLING_ROUTE[input.type];
  const video = action === "studio_video";
  // An AI clip of 8 s or less on Economy or Standard: credits, not Video Credits.
  const clip = action === "studio_short_clip" ? shortClipPlan(input) : null;
  const recapClips = clip && input.controls.videoMode === "recap";
  const quoted = Boolean((video || (clip && !recapClips)) && input.controls.videoModelKey);
  // A whole video is one of the month's free videos (Draft, Standard) or
  // premium videos (Premium, Cinematic, Long) while one is left, then credits
  // (src/lib/billing/video-charge.ts).
  const wallets =
    video && quoted ? (await getEntitlements({ workspaceId, userId, role })).meters : null;
  let videoQuote = quoted
    ? quoteStudioVideo(input.controls, {
        videoBalance: wallets?.video?.available ?? 0,
        premiumBalance: wallets?.premium_video?.available ?? 0,
      })
    : null;
  // A person's Generate button carries the quote it showed, which must still
  // hold. A worker (Autopilot, Campaigns, MCP) shows no price and is charged
  // the server's quote.
  const shownQuote = input.controls.videoQuote;
  if (
    videoQuote &&
    shownQuote &&
    (shownQuote.hash !== videoQuote.hash || shownQuote.units !== videoQuote.units)
  )
    throw new HttpError(
      409,
      shownQuote.meter === "video" && videoQuote.meter === "credits"
        ? FREE_VIDEOS_USED
        : shownQuote.meter === "premium_video" && videoQuote.meter === "credits"
          ? PREMIUM_VIDEOS_USED
          : "Video settings or prices changed. Refresh the quote before generating.",
    );
  const keepQuote = (quote: NonNullable<typeof videoQuote>) => {
    input.controls.videoQuote = {
      hash: quote.hash,
      units: quote.units,
      meter: quote.meter,
      resolution: quote.resolution,
      aspectRatio: quote.aspectRatio,
    };
  };
  if (videoQuote) keepQuote(videoQuote);
  // Creation points are legacy (pricing v4, ADR-0050): only a window granted
  // before v4 still pays in points. Anything else pays in credits.
  const askedCreation = input.controls.paymentSource === "creation" && !video;
  const entitlements = askedCreation ? await getEntitlements({ workspaceId, userId, role }) : null;
  const useCreation = askedCreation && Boolean(entitlements?.creation?.active);
  if (askedCreation && !useCreation) input.controls.paymentSource = "credits";
  const points = useCreation ? creationPointsFor(input) : null;
  let captionEditId: string | null = null;
  let captionCostChargeId: string | null = null;
  if (useCreation && input.includedCaptionEdit) {
    if (
      entitlements?.enforcement === "on" &&
      Object.values(entitlements.meters).some((wallet) => wallet.debt > 0)
    )
      throw new HttpError(
        402,
        "Resolve the outstanding wallet balance before requesting another included edit.",
      );
    if (!isCaptionRevision(input))
      throw new HttpError(400, "Included edits cover captions, not new artwork or full rewrites.");
    await requireBillingFeature({ workspaceId, userId, role, feature: "studio", spending: true });
    if (entitlements?.enforcement === "on") {
      const claim = await reserveCaptionEdit({
        accountId: entitlements.accountId,
        workspaceId,
        userId,
        requestKey: input.idempotencyKey,
        parentJobId: input.parentJobId!,
      });
      captionEditId = claim?.id ?? null;
      captionCostChargeId = claim?.chargeId ?? null;
    }
    if (!captionEditId && entitlements?.enforcement === "on")
      throw new HttpError(
        409,
        "The included caption edits have been used. Refresh this creation to see the next edit's price.",
      );
  }
  let amount = captionEditId
    ? 0
    : (points ??
      (video
        ? (videoQuote?.units ?? studioVideoCredits(input.type, input.controls))
        : clip
          ? (videoQuote?.units ?? shortClipCreditsForRecap(input.controls, clip.clips))
          : studioCreditUnits(
              action as StudioCharge,
              input.controls,
              isVariationsRequest(input) ? variationCount(input.controls) : 1,
            )));
  const meter = useCreation
    ? ("creation" as const)
    : video
      ? (videoQuote?.meter ?? ("credits" as const))
      : ("credits" as const);
  const price: { meter: "credits" | "video" | "premium_video" | "creation"; amount: number } = {
    meter,
    amount,
  };
  const actionName = captionEditId
    ? "studio_caption_included"
    : useCreation
      ? `creation:${action}`
      : (action as string);

  const holdCharge = async () => {
    const begin = (keySuffix = "") =>
      beginDeferredMetered({
        workspaceId,
        userId,
        role,
        actionName,
        meter: price.meter,
        amount,
        feature:
          video || clip
            ? (videoQuote?.feature ??
              (clip ? videoFeatureFor(clip.ugcKey, clip.resolution) : "ugc"))
            : CREDIT_ACTIONS[action as CreditAction].feature,
        idempotencyKey: `${input.idempotencyKey}${keySuffix}`,
        route: billingRoute,
        expiresAt: new Date(
          Date.now() + (studioJobRenders(input) ? VIDEO_BILLING_HOLD_MS : 15 * 60_000),
        ).toISOString(),
      });
    try {
      return await begin();
    } catch (error) {
      // The last free or premium video went between the quote and the hold. A
      // person sees the credit price before paying; a worker is charged the
      // server's quote.
      if (
        !(error instanceof InsufficientBalanceError) ||
        (price.meter !== "video" && price.meter !== "premium_video") ||
        !videoQuote
      )
        throw error;
      if (shownQuote)
        throw new HttpError(409, price.meter === "video" ? FREE_VIDEOS_USED : PREMIUM_VIDEOS_USED);
      videoQuote = quoteStudioVideo(input.controls, { videoBalance: 0, premiumBalance: 0 });
      keepQuote(videoQuote);
      price.meter = videoQuote.meter;
      price.amount = amount = videoQuote.units;
      return begin(":credits");
    }
  };

  // All jobs have a durable billing link, including inline text work. This
  // makes cancellation, crash recovery and settlement use the same hold.
  {
    const charge = captionEditId
      ? {
          accountId: entitlements!.accountId,
          chargeId: captionCostChargeId,
          holdId: null,
          mode: "on" as const,
          shadowDecision: "included",
          release: () => settleCaptionEdit(captionEditId!, "released"),
        }
      : await holdCharge();
    let job: StudioJob;
    let createdHere = false;
    let billingLinked = false;
    try {
      job = await runWithScope(
        {
          billingAccountId: charge.accountId,
          billingChargeId: charge.chargeId ?? undefined,
          billingMeter: price.meter,
          workspaceId,
          userId,
        },
        () =>
          createStudioJob({
            client,
            workspaceId,
            userId,
            input,
            background: args.background,
            onFinished: async (done) => {
              // The request has answered by now; settle the hold here so the
              // charge never waits for someone to poll the job.
              if (createdHere && billingLinked) await settleStudioBilling(done);
            },
            onCreated: async (created) => {
              createdHere = true;
              if (captionEditId) await linkCaptionEdit(captionEditId, created.id);
              if (charge.mode !== "off")
                await saveStudioBillingLink({
                  job_id: created.id,
                  account_id: charge.accountId,
                  workspace_id: workspaceId,
                  hold_id: charge.holdId,
                  charge_id: charge.chargeId,
                  charge_key: `${userId}:${actionName}:${input.idempotencyKey}`,
                  action: actionName,
                  meter: price.meter,
                  amount,
                  route: billingRoute,
                  mode: charge.mode,
                  shadow_decision: charge.shadowDecision,
                  ...(captionEditId ? { caption_edit_id: captionEditId } : {}),
                });
              billingLinked = charge.mode !== "off";
            },
          }),
      );
    } catch (error) {
      await charge.release();
      throw error;
    }
    if (!createdHere || (charge.mode !== "off" && !billingLinked)) {
      // A replayed job belongs to the original reservation.
      await charge.release();
    } else if (charge.mode !== "off") {
      await settleStudioBilling(job);
      if (
        job.status === "succeeded" &&
        useCreation &&
        ["social", "image", "video", "ad"].includes(job.type)
      )
        job.captionEditsRemaining = await captionEditsRemaining(workspaceId, job.group_id);
    }
    return { job, balance: null, charge: price };
  }
}

/** Briefs that never feature a product unless a person picks one. */
const NEVER_PRODUCT: ReadonlySet<string> = new Set([
  "hiring",
  "greeting",
  "event",
  "milestone",
  "intro",
  "collab",
  "market-entry",
  "case-study",
]);

/** The catalogue product a new piece is about when none was chosen. Fails open. */
async function autoPickProduct(
  workspaceId: string,
  input: CreateJobInput,
  mode: "named" | "any",
): Promise<string | null> {
  try {
    const { featureCandidates, recentlyFeaturedProducts } =
      await import("@/server/products/service.server");
    const products = await featureCandidates(workspaceId);
    if (!products.length) return null;
    const rotate = mode === "any";
    // A post that is not about selling never gets a product attached by
    // itself (ADR-0051): a hiring post or a greeting stays what it is.
    const { deliverable } = readBrief(input.intent.brief);
    if (NEVER_PRODUCT.has(deliverable)) return null;
    if (rotate && NON_SELLING.has(deliverable)) return null;
    const pick = pickFeaturedProduct({
      text: [input.intent.brief, input.controls.campaign].filter(Boolean).join("\n"),
      goal: input.intent.goal,
      aim: input.intent.aim,
      products,
      recent: rotate ? await recentlyFeaturedProducts(workspaceId) : [],
      rotate,
    });
    return pick?.id ?? null;
  } catch (error) {
    console.warn("[studio] product pick skipped", error instanceof Error ? error.message : error);
    return null;
  }
}
