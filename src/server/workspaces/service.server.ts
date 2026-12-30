// service.server.ts — the one place workspaces are created, listed and deleted.
//
// Projects, Agency HQ and the workspace switcher all go through these; no page
// implements its own workspace lookup, fallback or delete.
//   - create: race-proof and idempotent in the database
//     (private.create_workspace_for_user — per-user advisory lock, idempotency
//     key, one unflagged workspace per owner + normalized domain)
//   - list:   public.workspace_overview() under the CALLER's RLS, so every
//     metric is correlated on its own workspace id
//   - delete: owner only, typed confirmation, storage + provider cleanup,
//     recorded in workspace_deletions (audit_logs cascade with the workspace).
//     The brand's place on the plan is free again at once, and adding the
//     same site back gets its free Brand DNA scan (a few times a month).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { normalizeDomain } from "@/lib/workspace/domain";
import { mayRestoreFreeScan } from "@/lib/workspace/brand-room";
import { HttpError } from "@/server/http-error";
import { optionalWorkspaceEntitlements } from "@/server/billing/readiness.server";
import { LimitReachedError, UpgradeRequiredError } from "@/server/billing/errors";
import { listR2WorkspaceAssetPaths, removeAssetObjects } from "@/server/assets/storage.server";

export const DELETE_CONFIRMATION = "CONFIRM";
/** The placeholder name a "No website" brand has until the kit names it. */
export const BLANK_DRAFT_NAME = "New brand";
const STORAGE_BUCKET = "generated-assets";

// Generated types lag new RPCs/tables until `npm run db:types` runs against the
// migrated project; the shapes used here are declared locally.
const admin = supabaseAdmin as unknown as SupabaseClient;

export type CreateWorkspaceResult = {
  id: string;
  /** false → an existing workspace was returned (same brand domain or replayed request). */
  created: boolean;
  /** true → the person's own untouched "No website" draft was reopened instead of a new one. */
  resumed?: boolean;
  domain: string | null;
  name: string;
};

export async function createOrGetWorkspace(args: {
  userId: string;
  name: string;
  websiteUrl: string | null;
  idempotencyKey: string | null;
}): Promise<CreateWorkspaceResult> {
  // "No website" never piles up empty brands: an untouched draft of this
  // person's (no site, still the placeholder name, setup not finished) is
  // reopened instead. Typing a brand name in the kit ends the draft.
  if (!args.websiteUrl && args.name.trim() === BLANK_DRAFT_NAME) {
    const { data: draft } = await admin
      .from("workspaces")
      .select("id, name")
      .eq("owner_id", args.userId)
      .eq("name", BLANK_DRAFT_NAME)
      .is("website_url", null)
      .is("domain", null)
      .is("onboarded_at", null)
      .is("duplicate_of", null)
      .is("frozen_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (draft?.id)
      return {
        id: draft.id as string,
        created: true,
        resumed: true,
        domain: null,
        name: BLANK_DRAFT_NAME,
      };
  }
  const entitlements = await optionalWorkspaceEntitlements({ userId: args.userId });
  const enforcing = entitlements?.enforcement === "on";
  // No Free plan (ADR-0050): a new brand needs a plan (or a trial) behind it.
  if (enforcing && entitlements.entitledPlan === "free")
    throw new UpgradeRequiredError({ requiredPlan: "starter", currentPlan: "free" });
  const { data, error } = await admin.rpc(
    enforcing ? "create_billed_workspace_for_user" : "create_workspace_for_user",
    {
      p_user_id: args.userId,
      p_name: args.name,
      p_website_url: args.websiteUrl,
      p_idempotency_key: args.idempotencyKey ? `${args.userId}:${args.idempotencyKey}` : null,
      ...(enforcing ? { p_brand_limit: entitlements.limits.brands } : {}),
    },
  );
  if (error) {
    if (error.message.includes("billing_brand_limit")) {
      throw new LimitReachedError({
        limit: "brands",
        used: entitlements?.usage.activeBrands ?? entitlements?.usage.brands ?? 0,
        max: entitlements?.limits.brands ?? 0,
      });
    }
    console.error("[workspaces] create failed", error.code, error.message);
    throw new HttpError(500, "Could not create workspace");
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    { workspace_id: string; created: boolean } | undefined;
  if (!row?.workspace_id) throw new HttpError(500, "Could not create workspace");

  const { data: ws } = await admin
    .from("workspaces")
    .select("name, domain")
    .eq("id", row.workspace_id)
    .maybeSingle();
  return {
    id: row.workspace_id,
    created: row.created,
    domain: (ws?.domain as string | null) ?? normalizeDomain(args.websiteUrl),
    name: (ws?.name as string | undefined) ?? args.name,
  };
}

export type WorkspaceHealth = "healthy" | "attention" | "setup";

export type WorkspaceSummary = {
  id: string;
  name: string;
  websiteUrl: string | null;
  domain: string | null;
  industry: string | null;
  clientStatus: "active" | "onboarding" | "paused";
  plan: string;
  role: "owner" | "admin" | "editor" | "viewer";
  isOwner: boolean;
  duplicateOf: string | null;
  onboarded: boolean;
  createdAt: string;
  logoUrl: string | null;
  /** The brand's own colours from Brand DNA, as stored; empty when unknown. */
  colors: string[];
  pendingApprovals: number;
  draftCount: number;
  scheduledCount: number;
  publishedCount: number;
  failedCount: number;
  connectedSocialAccounts: number;
  geoScore: number | null;
  geoScannedAt: string | null;
  lastActivityAt: string;
  health: WorkspaceHealth;
};

type OverviewRow = {
  id: string;
  name: string;
  website_url: string | null;
  domain: string | null;
  industry: string | null;
  client_status: string | null;
  plan: string | null;
  role: string;
  owner_id: string;
  duplicate_of: string | null;
  onboarded_at: string | null;
  created_at: string;
  logo_url: string | null;
  pending_approvals: number | string;
  draft_count: number | string;
  scheduled_count: number | string;
  published_count: number | string;
  failed_count: number | string;
  connected_social_accounts: number | string;
  geo_score: number | null;
  geo_scanned_at: string | null;
  last_activity_at: string | null;
};

export function workspaceHealth(
  s: Pick<WorkspaceSummary, "onboarded" | "domain" | "failedCount" | "pendingApprovals">,
): WorkspaceHealth {
  if (!s.onboarded || !s.domain) return "setup";
  if (s.failedCount > 0 || s.pendingApprovals >= 10) return "attention";
  return "healthy";
}

export function presentOverviewRow(
  row: OverviewRow,
  userId: string,
  colors: string[] = [],
): WorkspaceSummary {
  const n = (v: number | string | null | undefined) => Number(v ?? 0) || 0;
  const status = row.client_status;
  const base = {
    id: row.id,
    name: row.name,
    websiteUrl: row.website_url,
    domain: row.domain,
    industry: row.industry,
    clientStatus: (status === "active" || status === "paused" ? status : "onboarding") as
      "active" | "onboarding" | "paused",
    plan: row.plan ?? "free",
    role: row.role as WorkspaceSummary["role"],
    isOwner: row.owner_id === userId,
    duplicateOf: row.duplicate_of,
    onboarded: Boolean(row.onboarded_at),
    createdAt: row.created_at,
    logoUrl: row.logo_url && /^https?:\/\//i.test(row.logo_url) ? row.logo_url : null,
    colors,
    pendingApprovals: n(row.pending_approvals),
    draftCount: n(row.draft_count),
    scheduledCount: n(row.scheduled_count),
    publishedCount: n(row.published_count),
    failedCount: n(row.failed_count),
    connectedSocialAccounts: n(row.connected_social_accounts),
    geoScore: row.geo_score,
    geoScannedAt: row.geo_scanned_at,
    lastActivityAt: row.last_activity_at ?? row.created_at,
  };
  return { ...base, health: workspaceHealth(base) };
}

/** Brand DNA colours per workspace, under the caller's RLS. Decoration: a failed read is no colours. */
async function readBrandColors(
  userClient: SupabaseClient,
  ids: string[],
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!ids.length) return out;
  try {
    const { data } = await userClient
      .from("workspace_brand_dna")
      .select("workspace_id, colors:dna->colors")
      .in("workspace_id", ids);
    for (const row of (data ?? []) as { workspace_id: string; colors: unknown }[]) {
      if (!Array.isArray(row.colors)) continue;
      const hexes = row.colors
        .map((c) => (c as { hex?: unknown } | null)?.hex)
        .filter((hex): hex is string => typeof hex === "string");
      out.set(row.workspace_id, hexes.slice(0, 8));
    }
  } catch {
    // The list matters; its colours don't.
  }
  return out;
}

/** Every workspace the caller belongs to, with metrics — read under the caller's RLS. */
export async function listAuthorizedWorkspaces(
  userClient: SupabaseClient,
  userId: string,
): Promise<WorkspaceSummary[]> {
  const { data, error } = await userClient.rpc("workspace_overview");
  if (error) {
    console.error("[workspaces] overview failed", error.code, error.message);
    throw new HttpError(500, "Could not load workspaces");
  }
  const rows = (data ?? []) as OverviewRow[];
  const colors = await readBrandColors(userClient, [...new Set(rows.map((r) => r.id))]);
  const seen = new Set<string>();
  const out: WorkspaceSummary[] = [];
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(presentOverviewRow(row, userId, colors.get(row.id)));
  }
  return out;
}

export type DeleteWorkspaceResult = {
  id: string;
  name: string;
  storageObjectsRemoved: number;
};

/** All object paths under workspace/<id>/ in the generated-assets bucket. */
async function listWorkspaceObjects(workspaceId: string): Promise<string[]> {
  const paths: string[] = [];
  const walk = async (prefix: string, depth: number) => {
    if (depth > 6) return;
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.storage
        .from(STORAGE_BUCKET)
        .list(prefix, { limit: 1000, offset });
      if (error) throw new Error(`Could not list workspace assets: ${error.message}`);
      if (!data?.length) return;
      for (const entry of data) {
        const full = `${prefix}/${entry.name}`;
        // Folders come back without an id.
        if (entry.id) paths.push(full);
        else await walk(full, depth + 1);
      }
      if (data.length < 1000) return;
    }
  };
  await walk(`workspace/${workspaceId}`, 0);
  return [...paths, ...(await listR2WorkspaceAssetPaths(workspaceId))];
}

export type DeleteDeps = {
  listObjects: (workspaceId: string) => Promise<string[]>;
  removeObjects: (paths: string[]) => Promise<void>;
  releaseSocialBrand: (brandId: string) => Promise<void>;
  disconnectPostForMeAccounts?: (workspaceId: string) => Promise<void>;
  disconnectCanva?: (workspaceId: string, userId: string) => Promise<void>;
  /** Give the domain's free Brand DNA scan back, so re-adding it is a full scan. */
  restoreFreeScan?: (args: { ownerId: string; accountId: string; domain: string }) => Promise<void>;
};

async function restoreFreeScan(args: { ownerId: string; accountId: string; domain: string }) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await admin
    .from("workspace_deletions")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", args.ownerId)
    .gte("created_at", since);
  if (error || !mayRestoreFreeScan(count ?? 0)) return;
  await admin
    .from("brand_scan_allowances")
    .delete()
    .eq("account_id", args.accountId)
    .eq("normalized_domain", args.domain)
    .eq("kind", "brand_dna");
}

const defaultDeleteDeps: DeleteDeps = {
  restoreFreeScan,
  disconnectCanva: async (workspaceId, userId) => {
    const { disconnectCanva } = await import("@/server/connectors/canva/service.server");
    await disconnectCanva(workspaceId, userId);
  },
  listObjects: listWorkspaceObjects,
  removeObjects: (paths) => removeAssetObjects(paths, admin),
  // Historical SocialAPI brands are no longer contacted during deletion.
  releaseSocialBrand: async () => undefined,
  disconnectPostForMeAccounts: async (workspaceId) => {
    if (!process.env.POST_FOR_ME_API_KEY) return;
    const { createPostForMeAdapter } = await import("@/lib/postforme/client.server");
    const call = createPostForMeAdapter(workspaceId);
    const listed = await call<{ data: Array<{ id: string; status: string; brand_id?: string }> }>({
      path: "/accounts",
    });
    if (listed.status !== 200) {
      throw new Error(`Could not list connected social accounts (HTTP ${listed.status})`);
    }
    const failed: string[] = [];
    for (const account of listed.data.data) {
      // Never touch an account that belongs to another workspace.
      if (account.status !== "active" || account.brand_id !== workspaceId) continue;
      const removed = await call({
        method: "DELETE",
        path: `/accounts/${encodeURIComponent(account.id)}`,
      });
      if (removed.status !== 204 && removed.status !== 200 && removed.status !== 404) {
        failed.push(`${account.id} (HTTP ${removed.status})`);
      }
    }
    if (failed.length)
      throw new Error(`Could not disconnect social accounts: ${failed.join(", ")}`);
  },
};

/**
 * Permanently delete one workspace. The caller must be its owner and type
 * CONFIRM. Other workspaces and the user's account are untouched: every
 * workspace-owned table references workspaces(id) ON DELETE CASCADE.
 */
export async function deleteWorkspace(
  args: { workspaceId: string; userId: string; confirmation: string },
  deps: DeleteDeps = defaultDeleteDeps,
  db: SupabaseClient = admin,
): Promise<DeleteWorkspaceResult> {
  if (args.confirmation !== DELETE_CONFIRMATION) {
    throw new HttpError(400, `Type ${DELETE_CONFIRMATION} to delete this workspace`);
  }

  const { data: ws } = await db
    .from("workspaces")
    .select("id, name, domain, owner_id, billing_account_id")
    .eq("id", args.workspaceId)
    .maybeSingle();
  if (!ws) throw new HttpError(404, "Workspace not found");

  const { data: membership } = await db
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", args.workspaceId)
    .eq("user_id", args.userId)
    .maybeSingle();
  if (!membership) throw new HttpError(404, "Workspace not found");
  if (ws.owner_id !== args.userId || membership.role !== "owner") {
    throw new HttpError(403, "Only the workspace owner can delete it");
  }

  const { data: social } = await db
    .from("workspace_socialapi")
    .select("brand_id")
    .eq("workspace_id", args.workspaceId)
    .maybeSingle();

  // Cleanup before the delete is best effort: storage, Canva or a social
  // provider that is down, out of credits or rejects Mellox's key must never
  // keep a person from deleting their workspace. What is left behind is tagged
  // with this workspace's id, which no other workspace can ever read.
  const cleanupFailed = (step: string) => (error: unknown) => {
    console.error(
      `[workspaces] ${step} cleanup requires retry`,
      args.workspaceId,
      error instanceof Error ? error.message : error,
    );
  };
  const objects = await deps
    .listObjects(args.workspaceId)
    .catch((error: unknown): string[] => (cleanupFailed("storage")(error), []));
  if (deps.disconnectCanva) {
    await deps.disconnectCanva(args.workspaceId, args.userId).catch(cleanupFailed("Canva"));
  }
  if (deps.disconnectPostForMeAccounts) {
    await deps.disconnectPostForMeAccounts(args.workspaceId).catch(cleanupFailed("social account"));
  }

  const { error: deleteError, data: deleted } = await db
    .from("workspaces")
    .delete()
    .eq("id", args.workspaceId)
    .eq("owner_id", args.userId)
    .select("id");
  if (deleteError?.message.includes("workspace_link_order_in_progress")) {
    throw new HttpError(
      409,
      "A backlink order for this workspace is still in progress. Try again once it has finished.",
    );
  }
  if (deleteError || !deleted?.length) {
    console.error("[workspaces] delete failed", deleteError?.code, deleteError?.message);
    throw new HttpError(500, "Could not delete workspace");
  }

  // The rows are gone; external cleanup is best effort and never re-reported
  // as a failed delete.
  let storageObjectsRemoved = 0;
  if (objects.length) {
    try {
      await deps.removeObjects(objects);
      storageObjectsRemoved = objects.length;
    } catch {
      console.error("[workspaces] storage cleanup requires retry", args.workspaceId);
    }
  }
  const brandId = (social?.brand_id as string | null) ?? null;
  if (brandId) await deps.releaseSocialBrand(brandId).catch(() => undefined);
  // Counted before this deletion is recorded, so the limit is "this many restores".
  const accountId = (ws.billing_account_id as string | null | undefined) ?? null;
  if (deps.restoreFreeScan && accountId && ws.domain) {
    await deps
      .restoreFreeScan({ ownerId: args.userId, accountId, domain: ws.domain as string })
      .catch(() => console.error("[workspaces] free scan restore failed", args.workspaceId));
  }

  await db.from("workspace_deletions").insert({
    workspace_id: args.workspaceId,
    workspace_name: ws.name,
    domain: ws.domain,
    owner_id: ws.owner_id,
    deleted_by: args.userId,
    storage_objects_removed: storageObjectsRemoved,
  });

  return { id: args.workspaceId, name: ws.name as string, storageObjectsRemoved };
}
