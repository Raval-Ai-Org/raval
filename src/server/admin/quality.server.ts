// Picture quality for the admin console (Round 10, Phase 0), from the
// quality ledger the Studio runner writes (studio_quality_events) plus the
// implicit signals read from existing rows. Free: no model call.
import "server-only";
import type { AdminQuality, AdminQualityGroup } from "@/lib/admin/types";
import { adminRpc } from "./db.server";

type Num = number | string | null;
type Row = Record<string, unknown>;

const n = (value: unknown) => Number(value ?? 0);
const nOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value));
const sOrNull = (value: unknown) => (typeof value === "string" ? value : null);

export async function getQuality(days: number): Promise<AdminQuality> {
  const raw = await adminRpc<{
    generated_at: string;
    since: string;
    totals: Record<string, Num>;
    first_takes: Record<string, Num> | null;
    groups: Row[];
    worst: Row[];
  }>("admin_quality", { p_days: days }, "Quality is unavailable.");
  const t = raw.totals ?? {};
  const f = raw.first_takes ?? {};
  return {
    generatedAt: raw.generated_at,
    since: raw.since,
    days,
    totals: {
      pieces: n(t.pieces),
      good: n(t.good),
      weak: n(t.weak),
      bad: n(t.bad),
      unreviewed: n(t.unreviewed),
      badRate: nOrNull(t.bad_rate),
      avgScore: nOrNull(t.avg_score),
      keptFirst: n(t.kept_first),
      quickRedo: n(t.quick_redo),
      less: n(t.less),
      love: n(t.love),
      posts: n(t.posts),
      accepted: n(t.accepted),
      sent: n(t.sent),
      taken: n(t.taken),
      deleted: n(t.deleted),
      avgJobMs: nOrNull(t.avg_job_ms),
      avgRenderMs: nOrNull(t.avg_render_ms),
    },
    firstTakes: {
      reviews: n(f.reviews),
      redos: n(f.redos),
      hardRedos: n(f.hard_redos),
      scoreRedos: n(f.score_redos),
      bestRedos: n(f.best_redos),
    },
    groups: (raw.groups ?? []).map((g) => ({
      dim: String(g.dim) as AdminQualityGroup["dim"],
      key: String(g.key ?? "unknown"),
      pieces: n(g.pieces),
      good: n(g.good),
      weak: n(g.weak),
      bad: n(g.bad),
      avgScore: nOrNull(g.avg_score),
      badRate: nOrNull(g.bad_rate),
    })),
    worst: (raw.worst ?? []).map((w) => ({
      jobId: String(w.job_id),
      workspaceId: String(w.workspace_id),
      workspaceName: sOrNull(w.workspace_name),
      title: sOrNull(w.title),
      studioType: String(w.studio_type),
      language: sOrNull(w.language),
      country: sOrNull(w.country),
      script: sOrNull(w.script),
      score: nOrNull(w.score),
      issues: Array.isArray(w.issues) ? w.issues.map(String) : [],
      hardDefect: Boolean(w.hard_defect),
      less: Boolean(w.less),
      quickRedo: Boolean(w.quick_redo),
      createdAt: String(w.created_at),
    })),
  };
}
