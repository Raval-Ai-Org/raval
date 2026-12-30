import "server-only";
import { createServerFn } from "@/server/server-fn";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeDomain } from "@/lib/workspace/domain";
import { rateLimitFor } from "@/server/rate-limit";
import { ForbiddenError, HttpError } from "@/server/http-error";
import { getWorkspaceRole, requireWorkspaceRole } from "@/server/workspace-access.server";

const uuidSchema = z.string().uuid();

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  websiteUrl: z.string().trim().url().max(2048).optional().nullable(),
  /** One key per create attempt: retries, double clicks and refreshes replay it. */
  idempotencyKey: z.string().trim().min(8).max(100).optional().nullable(),
});

const renameWorkspaceSchema = z.object({
  workspaceId: uuidSchema,
  name: z.string().trim().min(1).max(120),
});
const memberMutationSchema = z.object({ workspaceId: uuidSchema, userId: uuidSchema });
const memberPageSchema = z.object({
  workspaceId: uuidSchema,
  page: z.number().int().min(1).max(100000),
});
const MEMBER_PAGE_SIZE = 10;
const memberPageResultSchema = z.object({
  members: z.array(
    z.object({
      user_id: uuidSchema,
      role: z.string(),
      joined_at: z.string(),
      name: z.string().nullable(),
      avatar_url: z.string().nullable(),
      email: z.string().nullable(),
    }),
  ),
  total: z.number().int().nonnegative(),
});
const memberRoleSchema = memberMutationSchema.extend({
  role: z.enum(["admin", "editor", "viewer"]),
});
const inviteSchema = z.object({
  workspaceId: uuidSchema,
  email: z.string().trim().email().max(254),
  role: z.enum(["admin", "editor", "viewer"]),
});
const inviteIdSchema = z.object({ workspaceId: uuidSchema, inviteId: uuidSchema });

const ROLE_RANK: Record<string, number> = { viewer: 1, editor: 2, admin: 3, owner: 4 };

/** Auth email lookup is service-only and backed by an indexed database function. */
async function authUserIdForEmail(email: string): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc(
    "auth_user_id_for_email" as never,
    { p_email: email } as never,
  );
  if (error) throw new Error("Could not check workspace membership");
  return data ? String(data) : null;
}

export const renameWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => renameWorkspaceSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "admin");
    const { data: updated, error } = await context.supabase
      .from("workspaces")
      .update({ name: data.name })
      .eq("id", data.workspaceId)
      .select("id");
    if (error) throw new Error("Could not rename workspace");
    // RLS filters an update the caller may not make: zero rows is a refusal.
    if (!updated?.length) throw new ForbiddenError("Only the workspace owner can rename it");
    return { ok: true, name: data.name };
  });

export const getWorkspaceDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ workspaceId: uuidSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: ws, error } = await context.supabase
      .from("workspaces")
      .select("id, name, plan, website_url, industry, created_at, owner_id, onboarded_at")
      .eq("id", data.workspaceId)
      .maybeSingle();
    if (error || !ws) throw new HttpError(404, "Workspace not found");
    const role = await getWorkspaceRole(context, data.workspaceId);
    if (!role) throw new HttpError(404, "Workspace not found");
    const { count: memberCount } = await context.supabase
      .from("workspace_members")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", data.workspaceId);
    return {
      id: ws.id,
      name: ws.name,
      plan: ws.plan ?? "free",
      websiteUrl: ws.website_url,
      domain: normalizeDomain(ws.website_url),
      industry: ws.industry,
      createdAt: ws.created_at,
      onboarded: Boolean(ws.onboarded_at),
      role,
      isOwner: ws.owner_id === context.userId,
      memberCount: memberCount ?? 1,
    };
  });

export const listApprovals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ workspaceId: uuidSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("approvals")
      .select("id, action, status, payload, created_at")
      .eq("workspace_id", data.workspaceId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Could not load approvals");
    return rows ?? [];
  });

export const decideApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        approvalId: uuidSchema,
        decision: z.enum(["approved", "rejected"]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: updated, error } = await context.supabase
      .from("approvals")
      .update({ status: data.decision, decided_at: new Date().toISOString() })
      .eq("id", data.approvalId)
      .select("id");
    if (error) throw new Error("Could not update approval");
    // RLS silently filters an update the caller may not make (viewer, other
    // workspace): zero rows is a refusal, not a success.
    if (!updated?.length) throw new Error("Forbidden: you can't decide this approval");
    return { ok: true };
  });

export const createWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, rateLimitFor("workspace-lifecycle")])
  .inputValidator((data) => createWorkspaceSchema.parse(data))
  .handler(async ({ data, context }) => {
    // The site URL is crawled later (brand extract, coach, geo audit), so a
    // private or loopback address is refused at the point it is saved too.
    const websiteUrl = data.websiteUrl?.trim() || null;
    if (websiteUrl) {
      const { assertPublicUrl } = await import("@/server/safe-fetch");
      try {
        assertPublicUrl(websiteUrl);
      } catch {
        throw new HttpError(400, "Website must be a public http(s) address");
      }
    }
    const { createOrGetWorkspace } = await import("@/server/workspaces/service.server");
    return createOrGetWorkspace({
      userId: context.userId,
      name: data.name,
      websiteUrl,
      idempotencyKey: data.idempotencyKey ?? null,
    });
  });

/** Every workspace the caller belongs to, with per-workspace metrics. */
export const listWorkspaces = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { listAuthorizedWorkspaces } = await import("@/server/workspaces/service.server");
    return listAuthorizedWorkspaces(context.supabase as never, context.userId);
  });

/** Which of the caller's own brands have a website picture worth showing. */
export const getWorkspaceSiteShots = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, rateLimitFor("analytics")])
  .handler(async ({ context }) => {
    // Domains come from the caller's own rows, never from the request.
    const { data, error } = await context.supabase.rpc("workspace_overview" as never);
    if (error) throw new HttpError(500, "Could not load workspaces");
    const domains = ((data ?? []) as { domain: string | null }[])
      .map((w) => w.domain)
      .filter((d): d is string => Boolean(d));
    const { readSiteShots } = await import("@/server/workspaces/site-shots.server");
    return readSiteShots(domains);
  });

export const deleteWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, rateLimitFor("workspace-lifecycle")])
  .inputValidator((data) =>
    z.object({ workspaceId: uuidSchema, confirmation: z.string().max(40) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const service = await import("@/server/workspaces/service.server");
    return service.deleteWorkspace({
      workspaceId: data.workspaceId,
      userId: context.userId,
      confirmation: data.confirmation,
    });
  });

export const ensureAuthWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const metadata = (context.claims.user_metadata ?? {}) as Record<string, unknown>;
    const email = typeof context.claims.email === "string" ? context.claims.email : "";
    const nameFromMeta =
      (typeof metadata.full_name === "string" && metadata.full_name.trim()) ||
      (typeof metadata.name === "string" && metadata.name.trim()) ||
      (email ? email.split("@")[0] : "New user");
    const avatarFromMeta =
      (typeof metadata.avatar_url === "string" && metadata.avatar_url) ||
      (typeof metadata.picture === "string" && metadata.picture) ||
      null;

    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        { id: context.userId, name: nameFromMeta, avatar_url: avatarFromMeta },
        { onConflict: "id" },
      );
    if (profileError) throw new HttpError(503, "Could not finish account setup. Please retry.");

    // A friend's invite link (/r/<code>) left a cookie: record who invited
    // this person, once. Rewards are paid later by the billing cron.
    try {
      const { cookies } = await import("next/headers");
      const jar = await cookies();
      const code = jar.get("mellox_ref")?.value;
      if (code) {
        const { attributeReferral } = await import("@/server/billing/referrals.server");
        await attributeReferral(context.userId, code);
        jar.delete("mellox_ref");
      }
    } catch (cause) {
      console.error("[billing] referral attribution failed", cause);
    }

    // Never auto-create or pick a workspace: sign-in lands on /projects and
    // the user chooses one explicitly.
    return null;
  });

export const acceptWorkspaceInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    const parsed = z.object({ token: z.string().trim() }).parse(data);
    if (!uuidSchema.safeParse(parsed.token).success) {
      throw new HttpError(404, "This invite link is not valid. Ask for a new one.");
    }
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { optionalWorkspaceEntitlements } = await import("@/server/billing/readiness.server");
    const { BrandFrozenError, LimitReachedError } = await import("@/server/billing/errors");
    const email = String(context.claims.email ?? "")
      .trim()
      .toLowerCase();
    if (!email) throw new HttpError(400, "Your account has no email address to match the invite");

    const { data: invite, error: inviteError } = await supabaseAdmin
      .from("workspace_invites")
      .select("id, workspace_id, email, role, accepted_at")
      .eq("token", data.token)
      .maybeSingle();

    if (inviteError || !invite) {
      throw new HttpError(404, "This invite was cancelled or replaced. Ask for a new one.");
    }
    if (String(invite.email).toLowerCase() !== email) {
      throw new HttpError(
        403,
        `This invite is for ${invite.email}. You are signed in as ${email}. Sign in with the invited email to join.`,
      );
    }

    const entitlements = await optionalWorkspaceEntitlements({
      workspaceId: invite.workspace_id,
      userId: context.userId,
      role: "viewer",
    });
    if (entitlements?.enforcement === "on") {
      if (entitlements.frozen) throw new BrandFrozenError();
      const { data: accepted, error } = await supabaseAdmin.rpc(
        "accept_billed_workspace_invite" as never,
        {
          p_token: data.token,
          p_user: context.userId,
          p_email: email,
          p_seat_limit: entitlements.limits.seats,
        } as never,
      );
      if (error?.message.includes("billing_seat_limit")) {
        throw new LimitReachedError({
          limit: "seats",
          used: entitlements.usage.seats,
          max: entitlements.limits.seats ?? entitlements.usage.seats,
        });
      }
      if (error || !accepted) throw new Error("Could not join workspace");
      return String(accepted);
    }

    const { data: existing } = await supabaseAdmin
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", invite.workspace_id)
      .eq("user_id", context.userId)
      .maybeSingle();

    // Joining never lowers a role someone already has here.
    if (!existing) {
      const { error: memberError } = await supabaseAdmin.from("workspace_members").insert({
        workspace_id: invite.workspace_id,
        user_id: context.userId,
        role: invite.role as "admin" | "editor" | "viewer",
      });
      if (memberError) throw new Error("Could not join workspace");
    } else if ((ROLE_RANK[String(existing.role)] ?? 0) < (ROLE_RANK[invite.role] ?? 0)) {
      const { error: roleError } = await supabaseAdmin
        .from("workspace_members")
        .update({ role: invite.role as "admin" | "editor" | "viewer" })
        .eq("workspace_id", invite.workspace_id)
        .eq("user_id", context.userId);
      if (roleError) throw new Error("Could not join workspace");
    }

    if (!invite.accepted_at) {
      await supabaseAdmin
        .from("workspace_invites")
        .update({ accepted_at: new Date().toISOString() })
        .eq("id", invite.id);
    }

    return invite.workspace_id;
  });

export const getWorkspaceMemberProfiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => memberPageSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: membership, error: membershipError } = await supabaseAdmin
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", data.workspaceId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (membershipError || !membership) throw new Error("Not allowed");

    const { data: pageData, error: pageError } = await supabaseAdmin.rpc(
      "workspace_members_page" as never,
      {
        p_workspace: data.workspaceId,
        p_offset: (data.page - 1) * MEMBER_PAGE_SIZE,
        p_limit: MEMBER_PAGE_SIZE,
      } as never,
    );
    if (pageError) throw new Error("Could not load members");
    const page = memberPageResultSchema.parse(pageData);
    return {
      members: page.members,
      total: page.total,
      page: data.page,
      pageSize: MEMBER_PAGE_SIZE,
      currentRole: String(membership.role),
    };
  });

export const createWorkspaceInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, rateLimitFor("workspace-invite")])
  .inputValidator((data) => inviteSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "admin");
    const email = data.email.toLowerCase();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { optionalWorkspaceEntitlements } = await import("@/server/billing/readiness.server");
    const entitlements = await optionalWorkspaceEntitlements({
      workspaceId: data.workspaceId,
      userId: context.userId,
      role: "admin",
    });
    const inviteeId = await authUserIdForEmail(email);
    if (entitlements?.enforcement === "on") {
      const { BrandFrozenError } = await import("@/server/billing/errors");
      if (entitlements.frozen) throw new BrandFrozenError();
      if (data.role !== "viewer" && entitlements.limits.seats !== null) {
        const { assertWithinLimit } = await import("@/server/billing/limits.server");
        if (inviteeId !== entitlements.ownerUserId) {
          const { data: alreadySeated, error: seatsError } = inviteeId
            ? await supabaseAdmin.rpc(
                "account_has_billable_member" as never,
                { p_account: entitlements.accountId, p_user: inviteeId } as never,
              )
            : { data: false, error: null };
          if (seatsError) throw new Error("Could not check billing seats");
          if (!alreadySeated) assertWithinLimit(entitlements, "seats");
        }
      }
    }
    if (inviteeId) {
      const { data: existing, error: existingError } = await supabaseAdmin
        .from("workspace_members")
        .select("user_id")
        .eq("workspace_id", data.workspaceId)
        .eq("user_id", inviteeId)
        .maybeSingle();
      if (existingError) throw new Error("Could not check workspace membership");
      if (existing) throw new HttpError(409, `${email} is already in this workspace`);
    }

    // Inviting the same email again issues a fresh link: the old one stops
    // working, and someone removed earlier can join again (accepted_at resets).
    const { data: invite, error } = await context.supabase
      .from("workspace_invites")
      .upsert(
        {
          workspace_id: data.workspaceId,
          email,
          role: data.role,
          invited_by: context.userId,
          token: crypto.randomUUID(),
          accepted_at: null,
        },
        { onConflict: "workspace_id,email" },
      )
      .select("id, token, email, role")
      .single();
    if (error || !invite) throw new Error("Could not create invite");

    // The invite works from its link alone; the email is a convenience and is
    // only claimed when the mail service accepted it.
    let emailed = false;
    try {
      const { emailConfigured, sendEmail, appUrl } = await import("@/server/notify/email.server");
      if (emailConfigured()) {
        const [{ data: ws }, { data: inviter }] = await Promise.all([
          context.supabase
            .from("workspaces")
            .select("name")
            .eq("id", data.workspaceId)
            .maybeSingle(),
          context.supabase.from("profiles").select("name").eq("id", context.userId).maybeSingle(),
        ]);
        const workspaceName = ws?.name?.trim() || "a workspace";
        const from = inviter?.name?.trim() || "A teammate";
        emailed = await sendEmail({
          to: email,
          subject: `${from} invited you to ${workspaceName} on Mellox`,
          text: `${from} invited you to work on ${workspaceName} in Mellox.\n\nSign in or create an account with ${email}, and you'll join right away.`,
          action: ["Join the workspace", appUrl(`/app?invite_token=${invite.token}`)],
        });
      }
    } catch (cause) {
      console.error("[invite] email failed", cause instanceof Error ? cause.message : cause);
    }
    return { ...invite, emailed };
  });

export const revokeWorkspaceInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inviteIdSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "admin");
    const { error } = await context.supabase
      .from("workspace_invites")
      .delete()
      .eq("id", data.inviteId)
      .eq("workspace_id", data.workspaceId);
    if (error) throw new Error("Could not revoke invite");
    return { ok: true };
  });

export const updateWorkspaceMemberRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => memberRoleSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "owner");
    const { optionalWorkspaceEntitlements } = await import("@/server/billing/readiness.server");
    const entitlements = await optionalWorkspaceEntitlements({
      workspaceId: data.workspaceId,
      userId: context.userId,
      role: "owner",
    });
    if (entitlements?.enforcement === "on") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { BrandFrozenError, LimitReachedError } = await import("@/server/billing/errors");
      if (entitlements.frozen) throw new BrandFrozenError();
      const { error } = await supabaseAdmin.rpc(
        "change_billed_workspace_member_role" as never,
        {
          p_workspace: data.workspaceId,
          p_user: data.userId,
          p_role: data.role,
          p_seat_limit: entitlements.limits.seats,
        } as never,
      );
      if (error?.message.includes("billing_seat_limit")) {
        throw new LimitReachedError({
          limit: "seats",
          used: entitlements.usage.seats,
          max: entitlements.limits.seats ?? entitlements.usage.seats,
        });
      }
      if (error) throw new Error("Could not change member role");
      return { user_id: data.userId, role: data.role };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error } = await supabaseAdmin
      .from("workspace_members")
      .update({ role: data.role })
      .eq("workspace_id", data.workspaceId)
      .eq("user_id", data.userId)
      .select("user_id, role");
    if (error || !updated?.length) throw new Error("Could not change member role");
    return updated[0];
  });

export const removeWorkspaceMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => memberMutationSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireWorkspaceRole(context, data.workspaceId, "owner");
    const { error } = await context.supabase
      .from("workspace_members")
      .delete()
      .eq("workspace_id", data.workspaceId)
      .eq("user_id", data.userId);
    if (error) throw new Error("Could not remove member");
    return { ok: true };
  });
