import "server-only";
import { createServerFn, type ServerFnContext } from "@/server/server-fn";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rateLimitFor } from "@/server/rate-limit";
import { HttpError } from "@/server/http-error";
import { requireWorkspaceRole } from "@/server/workspace-access.server";

const uuid = z.string().uuid();

export type CompetitorWatch = {
  id: string;
  workspace_id: string;
  url: string;
  name: string | null;
  enabled: boolean;
  last_checked_at: string | null;
  last_error: string | null;
  created_at: string;
};

export type CompetitorAlert = {
  id: string;
  workspace_id: string;
  watch_id: string;
  kind: "new_page" | "promotion" | "positioning" | "title" | "cta";
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string | null;
  before_value: string | null;
  after_value: string | null;
  source_url: string | null;
  read_at: string | null;
  detected_at: string;
};

/** A bare watch id: find its workspace as the caller, then require editor there. */
async function requireWatchEditor(context: ServerFnContext, id: string) {
  const { data: row } = await context.supabase
    .from("competitor_watches")
    .select("workspace_id")
    .eq("id", id)
    .maybeSingle();
  if (!row) throw new HttpError(404, "That competitor watch no longer exists.");
  await requireWorkspaceRole(context, row.workspace_id, "editor");
}

export const listCompetitorWatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ workspaceId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("competitor_watches")
      .select("id, workspace_id, url, name, enabled, last_checked_at, last_error, created_at")
      .eq("workspace_id", data.workspaceId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (rows ?? []) as CompetitorWatch[];
  });

export const addCompetitorWatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, rateLimitFor("audit")])
  .inputValidator((d) =>
    z
      .object({
        workspaceId: uuid,
        url: z.string().min(3).max(2048),
        name: z.string().max(120).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "editor");
    const clean = data.url.trim().replace(/\/+$/, "");
    const url = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    const { assertPublicUrl } = await import("@/server/safe-fetch");
    try {
      assertPublicUrl(url);
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : "Invalid URL");
    }
    const { data: row, error } = await context.supabase
      .from("competitor_watches")
      .insert({
        workspace_id: data.workspaceId,
        url,
        name: data.name ?? null,
        created_by: context.userId,
      })
      .select("id, workspace_id, url, name, enabled, last_checked_at, last_error, created_at")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Failed to add watch");
    // Fire an initial baseline scan (no alerts on first snapshot) in the background.
    try {
      const { scanWatch } = await import("@/lib/competitor-watch.server");
      await scanWatch(row.id);
    } catch {
      /* baseline failure is non-fatal */
    }
    return row as CompetitorWatch;
  });

export const removeCompetitorWatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await requireWatchEditor(context, data.id);
    const { error } = await context.supabase.from("competitor_watches").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleCompetitorWatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid, enabled: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireWatchEditor(context, data.id);
    const { error } = await context.supabase
      .from("competitor_watches")
      .update({ enabled: data.enabled })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const runCompetitorWatchNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, rateLimitFor("audit")])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    // A check fetches pages and writes alerts: editors only.
    await requireWatchEditor(context, data.id);
    const { scanWatch } = await import("@/lib/competitor-watch.server");
    return scanWatch(data.id);
  });

export const listCompetitorAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        workspaceId: uuid,
        limit: z.number().int().min(1).max(200).optional(),
        unreadOnly: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("competitor_alerts")
      .select(
        "id, workspace_id, watch_id, kind, severity, title, detail, before_value, after_value, source_url, read_at, detected_at",
      )
      .eq("workspace_id", data.workspaceId)
      .order("detected_at", { ascending: false })
      .limit(data.limit ?? 50);
    if (data.unreadOnly) q = q.is("read_at", null);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []) as CompetitorAlert[];
  });

export const markCompetitorAlertsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        workspaceId: uuid,
        ids: z.array(uuid).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("competitor_alerts")
      .update({ read_at: new Date().toISOString() })
      .eq("workspace_id", data.workspaceId)
      .is("read_at", null);
    if (data.ids && data.ids.length > 0) q = q.in("id", data.ids);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });
