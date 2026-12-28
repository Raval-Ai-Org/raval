// Round 10, Phase 0: the quality ledger's write side. Every picture review
// the Studio runner makes is kept as one row (studio_quality_events), so the
// bad rate per format, language, script and market can be read
// (admin_quality) and no creative change ships blind again.
//
// Fails open: a ledger write never delays, fails or changes a piece.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { scriptOf } from "@/lib/studio/quality-ledger";

export type QualityEvent = {
  workspaceId: string;
  jobId: string;
  slot: string;
  /** 0 = the first take; 1 = the take after the one redo. */
  attempt: number;
  /** The take that was kept and delivered. */
  final: boolean;
  studioType: string;
  reviewKind?: string | null;
  review: {
    status: "pass" | "warn";
    issues: readonly string[];
    scores?: Record<string, number | undefined>;
  } | null;
  score: number | null;
  hard: boolean;
  redoReason?: "hard" | "score" | "best" | null;
  keptFirst?: boolean;
  /** What the redo itself scored, when the first take was kept over it. */
  redoScore?: number | null;
  /** The words drawn on the picture (headline and lines), for the script. */
  words?: readonly string[] | null;
  /** The caption, used for the script only when no words are drawn. */
  caption?: string | null;
  language?: string | null;
  country?: string | null;
  sector?: string | null;
  model?: string | null;
  renderMs?: number | null;
  jobMs?: number | null;
};

const clampMs = (ms: number | null | undefined) =>
  typeof ms === "number" && Number.isFinite(ms) && ms >= 0
    ? Math.min(Math.round(ms), 2_000_000_000)
    : null;

/** The row as stored: bounded, cleaned, never more than the columns allow. */
export function qualityRow(event: QualityEvent) {
  const scores = Object.fromEntries(
    Object.entries(event.review?.scores ?? {}).filter(
      ([, v]) => typeof v === "number" && Number.isFinite(v),
    ),
  );
  if (event.keptFirst && typeof event.redoScore === "number" && Number.isFinite(event.redoScore))
    scores.redo = event.redoScore;
  const drawn = (event.words ?? []).join(" ").trim();
  return {
    workspace_id: event.workspaceId,
    job_id: event.jobId,
    slot: event.slot.slice(0, 60),
    attempt: Math.max(0, Math.min(5, Math.trunc(event.attempt))),
    final: event.final,
    studio_type: event.studioType.slice(0, 40),
    review_kind: event.reviewKind?.slice(0, 40) ?? null,
    review_status: event.review?.status ?? "none",
    score:
      event.score === null || !Number.isFinite(event.score)
        ? null
        : Math.max(0, Math.min(10, Math.round(event.score * 10) / 10)),
    scores,
    issues: (event.review?.issues ?? []).slice(0, 5).map((s) => s.slice(0, 200)),
    hard_defect: event.hard,
    redo_reason: event.redoReason ?? null,
    kept_first: Boolean(event.keptFirst),
    script: scriptOf(drawn || event.caption || null),
    language: event.language?.slice(0, 60) ?? null,
    country:
      event.country && /^[A-Za-z]{2}$/.test(event.country) ? event.country.toUpperCase() : null,
    sector: event.sector?.slice(0, 80) ?? null,
    model: event.model?.slice(0, 120) ?? null,
    render_ms: clampMs(event.renderMs),
    job_ms: clampMs(event.jobMs),
  };
}

/**
 * What the brand is (its trade and content language), read from Brand DNA so the
 * report can say which kinds of business get weak pictures. A failed read
 * leaves them empty.
 */
async function brandFacts(
  db: SupabaseClient,
  workspaceId: string,
): Promise<{ sector: string | null; language: string | null; country: string | null }> {
  const { data } = await db
    .from("workspace_brand_dna")
    .select("dna")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const dna = (data?.dna ?? {}) as {
    industry?: unknown;
    look?: { writing?: { language?: unknown }; market?: { country?: unknown } };
  };
  const said = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;
  return {
    sector: said(dna.industry),
    language: said(dna.look?.writing?.language),
    country: said(dna.look?.market?.country),
  };
}

/** Keep one review. Idempotent on (job, slot, attempt); never throws. */
export async function recordQualityEvent(event: QualityEvent): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as unknown as SupabaseClient;
    const brand = await brandFacts(db, event.workspaceId).catch(() => null);
    const { error } = await db
      .from("studio_quality_events")
      .upsert(qualityRow({ ...brand, ...event }), {
        onConflict: "job_id,slot,attempt",
        ignoreDuplicates: false,
      });
    if (error) console.warn("[studio] quality ledger not written", error.message);
  } catch (error) {
    console.warn("[studio] quality ledger not written", error);
  }
}
