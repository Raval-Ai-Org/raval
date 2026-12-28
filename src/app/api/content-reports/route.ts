// A person reports something the AI made. It goes to Mellox's support inbox;
// the workspace's audit trail keeps who reported what, without the content.
import { z } from "zod";
import {
  REPORT_EXCERPT_MAX,
  REPORT_NOTE_MAX,
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/content-report";
import { recordAudit } from "@/server/audit.server";
import { HttpError } from "@/server/http-error";
import { sendEmail } from "@/server/notify/email.server";
import { defineRoute } from "@/server/route";

export const dynamic = "force-dynamic";

export const POST = defineRoute({
  name: "content-reports.create",
  auth: "workspace",
  // Anyone who can see it can report it.
  workspaceId: ({ body }) => body.workspaceId,
  rateLimit: "billing-request",
  body: z.object({
    workspaceId: z.string().uuid(),
    kind: z.enum(["studio", "chat"]),
    reference: z.string().max(100).optional(),
    reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]]),
    note: z.string().max(REPORT_NOTE_MAX).optional(),
    excerpt: z.string().max(REPORT_EXCERPT_MAX).optional(),
  }),
  handler: async ({ body, userId, workspaceId }) => {
    const sent = await sendEmail({
      to: process.env.CONTENT_REPORT_EMAIL?.trim() || "support@mellox.ai",
      subject: `AI content report: ${REPORT_REASONS[body.reason]}`,
      text: [
        `Kind: ${body.kind}\nReference: ${body.reference ?? "none"}\nWorkspace: ${workspaceId}\nReported by: ${userId}`,
        `Note: ${body.note?.trim() || "none"}`,
        `What it said:\n${body.excerpt?.trim() || "(a picture or video; see the reference)"}`,
      ].join("\n\n"),
    });
    if (!sent) {
      throw new HttpError(503, "The report wasn't sent. Please email support@mellox.ai.");
    }
    await recordAudit({
      workspaceId,
      userId,
      action: "content.reported",
      entity: body.kind,
      payload: { reference: body.reference ?? null, reason: body.reason },
    });
    return { sent: true };
  },
});
