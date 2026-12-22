// Billing desk: activate a plan or pack that was paid offline, end a manual
// plan, or decline a request. Every write is keyed by an operation id generated
// when the admin opens the form, so a double click is a replay. Each one is
// written to the admin audit log, and activations also to
// billing_manual_activations (append-only).
import { z } from "zod";
import { runDeskAction } from "@/server/admin/billing-desk.server";
import { defineAdminRoute } from "@/server/admin/route";

export const dynamic = "force-dynamic";

const reason = z.string().trim().min(3).max(500);
const Body = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("activate_plan"),
    operationId: z.string().uuid(),
    accountId: z.string().uuid(),
    plan: z.enum(["starter", "growth", "agency", "scale"]),
    interval: z.enum(["month", "year"]),
    months: z.number().int().min(1).max(36),
    reason,
    reference: z.string().trim().max(200).optional(),
    requestId: z.string().uuid().optional(),
  }),
  z.object({
    op: z.literal("grant_pack"),
    operationId: z.string().uuid(),
    accountId: z.string().uuid(),
    kind: z.enum(["credit_pack", "video_pack"]),
    key: z.string().min(1).max(50),
    reason,
    reference: z.string().trim().max(200).optional(),
    requestId: z.string().uuid().optional(),
  }),
  z.object({
    op: z.literal("end_plan"),
    operationId: z.string().uuid(),
    accountId: z.string().uuid(),
    reason,
  }),
  z.object({
    op: z.literal("decline_request"),
    requestId: z.string().uuid(),
    note: z.string().trim().max(500).optional(),
  }),
]);

export const POST = defineAdminRoute({
  name: "admin.billing.manage",
  permission: "billing.manage",
  stepUp: true,
  body: Body,
  handler: ({ body, admin, audit }) =>
    runDeskAction({ actorId: admin.userId, actorRole: admin.role, audit }, body),
});
