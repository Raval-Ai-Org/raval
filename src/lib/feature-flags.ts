// feature-flags.ts — server-side feature flags. Read in server modules only
// (never NEXT_PUBLIC_*). Distribution is refused honestly when no provider is
// configured (DISTRIBUTION_DISABLED) — nothing is ever marked sent.
import type { DistributionProvider } from "@/lib/distribution-platforms";

const ENV_FEATURE_SDR = "FEATURE_FLAG_SDR_ENABLED";

const isTruthy = (v: string) => v === "true" || v === "1" || v === "yes";
const isFalsy = (v: string) => v === "false" || v === "0" || v === "no";

/** Slack rolls out by explicit opt-in, globally or for a single workspace. */
export function isSlackEnabled(workspaceId: string): boolean {
  const local = process.env[`FEATURE_FLAG_SLACK_ENABLED_WS_${workspaceId}`];
  return isTruthy((local ?? process.env.FEATURE_FLAG_SLACK_ENABLED ?? "").trim().toLowerCase());
}

/** Legacy configuration reader; SocialAPI is retired as a distribution provider. */
export function isSocialApiConfigured(): boolean {
  if (!process.env.SOCIALAPI_API_KEY) return false;
  return !isFalsy((process.env.FEATURE_FLAG_SOCIALAPI_ENABLED ?? "").trim().toLowerCase());
}

export function isPostForMeConfigured(): boolean {
  return Boolean(process.env.POST_FOR_ME_API_KEY?.trim());
}

/**
 * The deployment's distribution provider. An explicit DISTRIBUTION_PROVIDER
 * wins (and must be configured to count); otherwise Post for Me when its key
 * is present, else the self-hosted SDR when its flag is on. `null` = off.
 */
export function getDistributionProvider(): DistributionProvider | null {
  const explicit = (process.env.DISTRIBUTION_PROVIDER ?? "").trim().toLowerCase();
  if (explicit === "postforme") return isPostForMeConfigured() ? "postforme" : null;
  if (explicit === "socialapi") return null;
  if (explicit === "sdr") return isSdrEnabled() ? "sdr" : null;
  if (explicit === "none" || explicit === "off") return null;
  if (isPostForMeConfigured()) return "postforme";
  return isSdrEnabled() ? "sdr" : null;
}

/**
 * The provider for one workspace. The SDR keeps its existing per-workspace
 * opt-in (FEATURE_FLAG_SDR_ENABLED_WS_<id>).
 */
export function getDistributionProviderForWorkspace(
  workspaceId: string,
): DistributionProvider | null {
  const provider = getDistributionProvider();
  if (provider === "postforme") return "postforme";
  const explicit = (process.env.DISTRIBUTION_PROVIDER ?? "").trim().toLowerCase();
  if (explicit === "socialapi" || explicit === "none" || explicit === "off") return null;
  return isSdrEnabledForWorkspace(workspaceId) ? "sdr" : null;
}

/**
 * UGC Video Ads (Kie.ai video renders). On whenever KIE_API_KEY is set, unless
 * FEATURE_FLAG_UGC_VIDEO_ENABLED=false; FEATURE_FLAG_UGC_VIDEO_ENABLED_WS_<id>
 * overrides per workspace.
 */
export function isUgcVideoEnabled(workspaceId?: string): boolean {
  if (!process.env.KIE_API_KEY?.trim()) return false;
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_UGC_VIDEO_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_UGC_VIDEO_ENABLED ?? "").trim().toLowerCase());
}

/**
 * AI answer-engine probes for AI Visibility scans: each full scan asks a few
 * questions of the models in GEO_PROBE_MODELS through OpenRouter (metered and
 * budget-checked). Paid per scan, so OFF unless FEATURE_FLAG_GEO_AI_PROBES_ENABLED
 * is set; FEATURE_FLAG_GEO_AI_PROBES_ENABLED_WS_<id> overrides per workspace.
 */
export function isGeoProbesEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_GEO_AI_PROBES_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return isTruthy(perWs);
  }
  if (!process.env.OPENROUTER_API_KEY && !process.env.KIE_API_KEY) return false;
  return isTruthy((process.env.FEATURE_FLAG_GEO_AI_PROBES_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Speed measurement in AI Visibility scans: Lighthouse lab runs through Google's
 * PageSpeed Insights API on a few route-sampled pages, plus Chrome UX Report
 * real-user data. Free Google APIs under Mellox's own key
 * (GOOGLE_PAGESPEED_API_KEY, falling back to GOOGLE_API_KEY); real-user data
 * needs the key, lab runs work without one at a low quota. On unless
 * FEATURE_FLAG_GEO_PERFORMANCE_ENABLED=false; _WS_<id> overrides per workspace.
 */
export function isGeoPerformanceEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_GEO_PERFORMANCE_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_GEO_PERFORMANCE_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Google Analytics 4 + Search Console connector. On whenever the OAuth client
 * id is set, unless FEATURE_FLAG_GOOGLE_ANALYTICS_ENABLED=false;
 * FEATURE_FLAG_GOOGLE_ANALYTICS_ENABLED_WS_<id> overrides per workspace.
 */
export function isGoogleAnalyticsEnabled(workspaceId?: string): boolean {
  if (!process.env.GOOGLE_ANALYTICS_CLIENT_ID?.trim()) return false;
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_GOOGLE_ANALYTICS_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return isTruthy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_GOOGLE_ANALYTICS_ENABLED ?? "").trim().toLowerCase());
}

/**
 * EXIF/XMP privacy cleanup + attribution for generated images
 * (src/server/assets/image-metadata.server.ts). Local processing, no paid
 * call, so on by default; the wrapper itself fails open to the original
 * bytes whenever Python/ExifTool aren't on PATH, so this flag exists purely
 * as an operational kill-switch, not a cost gate.
 * FEATURE_FLAG_ASSET_METADATA_ENABLED_WS_<id> overrides per workspace.
 */
/**
 * Social trends: a shared snapshot of what is working on each platform,
 * collected every few days (src/server/studio/social-trends.server.ts). On by
 * default; it only runs where a web research provider is configured.
 */
export function isSocialTrendsEnabled(): boolean {
  return !isFalsy((process.env.FEATURE_FLAG_SOCIAL_TRENDS_ENABLED ?? "").trim().toLowerCase());
}

export function isAssetMetadataFinalizeEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_ASSET_METADATA_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_ASSET_METADATA_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Proof Engine — controlled website experiments (ADR-0024). OFF unless
 * FEATURE_FLAG_PROOF_ENGINE_ENABLED is set; FEATURE_FLAG_PROOF_ENGINE_ENABLED_WS_<id>
 * overrides per workspace (either way). When off, the surface is hidden, its
 * routes and RPCs answer 404 and the worker skips the workspace.
 */
/**
 * Autopilot (ADR-0028). On unless set to "false"; `FEATURE_FLAG_AUTOPILOT_ENABLED_WS_<id>`
 * overrides the global flag for one workspace in either direction. Off means
 * the sidebar entry is hidden, RPCs answer 404 and the worker skips the workspace.
 */
export function isAutopilotEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_AUTOPILOT_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_AUTOPILOT_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Fully automatic mode: simple posts that pass every check are approved
 * without a person. Separate from the flag above; on unless set to "false",
 * and it needs Autopilot on. The checks themselves cannot be switched off.
 */
export function isFullAutopilotEnabled(workspaceId?: string): boolean {
  if (!isAutopilotEnabled(workspaceId)) return false;
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_AUTOPILOT_FULL_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_AUTOPILOT_FULL_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Stories (ADR-0030): Instagram and Facebook Stories in Studio, publishing,
 * the calendar, analytics and Story Autopilot. On unless set to "false";
 * `FEATURE_FLAG_STORIES_ENABLED_WS_<id>` overrides it for one workspace. Off
 * means Studio hides the format, new Story jobs answer 404, Story Autopilot
 * plans no Stories and Story items are not sent. Existing rows stay readable.
 */
export function isStoriesEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_STORIES_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_STORIES_ENABLED ?? "").trim().toLowerCase());
}

/**
 * MCP server (ADR-0029): AI assistants operating Mellox. On unless set to
 * "false"; `FEATURE_FLAG_MCP_ENABLED_WS_<id>` overrides it for one workspace.
 * This is only the kill switch: a workspace is still off until an admin turns
 * it on in Settings.
 */
export function isMcpEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_MCP_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_MCP_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Connected apps through Composio (ADR-0042). On unless set to "false";
 * `FEATURE_FLAG_INTEGRATIONS_ENABLED_WS_<id>` overrides it for one workspace.
 * Off means the Apps section is hidden, RPCs answer 404 and no app tool runs.
 */
export function isIntegrationsEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_INTEGRATIONS_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_INTEGRATIONS_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Apps still in their capability check (`availability: "testing"` in
 * src/lib/integrations/catalog.ts). Off unless set to "true", globally or with
 * `FEATURE_FLAG_INTEGRATIONS_TESTING_WS_<id>` for one workspace.
 */
export function isIntegrationsTesting(workspaceId: string): boolean {
  const local = process.env[`FEATURE_FLAG_INTEGRATIONS_TESTING_WS_${workspaceId}`];
  return isTruthy(
    (local ?? process.env.FEATURE_FLAG_INTEGRATIONS_TESTING ?? "").trim().toLowerCase(),
  );
}

/**
 * Canva signs in through Composio's app. This sends a workspace to Mellox's own
 * Canva app instead (needs `CANVA_CLIENT_ID`), which is what Canva's reviewers
 * must test. Off unless set to "true", globally once Canva approves the app, or
 * with `FEATURE_FLAG_CANVA_OWN_APP_ENABLED_WS_<id>` for one workspace.
 */
export function isCanvaOwnApp(workspaceId: string): boolean {
  const local = process.env[`FEATURE_FLAG_CANVA_OWN_APP_ENABLED_WS_${workspaceId}`];
  return isTruthy(
    (local ?? process.env.FEATURE_FLAG_CANVA_OWN_APP_ENABLED ?? "").trim().toLowerCase(),
  );
}

/**
 * Audience (ADR-0031): audience groups, the Mellox Score, deeper checks and
 * version comparisons. On unless set to "false"; `FEATURE_FLAG_AUDIENCE_ENABLED_WS_<id>`
 * overrides it for one workspace. Off means the sidebar entry is hidden, RPCs
 * answer 404, the worker skips the workspace and generators get no audience block.
 */
export function isAudienceEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_AUDIENCE_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_AUDIENCE_ENABLED ?? "").trim().toLowerCase());
}

/**
 * The quick score that follows a generation by itself. Off unless set to
 * "true" (Mellox Lean): it was one unrequested model call per generation.
 * The score is still one click away (`predictContent`).
 */
export function isAudienceAutoScoreEnabled(workspaceId?: string): boolean {
  if (!isAudienceEnabled(workspaceId)) return false;
  return (
    (process.env.FEATURE_FLAG_AUDIENCE_AUTO_SCORE_ENABLED ?? "").trim().toLowerCase() === "true"
  );
}

/**
 * Memory (ADR-0033): what a brand's team told Mellox to remember. On unless
 * set to "false"; `FEATURE_FLAG_MEMORY_ENABLED_WS_<id>` overrides it for one
 * workspace. Off means the Settings section and account-menu entry are hidden,
 * RPCs answer 404, chat saves nothing and generators get no memory block.
 */
export function isMemoryEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_MEMORY_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_MEMORY_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Library hearts (ADR-0038): what a brand's team loved, so the next posts lean
 * toward it. On unless set to "false"; `FEATURE_FLAG_TASTE_ENABLED_WS_<id>`
 * overrides it for one workspace. Off means no hearts in the Library, RPCs
 * answer 404 and generators get no taste block or lean.
 */
export function isTasteEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_TASTE_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_TASTE_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Campaigns (ADR-0039): planned runs of posts and Stories. On unless set to
 * "false"; `FEATURE_FLAG_CAMPAIGNS_ENABLED_WS_<id>` overrides it for one
 * workspace. Off hides the sidebar entry, RPCs answer 404 and the worker
 * leaves campaign pieces alone.
 */
export function isCampaignsEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_CAMPAIGNS_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_CAMPAIGNS_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Chat tools (ADR-0033): chat reads the workspace's own data to answer and
 * offers changes as buttons. On unless set to "false"; off falls back to a
 * plain reply with no tools.
 */
export function isChatToolsEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_CHAT_TOOLS_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_CHAT_TOOLS_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Designing with a brand's own photos (src/lib/studio/photo-design/). On
 * unless set to "false"; `FEATURE_FLAG_PHOTO_DESIGN_ENABLED_WS_<id>` overrides
 * it for one workspace. Off means a design request answers 404; "post as is"
 * still works.
 */
export function isPhotoDesignEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_PHOTO_DESIGN_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_PHOTO_DESIGN_ENABLED ?? "").trim().toLowerCase());
}

/**
 * A catalogue product's single picture as a product hero poster: the product
 * cut out of its photo and staged (ADR-0040). On unless set to "false";
 * `FEATURE_FLAG_PRODUCT_HERO_ENABLED_WS_<id>` overrides it for one workspace.
 * Off, a product picture is designed around its photo as before.
 */
export function isProductHeroEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_PRODUCT_HERO_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_PRODUCT_HERO_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Branding a brand's own video clips and turning its photos into a recap
 * video (src/lib/studio/clip-edit.ts). On unless set to "false";
 * `FEATURE_FLAG_CLIP_EDIT_ENABLED_WS_<id>` overrides it for one workspace.
 */
export function isClipEditEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_CLIP_EDIT_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_CLIP_EDIT_ENABLED ?? "").trim().toLowerCase());
}

/**
 * MotionMox (Mellox's fork of Remotion, vendor/motionmox) draws "Brand my
 * clips" and photo recaps, with the elements a person asks for animated in.
 * On unless set to "false"; `FEATURE_FLAG_MOTIONMOX_ENABLED_WS_<id>`
 * overrides it for one workspace. Off: the FFmpeg path, as before.
 */
export function isMotionMoxEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_MOTIONMOX_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_MOTIONMOX_ENABLED ?? "").trim().toLowerCase());
}

/**
 * New AI videos planned as a storyboard of whole clips, chained, and checked
 * before anyone sees them (src/lib/studio/video/). On unless set to "false";
 * `FEATURE_FLAG_VIDEO_STORYBOARD_ENABLED_WS_<id>` overrides it for one
 * workspace. Off: one shot plan and one render prompt, as before.
 */
export function isVideoStoryboardEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_VIDEO_STORYBOARD_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_VIDEO_STORYBOARD_ENABLED ?? "").trim().toLowerCase());
}

export function isProofEngineEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_PROOF_ENGINE_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return isTruthy(perWs);
  }
  return isTruthy((process.env.FEATURE_FLAG_PROOF_ENGINE_ENABLED ?? "").trim().toLowerCase());
}

/** Is the real SDR distribution path enabled? Off by default. */
export function isSdrEnabled(): boolean {
  const v = process.env[ENV_FEATURE_SDR];
  if (v === undefined || v === "") return false;
  return isTruthy(v);
}

/**
 * Per-workspace override (future-proofing). Defaults to the global flag.
 * A workspace-level kill-switch lets us disable a single tenant without a deploy.
 */
export function isSdrEnabledForWorkspace(workspaceId: string): boolean {
  const perWs = process.env[`FEATURE_FLAG_SDR_ENABLED_WS_${workspaceId}`];
  if (perWs !== undefined && perWs !== "") {
    return perWs === "true" || perWs === "1" || perWs === "yes";
  }
  return isSdrEnabled();
}

/**
 * Entitlement overrides (admin console, phase 2): exceptions that Mellox staff
 * set to what a plan allows. On unless set to "false"; off means every
 * entitlement is exactly what the plan says, whatever rows exist.
 */
export function isEntitlementOverridesEnabled(): boolean {
  return !isFalsy(
    (process.env.FEATURE_FLAG_ENTITLEMENT_OVERRIDES_ENABLED ?? "").trim().toLowerCase(),
  );
}

/**
 * Inspo reel links: a public Instagram, TikTok or YouTube link is read with
 * yt-dlp and downloaded through safeFetch (src/server/brand-visuals/link-media.server.ts).
 * OFF unless set, because these platforms' terms may not allow it;
 * `FEATURE_FLAG_INSPO_LINKS_ENABLED_WS_<id>` overrides it for one workspace.
 * Off, such a link answers with the plain "upload it instead" message.
 */
export function isInspoLinksEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_INSPO_LINKS_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return isTruthy(perWs);
  }
  return isTruthy((process.env.FEATURE_FLAG_INSPO_LINKS_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Community Intelligence (Brain → Market → Communities): threads on Reddit,
 * Quora, Hacker News and Stack Exchange, and reply drafts a person posts
 * themselves. On unless set to "false"; `FEATURE_FLAG_COMMUNITY_ENABLED_WS_<id>`
 * overrides it for one workspace. Off: the view is hidden, RPCs answer 404,
 * the worker skips the workspace and chat/MCP tools answer nothing.
 */
/**
 * Engage (Instagram and Facebook comment replies, a person sends each one).
 * On unless `false`; per workspace `FEATURE_FLAG_ENGAGE_ENABLED_WS_<id>`.
 */
export function isEngageEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_ENGAGE_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_ENGAGE_ENABLED ?? "").trim().toLowerCase());
}

export function isCommunityEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_COMMUNITY_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_COMMUNITY_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Reddit's own API. OFF, and a placeholder only: Reddit requires written
 * approval for commercial use, which Mellox does not have yet. Until then
 * Reddit threads are found through web search and replies are posted by the
 * person. Nothing reads this flag to call Reddit; it only changes the note.
 */
export function isRedditApiEnabled(): boolean {
  return isTruthy((process.env.FEATURE_FLAG_REDDIT_API_ENABLED ?? "").trim().toLowerCase());
}

/**
 * The local open-source AI sidecar (services/local-ai, docs/local-ai.md):
 * product cut-outs, OCR, image safety, aesthetic score and voiceover on the
 * same machine at $0. Used only when LOCAL_AI_URL is set; every call fails
 * open to the paid path. On unless FEATURE_FLAG_LOCAL_AI_ENABLED=false;
 * _WS_<id> overrides per workspace.
 */
export function isLocalAiEnabled(workspaceId?: string): boolean {
  if (!(process.env.LOCAL_AI_URL ?? "").trim()) return false;
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_LOCAL_AI_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_LOCAL_AI_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Meme templates (ADR-0047): a meme may be made on a real template picture
 * (classic, words drawn by code) or a brand-themed remix of one. On unless set
 * to "false"; `FEATURE_FLAG_MEME_TEMPLATES_ENABLED_WS_<id>` overrides it for one
 * workspace. Off means every meme is an original scene, as before.
 */
/** Round 9 creative skill packs (ADR-0053). Each is OFF unless set to true. */
export const CREATIVE_SKILL_PACKS = [
  "relevance",
  "type",
  "sectors",
  "video",
  "campaign_platform",
  // The brand's own colours, type, product, caption and campaign phase reach
  // the picture director whole instead of being cut off (resource audit).
  "context",
  // Arabic and Urdu words drawn by code, right to left (render-tested).
  "scripts",
  // A plain picture post's headline set by code on a word-free picture, so
  // "Edit text" fixes a word with no new render.
  "headline",
  // "Job done": two of the person's own photos, before and after, set by code.
  "jobdone",
  // A new brand's first three picture posts: two takes, the better one kept (Mellox's cost).
  "besttwo",
  // The brand's own country's dates (national days, local shopping days) in
  // the moments calendar; the country is the person's Main market, else read
  // from the site's domain, a phone, an address or the content language.
  // Round 10: also each moment's playbook line, the market norms in
  // lookTextFor, Autopilot's moment weeks and Surprise me's moment offer.
  // Off: the calendar stays the global list and prompts are unchanged.
  "culture",
  // Round 11: the writers get native copy habits for the brand's content
  // language, and the free copy check reads that language too.
  "language",
  // Round 11: carousel story arcs and Story sequence recipes by goal.
  "stories",
  // Round 11: one or two honest persuasion levers per ad objective.
  "ads",
  // Round 11: the design habits of the brand's market, as short guidance.
  "schools",
] as const;
export type CreativeSkillPack = (typeof CREATIVE_SKILL_PACKS)[number];
export type CreativeSkills = Partial<Record<CreativeSkillPack, boolean>>;

/**
 * Which creative skill packs are on for a workspace. Off by default:
 * `FEATURE_FLAG_SKILLS_<PACK>_ENABLED=true` turns one on everywhere and
 * `FEATURE_FLAG_SKILLS_<PACK>_ENABLED_WS_<id>` overrides it for one workspace.
 * Read once on the server and passed to prompt builders as an argument.
 */
export function creativeSkillsFor(workspaceId?: string): CreativeSkills {
  const out: CreativeSkills = {};
  for (const pack of CREATIVE_SKILL_PACKS) {
    const key = `FEATURE_FLAG_SKILLS_${pack.toUpperCase()}_ENABLED`;
    const perWs = workspaceId
      ? (process.env[`${key}_WS_${workspaceId}`] ?? "").trim().toLowerCase()
      : "";
    const value = perWs || (process.env[key] ?? "").trim().toLowerCase();
    if (isTruthy(value)) out[pack] = true;
  }
  return out;
}

export function isMemeTemplatesEnabled(workspaceId?: string): boolean {
  if (workspaceId) {
    const perWs = (process.env[`FEATURE_FLAG_MEME_TEMPLATES_ENABLED_WS_${workspaceId}`] ?? "")
      .trim()
      .toLowerCase();
    if (perWs) return !isFalsy(perWs);
  }
  return !isFalsy((process.env.FEATURE_FLAG_MEME_TEMPLATES_ENABLED ?? "").trim().toLowerCase());
}

/**
 * Tracked links (Round 9): own-site links in captions on clickable networks
 * become short Mellox links whose clicks are counted. OFF unless
 * `FEATURE_FLAG_TRACKED_LINKS_ENABLED=true` (with `_WS_<id>` per workspace).
 */
export function isTrackedLinksEnabled(workspaceId: string): boolean {
  const local = process.env[`FEATURE_FLAG_TRACKED_LINKS_ENABLED_WS_${workspaceId}`];
  return isTruthy(
    (local ?? process.env.FEATURE_FLAG_TRACKED_LINKS_ENABLED ?? "").trim().toLowerCase(),
  );
}
