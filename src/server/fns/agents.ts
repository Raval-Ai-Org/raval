import "server-only";
import { createServerFn } from "@/server/server-fn";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireWorkspaceRole } from "@/server/workspace-access.server";
import { AGENTS, rosterStates, type AgentFacts } from "@/lib/agents/roster";
import { resolveLook, type ResolveDna } from "@/lib/brand-look/resolve";
import {
  brandReport,
  CHECK_WINDOW_DAYS,
  piecesFrom,
  type CheckRow,
} from "@/lib/studio/brand-check/report";
import { readBrandDnaStrict } from "@/server/workspaces/brand-dna.server";
import { z } from "zod";

// The agents roster (src/lib/agents/roster.ts) with each one's state, from
// rows the caller can already read. Free: it counts, it never runs anything.
export const getAgents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ workspaceId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "viewer");
    const db = context.supabase as any;
    const ws = data.workspaceId;
    const count = async (query: any): Promise<number> => {
      const { count: n } = await query;
      return n ?? 0;
    };
    const [dna, social, workspace, program, apps, threads, settings] = await Promise.all([
      count(
        db
          .from("workspace_brand_dna")
          .select("workspace_id", { count: "exact", head: true })
          .eq("workspace_id", ws),
      ),
      count(
        db
          .from("social_accounts")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .eq("status", "active"),
      ),
      db.from("workspaces").select("website_url").eq("id", ws).maybeSingle(),
      db
        .from("autopilot_programs")
        .select("status, automations")
        .eq("workspace_id", ws)
        .eq("status", "active")
        .limit(1),
      db.from("integration_accounts").select("app").eq("workspace_id", ws).eq("status", "active"),
      count(
        db
          .from("community_threads")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws),
      ),
      db
        .from("workspace_agent_settings")
        .select("agents_paused, disabled_workers")
        .eq("workspace_id", ws)
        .maybeSingle(),
    ]);
    const active = program.data?.[0];
    const facts: AgentFacts = {
      hasBrandDna: dna > 0,
      socialAccounts: social,
      hasWebsite: typeof workspace.data?.website_url === "string" && !!workspace.data.website_url,
      autopilotOn: !!active,
      automations: Array.isArray(active?.automations) ? active.automations : [],
      apps: [...new Set(((apps.data ?? []) as Array<{ app: string }>).map((a) => a.app))],
      communityThreads: threads,
      agentsPaused: settings.data?.agents_paused === true,
      disabledWorkers: Array.isArray(settings.data?.disabled_workers)
        ? settings.data.disabled_workers
        : [],
    };
    const states = rosterStates(facts);
    return AGENTS.map((agent, i) => ({
      name: agent.name,
      does: agent.does,
      place: agent.place,
      ...states[i],
    }));
  });

/** An Autopilot younger than this may simply not have reached a format yet. */
const FORMAT_GAP_AFTER_DAYS = 21;

// The Brand check: what repeats or drifts across the brand's newest pieces
// (src/lib/studio/brand-check/report.ts). Free: stored rows only, read as the
// caller. Any failed read throws, so the screen never says "all good" by mistake.
export const getBrandCheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ workspaceId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "viewer");
    const db = context.supabase as any;
    const ws = data.workspaceId;
    const now = new Date();
    const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
    const since = daysAgo(CHECK_WINDOW_DAYS);
    const read = async (what: string, query: any): Promise<any> => {
      const { data: rows, error } = await query;
      if (!error) return rows;
      console.error("[agents] brand check read failed", what, error.code, error.message);
      throw new Error("Could not run the brand check");
    };

    const [rows, stored, workspace, programs, events] = await Promise.all([
      read(
        "content",
        db
          .from("content_items")
          .select(
            "id, title, body, kind, channel, status, created_at, studio_type:meta->>studio_type, group_id:meta->>group_id, studio_state:meta->>studio_state, goal:meta->>intent_goal, layout:meta->>art_direction, ad_format:meta->>ad_format, on_image_text:meta->>on_image_text, slides:meta->slides, frames:meta->story->frames",
          )
          .eq("workspace_id", ws)
          .neq("status", "rejected")
          .not("meta->>studio_type", "is", null)
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          // 30 pieces on up to six networks each.
          .limit(180),
      ),
      readBrandDnaStrict(context.supabase, ws),
      read("workspace", db.from("workspaces").select("website_url").eq("id", ws).maybeSingle()),
      read(
        "autopilot",
        db
          .from("autopilot_programs")
          .select("content_types, created_at")
          .eq("workspace_id", ws)
          .eq("status", "active")
          .lte("created_at", daysAgo(FORMAT_GAP_AFTER_DAYS))
          .limit(1),
      ),
      read(
        "reviews",
        db
          .from("studio_quality_events")
          .select("job_id, style:scores->style")
          .eq("workspace_id", ws)
          .eq("final", true)
          .not("scores->style", "is", null)
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(30),
      ),
    ]);

    const pieces = piecesFrom((rows ?? []) as CheckRow[], now);
    const groupIds = pieces.flatMap((p) => (p.groupId ? [p.groupId] : []));
    const scored = ((events ?? []) as Array<{ job_id: string; style: unknown }>).flatMap((e) =>
      typeof e.style === "number" ? [{ jobId: e.job_id, score: e.style }] : [],
    );
    const jobIds = [...new Set(scored.map((s) => s.jobId))];
    const [reused, jobs] = await Promise.all([
      groupIds.length
        ? read(
            "sources",
            db
              .from("studio_jobs")
              .select("group_id")
              .eq("workspace_id", ws)
              .in("group_id", groupIds)
              .not("input->intent->>sourceContentId", "is", null),
          )
        : [],
      jobIds.length
        ? read(
            "jobs",
            db.from("studio_jobs").select("id, group_id").eq("workspace_id", ws).in("id", jobIds),
          )
        : [],
    ]);
    const groupOf = new Map(
      ((jobs ?? []) as Array<{ id: string; group_id: string }>).map((j) => [j.id, j.group_id]),
    );
    const chosen = programs?.[0]?.content_types;
    return brandReport({
      pieces,
      look: resolveLook((stored?.dna ?? null) as ResolveDna | null),
      styleScores: scored.map((s) => ({ groupId: groupOf.get(s.jobId) ?? null, score: s.score })),
      reusedGroups: new Set(
        ((reused ?? []) as Array<{ group_id: string }>).map((job) => job.group_id),
      ),
      hasWebsite: !!workspace?.website_url,
      chosenFormats: Array.isArray(chosen) ? chosen : [],
    });
  });
