import { z } from "zod";
import { randomBytes } from "crypto";
import { checkWorkspaceMembership, jsonError } from "@/server/api-auth";
import { defineRoute } from "@/server/route";
import { HttpError } from "@/server/http-error";
import { checkOutput } from "@/server/guardrails/output-check";
import { assertSafePublishingItems } from "@/server/guardrails/publishing-safety.server";
import { logGuardrailEvent } from "@/server/guardrails/events";
import {
  hashShareToken,
  makeShareToken,
  openShareToken,
  sealShareToken,
  shareUrl,
} from "@/server/shares/link-token.server";
import { approvalVerdict, contentSnapshot, type ShareContentRow } from "@/lib/shares/snapshot";
import { contentTitle } from "@/lib/publish/queue";
import { resolveLook } from "@/lib/brand-look/resolve";
import { readBrandDnaStrict } from "@/server/workspaces/brand-dna.server";

export const dynamic = "force-dynamic";

const CreateSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  clientName: z.string().max(120).optional(),
  clientEmail: z.string().email().max(254).optional().nullable(),
  // 8+ characters: a 4-character share password falls to a few thousand guesses.
  password: z.string().min(8).max(200).optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  allowComments: z.boolean().default(true),
  allowApprovals: z.boolean().default(true),
  allowDownload: z.boolean().default(false),
  branding: z.record(z.string(), z.any()).optional(),
  /** Set after the user reviewed guardrail findings and chose to share anyway. */
  acknowledgeWarnings: z.boolean().optional(),
  items: z
    .array(
      z.object({
        kind: z.enum([
          "content_item",
          "audit",
          "brand_dna",
          "calendar",
          "note",
          "experiment_report",
        ]),
        refId: z.string().uuid().optional().nullable(),
        title: z.string().max(200).optional(),
        description: z.string().max(1000).optional(),
        snapshot: z.record(z.string(), z.any()).optional(),
      }),
    )
    .min(1)
    .max(50),
});

const DecideSchema = z.object({
  eventId: z.string().uuid(),
  decision: z.enum(["accepted", "dismissed", "applied"]),
});

const RevokeSchema = z.object({ shareId: z.string().uuid() });
const ReplySchema = z.object({
  shareId: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
});

const ListSchema = z.object({ workspaceId: z.string().uuid() });

// 128 random bits (26 base32 chars). The old slug mixed ~40 bits of
// randomBytes with Math.random(); access still needs the token, but the slug
// alone should not be enumerable.
function makeSlug(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  const bytes = randomBytes(16);
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += alphabet[(value << (5 - bits)) & 31];
  return out;
}

type ShareFinding = { itemTitle: string; rule: string; severity: "warn" | "block"; detail: string };

async function reviewShareItems(
  supabase: any,
  workspaceId: string,
  items: Array<{ kind: string; refId?: string | null; title?: string }>,
): Promise<{ findings: ShareFinding[]; blocking: ShareFinding[] }> {
  const ids = items
    .filter((i) => i.kind === "content_item" && i.refId)
    .map((i) => i.refId as string);
  const findings: ShareFinding[] = [];
  if (!ids.length) return { findings, blocking: [] };

  // RLS-bound read: only the caller's own workspace content is reviewed.
  const [{ data: rows, error: contentError }, brand] = await Promise.all([
    supabase
      .from("content_items")
      .select("id, title, body, media_url")
      .eq("workspace_id", workspaceId)
      .in("id", ids),
    readBrandDnaStrict(supabase, workspaceId).then(
      (stored) => ({ ok: true, dna: stored?.dna ?? null }),
      () => ({ ok: false, dna: null }),
    ),
  ]);
  if (contentError || !brand.ok || (rows ?? []).length !== new Set(ids).size) {
    throw new HttpError(503, "Content safety review could not complete. Sharing is paused.");
  }
  // checkOutput looks for the exact words, so it only gets the brand's "never
  // use" word list. Brand DNA's "Don't" is sentences ("Don't use jargon, slang
  // or kids' photos"): cut into pieces, it would flag ordinary words.
  const brandDont = resolveLook(brand.dna as never).writing.bannedWords ?? [];

  // Media refusals are terminal; acknowledgeWarnings only applies to editorial findings.
  await assertSafePublishingItems(supabase, workspaceId, ids);

  for (const row of (rows ?? []) as Array<{
    id: string;
    title: string | null;
    body: string | null;
    media_url: string | null;
  }>) {
    const itemTitle = row.title || "Untitled";
    for (const f of checkOutput(`${row.title ?? ""}\n${row.body ?? ""}`, { brandDont }).findings) {
      findings.push({
        itemTitle,
        rule: `${f.kind}:${f.rule}`,
        severity: f.severity,
        detail: f.snippet,
      });
    }
  }
  if (findings.length) {
    logGuardrailEvent({
      kind: findings.some((f) => f.rule.startsWith("pii")) ? "pii_redacted" : "claim_flagged",
      severity: findings.some((f) => f.severity === "block") ? "block" : "warn",
      workspaceId,
      detail: { findings: findings.slice(0, 10).map((f) => f.rule) },
    });
  }
  return { findings, blocking: findings.filter((f) => f.severity === "block") };
}

async function bcryptHash(pw: string): Promise<string> {
  // Lightweight password hash using scrypt (Node built-in) — avoids extra deps.
  // Async form: the sync one blocks the event loop for ~50-100ms, which stalls
  // every concurrent request in the process. Verification in the public share
  // route is async for the same reason.
  const { scrypt } = await import("crypto");
  const { promisify } = await import("util");
  const scryptAsync = promisify(scrypt) as (
    password: string,
    salt: Buffer,
    keylen: number,
  ) => Promise<Buffer>;
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt, 32);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

// One endpoint, several actions (?action=list|revoke|reactivate|link|rotate|
// reply|decide|create). Bodies are
// parsed per action; a ZodError becomes a 400 in the route kernel.
export const POST = defineRoute({
  name: "shares",
  auth: "user",
  handler: async ({ request, userId, supabase }) => {
    const action = new URL(request.url).searchParams.get("action") ?? "create";

    if (action === "list") {
      const { workspaceId } = ListSchema.parse(await request.json());
      const { data: shares, error } = await supabase
        .from("client_shares")
        .select(
          "id, title, slug, client_name, client_email, allow_comments, allow_approvals, allow_download, expires_at, status, last_viewed_at, view_count, created_at",
        )
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });
      if (error) return jsonError(500, error.message);

      const ids = (shares ?? []).map((s: any) => s.id);
      let events: any[] = [];
      let items: any[] = [];
      if (ids.length) {
        const [ev, it] = await Promise.all([
          supabase
            .from("client_events")
            .select(
              "id, share_id, item_id, kind, body, actor_name, actor_email, actor_type, marketer_decision, marketer_read_at, client_read_at, created_at",
            )
            .in("share_id", ids)
            .order("created_at", { ascending: false })
            .limit(200),
          // Titles only, so the inbox can say which post a message is about.
          supabase.from("client_share_items").select("id, share_id, title").in("share_id", ids),
        ]);
        if (ev.error) return jsonError(500, ev.error.message);
        events = ev.data ?? [];
        items = it.data ?? [];
      }
      return Response.json({ shares: shares ?? [], events, items });
    }

    if (action === "revoke") {
      const { shareId } = RevokeSchema.parse(await request.json());
      const { data: share } = await supabase
        .from("client_shares")
        .select("workspace_id")
        .eq("id", shareId)
        .maybeSingle();
      const access = await checkWorkspaceMembership(
        { ok: true, userId, claims: {} as never, supabase },
        share?.workspace_id,
        { minRole: "editor" },
      );
      if (!access.ok) return access.response;
      const { error } = await supabase
        .from("client_shares")
        .update({ status: "revoked" })
        .eq("id", shareId);
      if (error) return jsonError(500, error.message);
      return Response.json({ ok: true });
    }

    // link: the share's current link (the same one the client already has).
    // rotate: a new link; the old one stops working. reactivate: re-open a
    // revoked share, keeping its link when it can be recovered.
    if (action === "reactivate" || action === "link" || action === "rotate") {
      const { shareId } = RevokeSchema.parse(await request.json());
      const { data: share } = await supabase
        .from("client_shares")
        .select("workspace_id, slug, token_hash, token_ciphertext")
        .eq("id", shareId)
        .maybeSingle();
      // RLS hides other workspaces' shares: not found, not "bad request".
      if (!share) return jsonError(404, "Share not found");
      const access = await checkWorkspaceMembership(
        { ok: true, userId, claims: {} as never, supabase },
        share?.workspace_id,
        { minRole: "editor" },
      );
      if (!access.ok) return access.response;
      const origin = new URL(request.url).origin;

      const existing =
        action === "rotate" ? null : openShareToken(share.token_ciphertext, share.token_hash);
      if (existing && action === "link") {
        return Response.json({
          ok: true,
          url: shareUrl(origin, share.slug, existing),
          rotated: false,
        });
      }
      const token = existing ?? makeShareToken();
      const { data: updated, error } = await supabase
        .from("client_shares")
        .update({
          token_hash: hashShareToken(token),
          token_ciphertext: sealShareToken(token),
          ...(action === "reactivate" ? { status: "active" } : {}),
        })
        .eq("id", shareId)
        .select("id");
      if (error) return jsonError(500, error.message);
      if (!updated?.length) return jsonError(403, "You can't change this share");
      return Response.json({
        ok: true,
        url: shareUrl(origin, share.slug, token),
        rotated: !existing,
      });
    }

    if (action === "reply") {
      const { shareId, body } = ReplySchema.parse(await request.json());
      const { data: share } = await supabase
        .from("client_shares")
        .select("workspace_id")
        .eq("id", shareId)
        .maybeSingle();
      const access = await checkWorkspaceMembership(
        { ok: true, userId, claims: {} as never, supabase },
        share?.workspace_id,
        { minRole: "editor" },
      );
      if (!access.ok) return access.response;
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", userId)
        .maybeSingle();
      const { error } = await supabase.from("client_events").insert({
        share_id: shareId,
        kind: "replied",
        body,
        actor_name: profile?.name ?? "Team",
        actor_type: "team",
        meta: {},
      });
      if (error) return jsonError(500, error.message);
      return Response.json({ ok: true });
    }

    if (action === "decide") {
      const { eventId, decision } = DecideSchema.parse(await request.json());
      const { data: target } = await supabase
        .from("client_events")
        .select("share_id, kind, item_id, actor_type, client_shares(workspace_id)")
        .eq("id", eventId)
        .maybeSingle();
      const targetWorkspace = (target as any)?.client_shares?.workspace_id;
      const access = await checkWorkspaceMembership(
        { ok: true, userId, claims: {} as never, supabase },
        targetWorkspace,
        { minRole: "editor" },
      );
      if (!access.ok) return access.response;

      // Accepting a client's approval approves the post they were shown — only
      // if it still says the same thing, and never moving it backwards. This is
      // decided before the event is marked, so a refusal leaves it waiting.
      let approveContentId: string | null = null;
      let content: "approved" | "already" | "none" = "none";
      if (
        decision === "accepted" &&
        (target as any)?.kind === "approved" &&
        (target as any)?.actor_type !== "team" &&
        (target as any)?.item_id
      ) {
        const { data: item } = await supabase
          .from("client_share_items")
          .select("ref_id, kind, snapshot")
          .eq("id", (target as any).item_id)
          .eq("share_id", (target as any).share_id)
          .maybeSingle();
        if (item && (item as any).kind === "content_item" && (item as any).ref_id) {
          const { data: row } = await supabase
            .from("content_items")
            .select("id, status, body")
            .eq("id", (item as any).ref_id)
            .eq("workspace_id", targetWorkspace)
            .maybeSingle();
          const verdict = approvalVerdict(
            row ? { status: String((row as any).status), body: (row as any).body } : null,
            (item as any).snapshot,
          );
          if (verdict === "changed") {
            return jsonError(
              409,
              "This post changed after your client saw it. Share it again to get a new approval.",
            );
          }
          if (verdict === "missing") return jsonError(409, "This post was deleted.");
          if (verdict === "approve") approveContentId = (item as any).ref_id;
          else content = "already";
        }
      }
      if (approveContentId) {
        const { data: approved, error: approveErr } = await supabase
          .from("content_items")
          .update({ status: "approved" })
          .eq("id", approveContentId)
          .eq("workspace_id", targetWorkspace)
          .in("status", ["draft", "pending"])
          .select("id");
        if (approveErr) return jsonError(500, "Couldn't approve the post");
        content = approved?.length ? "approved" : "already";
      }

      const { data: ev, error: evErr } = await supabase
        .from("client_events")
        .update({
          marketer_decision: decision,
          marketer_decided_at: new Date().toISOString(),
          marketer_decided_by: userId,
          marketer_read_at: new Date().toISOString(),
        })
        .eq("id", eventId)
        .select("id, share_id, item_id, kind, body")
        .single();
      if (evErr) return jsonError(500, evErr.message);
      return Response.json({ ok: true, event: ev, content });
    }

    // Default: create
    const body = CreateSchema.parse(await request.json());
    const access = await checkWorkspaceMembership(
      { ok: true, userId, claims: {} as never, supabase },
      body.workspaceId,
      { minRole: "editor" },
    );
    if (!access.ok) return access.response;
    const { requireBillingFeature } = await import("@/server/billing/feature.server");
    await requireBillingFeature({
      workspaceId: body.workspaceId,
      userId,
      role: access.role,
      feature: "client_portal",
      spending: true,
    });

    // Output guardrails before anything reaches a client portal (proposal D):
    // shared content is checked for personal data, unsubstantiated/medical/
    // financial claims, profanity and brand don'ts, and shared images are
    // moderated. Media safety blocks can never be acknowledged away.
    const review = await reviewShareItems(supabase, body.workspaceId, body.items);
    if (review.blocking.some((f) => f.rule.startsWith("image:"))) {
      return Response.json(
        {
          error: "Media safety review blocked sharing. Review /safety or request support review.",
          requiresAcknowledgement: false,
          findings: review.findings,
        },
        { status: 422 },
      );
    }
    if (review.blocking.length && !body.acknowledgeWarnings) {
      return Response.json(
        {
          error: "Review these issues before sharing",
          requiresAcknowledgement: true,
          findings: review.findings,
        },
        { status: 409 },
      );
    }

    // An experiment report is rendered from server rows at view time, so the
    // share only needs to point at an experiment of this workspace that has a result.
    const reportIds = body.items
      .filter((i) => i.kind === "experiment_report")
      .map((i) => i.refId)
      .filter((id): id is string => !!id);
    if (reportIds.length !== body.items.filter((i) => i.kind === "experiment_report").length) {
      return jsonError(400, "An experiment report needs an experiment");
    }
    if (reportIds.length) {
      const { isProofEngineEnabled } = await import("@/lib/feature-flags");
      if (!isProofEngineEnabled(body.workspaceId)) return jsonError(404, "Not found");
      const { data: exps } = await supabase
        .from("experiments")
        .select("id, verdict")
        .eq("workspace_id", body.workspaceId)
        .in("id", reportIds);
      if ((exps ?? []).filter((e: any) => e.verdict).length !== new Set(reportIds).size) {
        return jsonError(409, "Only experiments with a result can be shared");
      }
    }

    // A shared post is copied from the row itself, never from what the browser
    // sent: the client must see exactly what is stored, and an approval is
    // later checked against these words.
    const contentIds = [
      ...new Set(
        body.items
          .filter((i) => i.kind === "content_item")
          .map((i) => i.refId)
          .filter((id): id is string => !!id),
      ),
    ];
    if (body.items.some((i) => i.kind === "content_item" && !i.refId)) {
      return jsonError(400, "Pick a post to share");
    }
    const contentById = new Map<string, ShareContentRow & { title: string | null }>();
    if (contentIds.length) {
      const { data: contentRows, error: contentErr } = await supabase
        .from("content_items")
        .select("id, title, body, channel, kind, scheduled_at, hashtags, media_url, meta")
        .eq("workspace_id", body.workspaceId)
        .in("id", contentIds);
      if (contentErr) return jsonError(500, "Couldn't read the posts to share");
      for (const row of (contentRows ?? []) as any[]) contentById.set(row.id, row);
      if (contentById.size !== contentIds.length) {
        return jsonError(404, "One of these posts no longer exists. Refresh and try again.");
      }
    }

    const slug = makeSlug();
    const token = makeShareToken();
    const tokenHash = hashShareToken(token);
    const passwordHash = body.password ? await bcryptHash(body.password) : null;

    const { data: share, error: shareErr } = await supabase
      .from("client_shares")
      .insert({
        workspace_id: body.workspaceId,
        owner_id: userId,
        title: body.title,
        slug,
        token_hash: tokenHash,
        token_ciphertext: sealShareToken(token),
        client_name: body.clientName ?? null,
        client_email: body.clientEmail ?? null,
        password_hash: passwordHash,
        expires_at: body.expiresAt ?? null,
        allow_comments: body.allowComments,
        allow_approvals: body.allowApprovals,
        allow_download: body.allowDownload,
        branding: body.branding ?? {},
        status: "active",
      })
      .select("id, slug")
      .single();
    if (shareErr || !share) return jsonError(500, shareErr?.message ?? "create failed");

    const rows = body.items.map((it, i) => {
      const post = it.kind === "content_item" && it.refId ? contentById.get(it.refId) : undefined;
      return {
        share_id: (share as any).id,
        kind: it.kind,
        ref_id: it.refId ?? null,
        title: post ? contentTitle(post) : (it.title ?? null),
        description: post ? (post.body ?? "").slice(0, 200) : (it.description ?? null),
        position: i,
        // Never trust a stored snapshot for a report: it is built on view.
        snapshot: post
          ? contentSnapshot(post, body.workspaceId)
          : it.kind === "experiment_report"
            ? {}
            : (it.snapshot ?? {}),
        visible: true,
      };
    });
    const { error: itemsErr } = await supabase.from("client_share_items").insert(rows);
    if (itemsErr) {
      // A link with nothing in it is worse than no link.
      await supabase
        .from("client_shares")
        .delete()
        .eq("id", (share as any).id);
      return jsonError(500, "Couldn't create the link. Try again.");
    }

    return Response.json({
      id: (share as any).id,
      slug,
      token,
      url: shareUrl(new URL(request.url).origin, slug, token),
    });
  },
});
