// context.server.ts — everything Studio knows about a workspace when it writes:
// brand, business, what was published recently (so it doesn't repeat itself),
// what's scheduled, market and competitor signals, and upcoming moments.
// Workspace data is cached briefly. Brand DNA is read from the database for the
// job's own workspace; a request-supplied copy is only used when none is stored.
import { radarFor } from "@/server/trends/radar.server";
import { CONTEXT_CAPS, capBlock } from "@/lib/studio/caps";
import "server-only";
import { readHeroLook } from "@/lib/studio/product-hero/variety";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serializeBrandContext, type BrandCtxDna } from "@/lib/ai/brand-context";
import { readBrandDna } from "@/server/workspaces/brand-dna.server";
import { getLatestMarketBrain } from "@/lib/market-brain-latest.server";
import { momentPlaybookLine, upcomingMoments } from "@/lib/studio/moments";
import { marketFromDna } from "./market.server";
import { creativeSkillsFor } from "@/lib/feature-flags";
import type { StudioContext } from "@/lib/studio/prompts";
import { recentPerformanceSignals } from "@/lib/studio/performance";
import { openingLine } from "@/lib/studio/memory";
import { audienceBlockFor } from "@/server/audience/context.server";
import { strategyBlockFor } from "@/server/strategy/context.server";
import { memoryBlockFor } from "@/server/memory/context.server";
import { goalBlockFor } from "@/server/goals/context.server";
import { catalogBlockFor } from "@/server/products/context.server";
import { tasteContextFor } from "@/server/taste/context.server";
import { campaignBlockText, runningCampaignsFor } from "@/server/campaigns/context.server";
import { getSocialTrends } from "./social-trends.server";

type WorkspaceSnapshot = Omit<StudioContext, "brandText" | "brandName" | "moments" | "today"> & {
  name: string;
  /** Tracked competitors' positioning, as a ready prompt block ("" when none). */
  rivals: string;
};

const TTL_MS = 60_000;
const cache = new Map<string, { at: number; value: WorkspaceSnapshot }>();

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function settle<T>(promise: PromiseLike<T>, fallback: T, label: string): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    console.warn(
      `[studio-context] ${label} unavailable`,
      error instanceof Error ? error.message : error,
    );
    return fallback;
  }
}

async function loadWorkspaceSnapshot(
  db: SupabaseClient,
  workspaceId: string,
): Promise<WorkspaceSnapshot> {
  const hit = cache.get(workspaceId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const now = new Date();
  const in14 = new Date(now.getTime() + 14 * 86_400_000).toISOString();

  const [workspace, recent, upcoming, alerts, insights, market, rivals, publications] =
    await Promise.all([
      settle(
        db
          .from("workspaces")
          .select("name, industry, audience, website_url")
          .eq("id", workspaceId)
          .maybeSingle(),
        { data: null, error: null } as never,
        "workspace",
      ),
      settle(
        db
          .from("content_items")
          .select("id, title, body, kind, channel, meta, created_at, status")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false })
          // Enough history that a joke or meme is never told twice (novelty.ts).
          .limit(60),
        { data: [], error: null } as never,
        "recent content",
      ),
      settle(
        db
          .from("content_items")
          .select("title, channel, scheduled_at")
          .eq("workspace_id", workspaceId)
          .eq("status", "scheduled")
          .gte("scheduled_at", now.toISOString())
          .lte("scheduled_at", in14)
          .order("scheduled_at", { ascending: true })
          .limit(15),
        { data: [], error: null } as never,
        "schedule",
      ),
      // competitor_updates is the researched feed (a launch, a price change, a
      // repositioning), already filtered for significance. The legacy
      // competitor_alerts table held raw page diffs, which made most of what
      // reached a prompt noise.
      settle(
        db
          .from("competitor_updates")
          .select("title, summary, significance, detected_at")
          .eq("workspace_id", workspaceId)
          .order("detected_at", { ascending: false })
          .limit(5),
        { data: [], error: null } as never,
        "competitor updates",
      ),
      settle(
        db
          .from("memory_insights")
          .select("body, kind")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false })
          .limit(8),
        { data: [], error: null } as never,
        "insights",
      ),
      settle(getLatestMarketBrain(workspaceId), null, "market brain"),
      // Who the brand is up against, as its own tracked list describes them.
      settle(
        db
          .from("workspace_competitors")
          .select("name, relationship, profile")
          .eq("workspace_id", workspaceId)
          .eq("status", "tracked")
          .order("confidence", { ascending: false })
          .limit(4),
        { data: [], error: null } as never,
        "competitors",
      ),
      settle(
        db
          .from("content_publications")
          .select("content_item_id, platform, status, metrics")
          .eq("workspace_id", workspaceId)
          .eq("status", "published")
          .gte("delivered_at", new Date(now.getTime() - 90 * 86_400_000).toISOString())
          .order("delivered_at", { ascending: false })
          .limit(100),
        { data: [], error: null } as never,
        "publication outcomes",
      ),
    ]);

  type Row = Record<string, unknown>;
  const ws = record((workspace as { data: unknown }).data);
  const recentRows = ((recent as { data: Row[] | null }).data ?? []) as Row[];
  const upcomingRows = ((upcoming as { data: Row[] | null }).data ?? []) as Row[];
  const alertRows = ((alerts as { data: Row[] | null }).data ?? []) as Row[];
  const insightRows = ((insights as { data: Row[] | null }).data ?? []) as Row[];
  const publicationRows = ((publications as { data: Row[] | null }).data ?? []) as Row[];
  const rivalLines = (((rivals as { data: Row[] | null }).data ?? []) as Row[])
    .map((r) => {
      const profile = record(r.profile);
      const angle = str(profile.positioning) ?? str(profile.summary);
      return str(r.name) && angle ? `- ${str(r.name)}: ${angle.slice(0, 200)}` : "";
    })
    .filter(Boolean);

  const intelligence = market?.intelligence ?? null;

  const value: WorkspaceSnapshot = {
    name: str(ws.name) ?? "the brand",
    industry: str(ws.industry),
    audience: str(ws.audience),
    website: str(ws.website_url),
    recent: recentRows.map((r) => {
      const meta = record(r.meta);
      const title =
        str(r.title) ??
        str(r.body)
          ?.split("\n")
          .find((line) => line.trim())
          ?.slice(0, 90) ??
        "Untitled";
      const story = record(meta.story);
      const storyFrames = Array.isArray(story.frames) ? story.frames.map(record) : [];
      const look = meta.carousel ? record(meta.carousel) : record(story.spec);
      return {
        title: title.replace(/^#+\s*/, "").slice(0, 120),
        type: str(meta.studio_type) ?? str(r.kind) ?? "post",
        channel: str(r.channel),
        angle: str(meta.angle),
        status: str(r.status),
        createdAt: String(r.created_at ?? ""),
        // What a reader saw first: a carousel's cover or a Story's first frame, else the first line.
        hook:
          (Array.isArray(meta.slides) ? str(record(meta.slides[0]).heading) : null) ??
          (storyFrames.length ? str(storyFrames[0].heading) : null) ??
          (openingLine(str(r.body)) || undefined),
        storyTheme: str(story.theme),
        onImageText: str(meta.on_image_text)?.slice(0, 160),
        technique: str(meta.technique),
        hookStyle: str(meta.hook_style),
        structure: str(record(meta.carousel).structure),
        adFormat: str(meta.ad_format),
        artDirection: str(meta.art_direction),
        pictureStyle: str(meta.picture_style),
        trendId: str(meta.trend_id),
        category: str(meta.category),
        memeLayout: str(meta.meme_layout),
        memeFormat: str(meta.meme_format),
        joke: str(meta.joke)?.slice(0, 200),
        videoKind: str(meta.video_kind),
        videoHook: str(meta.video_hook),
        heroLook: readHeroLook(meta.hero_look),
        design:
          meta.carousel || story.spec
            ? {
                colorway: str(record(look.design).colorway) ?? undefined,
                motif: str(record(look.design).motif) ?? undefined,
              }
            : null,
        sample: str(r.body)?.slice(0, 500),
        excerpt: (
          str(meta.concept) ??
          (Array.isArray(meta.slides)
            ? meta.slides
                .map((slide) => {
                  const item = record(slide);
                  return [str(item.heading), str(item.body)].filter(Boolean).join(" ");
                })
                .join(" ")
            : null) ??
          (storyFrames.length
            ? storyFrames
                .map((f) => [str(f.heading), str(f.body)].filter(Boolean).join(" "))
                .join(" ")
            : null) ??
          str(r.body)
        )
          ?.replace(/\s+/g, " ")
          .slice(0, 400),
      };
    }),
    upcoming: upcomingRows.map((r) => ({
      title: str(r.title) ?? "Scheduled post",
      channel: str(r.channel),
      scheduledAt: String(r.scheduled_at ?? ""),
    })),
    opportunities: [
      ...(intelligence?.opportunities ?? []).map((o) => `${o.title} — ${o.recommendedAction}`),
      ...(intelligence?.trendSignals ?? [])
        .filter((t) => t.direction === "rising")
        .map((t) => `Rising: ${t.title}`),
    ].slice(0, 6),
    risingQueries: [...new Set(intelligence?.relatedQueries ?? [])].slice(0, 8),
    competitorMoves: alertRows
      .map((a) => [str(a.title), str(a.summary)].filter(Boolean).join(": ").slice(0, 240))
      .filter(Boolean),
    insights: insightRows.map((i) => (str(i.body) ?? "").slice(0, 240)).filter(Boolean),
    competitorNames: (((rivals as { data: Row[] | null }).data ?? []) as Row[])
      .map((r) => str(r.name))
      .filter((name): name is string => !!name),
    rivals: rivalLines.length
      ? `## Who you are up against (never name them in a post unless asked)\n${rivalLines.join("\n")}`
      : "",
    performanceSignals: recentPerformanceSignals(
      recentRows.map((r) => ({
        id: str(r.id) ?? "",
        title: str(r.title) ?? "Untitled",
        status: str(r.status) ?? "",
      })),
      publicationRows.map((r) => ({
        content_item_id: str(r.content_item_id) ?? "",
        platform: str(r.platform) ?? "social",
        status: str(r.status) ?? "",
        metrics: r.metrics,
      })),
    ),
  };
  cache.set(workspaceId, { at: Date.now(), value });
  return value;
}

export function invalidateStudioContext(workspaceId: string) {
  cache.delete(workspaceId);
}

export async function loadStudioContext(
  db: SupabaseClient,
  workspaceId: string,
  brand: Record<string, unknown> | null | undefined,
): Promise<StudioContext & { brand: Record<string, unknown> | null }> {
  const [
    snapshot,
    stored,
    socialTrends,
    audience,
    strategy,
    memory,
    visualMemory,
    goal,
    catalog,
    taste,
    campaignsNow,
    customers,
  ] = await Promise.all([
    loadWorkspaceSnapshot(db, workspaceId),
    settle(readBrandDna(db, workspaceId), null, "brand dna"),
    // The stored snapshot only; a job never searches for trends itself.
    getSocialTrends(),
    // Who the piece is for (ADR-0031). Empty when Audience is off or not set up.
    audienceBlockFor(workspaceId),
    // The confirmed marketing strategy (ADR-0032). Empty until a person confirms one.
    strategyBlockFor(workspaceId),
    // What the team told Mellox to remember (ADR-0033). Empty when off or unset.
    memoryBlockFor(workspaceId, "text"),
    memoryBlockFor(workspaceId, "image"),
    // What the brand wants and what it sells (ADR-0035). Empty until set.
    goalBlockFor(workspaceId),
    catalogBlockFor(workspaceId),
    // What the team loved in the Library (ADR-0038). Empty until something is learned.
    tasteContextFor(workspaceId),
    // The campaigns that are on (ADR-0039), so new pieces support them.
    settle(runningCampaignsFor(workspaceId), [], "campaigns"),
    // What the brand's own customers ask in comments and DMs (the Inbox).
    settle(
      import("@/server/engage/context.server").then((m) => m.customerVoiceBlockFor(workspaceId)),
      "",
      "customer voice",
    ),
  ]);
  const campaigns = campaignBlockText(campaignsNow);
  const storedDna = stored && Object.keys(stored.dna).length ? stored.dna : null;
  const dna = (storedDna ?? brand ?? null) as BrandCtxDna | null;
  // Trend Radar (ADR-0052): what Mellox staff flagged as trending now and
  // that reaches this brand. One small read, cached a minute; never throws.
  const radar = await radarFor(db, workspaceId, {
    industry: snapshot.industry,
    brandText: str((dna as Record<string, unknown> | null)?.industry) ?? null,
    language: str(
      ((dna as { look?: { writing?: { language?: unknown } } } | null)?.look?.writing?.language as
        string | undefined) ?? null,
    ),
  });
  const brandText = serializeBrandContext(dna, {
    siteUrl: snapshot.website,
    maxCharsPerField: 320,
  }).slice(0, 5000);
  const insightsBlock = snapshot.insights.length
    ? `\n\n## Workspace notes\n${snapshot.insights
        .slice(0, 5)
        .map((i) => `- ${i}`)
        .join("\n")}`
    : "";
  const { name, rivals: _rivals, ...rest } = snapshot;
  // Each brain block is capped (caps.ts) so a large catalogue or strategy
  // never crowds out the brief or multiplies every prompt's cost.
  const brandBlocks = [
    brandText + insightsBlock,
    capBlock(catalog, CONTEXT_CAPS.catalog),
    capBlock(audience, CONTEXT_CAPS.audience),
    capBlock(customers, CONTEXT_CAPS.customers),
    capBlock(snapshot.rivals, CONTEXT_CAPS.rivals),
    capBlock(strategy, CONTEXT_CAPS.strategy),
    capBlock(goal, CONTEXT_CAPS.goal),
    capBlock(campaigns, CONTEXT_CAPS.campaigns),
  ];
  // Round 10 (`culture` pack): the brand's own market and sector moments.
  // Off: the original global list, exactly as before.
  const culture = !!creativeSkillsFor(workspaceId).culture;
  const market = culture
    ? marketFromDna({
        dna: dna as Record<string, unknown> | null,
        website: snapshot.website,
        industry: snapshot.industry,
      })
    : null;
  const moments = upcomingMoments(new Date(), {
    limit: 4,
    ...(market ? { country: market.country, prefer: market.prefer } : {}),
  });
  // Memory goes first: several generators only read the start of this text.
  const join = (blocks: string[]) => blocks.filter(Boolean).join("\n\n").trim();
  return {
    ...rest,
    brand: dna as Record<string, unknown> | null,
    brandName: str(dna?.brandName) ?? name,
    brandText: join([memory, taste.text, ...brandBlocks]),
    visualBrandText: join([visualMemory, taste.text, brandText]),
    taste: taste.taste,
    lovedSamples: taste.lovedSamples,
    today: new Date().toISOString().slice(0, 10),
    socialTrends,
    radar,
    moments,
    chosenCountry: str(
      (dna as { look?: { market?: { country?: string } } } | null)?.look?.market?.country ?? null,
    ),
    ...(culture ? { momentNotes: moments.slice(0, 3).map(momentPlaybookLine) } : {}),
    campaignsNow: campaignsNow.map((c) => ({ name: c.name, phase: c.phase, purpose: c.purpose })),
  };
}
