// POST /api/geo/scans — start an AI Visibility scan.
//   mode "quick": the homepage, scored inline (the response carries the result)
//   mode "full":  a site crawl up to the plan's page cap, continued in the
//                 background; poll GET /api/geo/scans/:id for progress
import { z } from "zod";
import { jsonError } from "@/server/api-auth";
import { defineRoute } from "@/server/route";
import {
  createScan,
  driveScan,
  GeoScanConflictError,
  kickScan,
  loadScanView,
} from "@/server/geo/service.server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BodySchema = z.object({
  workspaceId: z.string().uuid(),
  url: z.string().trim().min(1).max(2000),
  mode: z.enum(["quick", "full"]).default("full"),
  // Never "rescan" from a request: that trigger is not counted against the
  // plan's monthly scans (re-checks after a fix are started on the server).
  trigger: z.enum(["manual", "chat"]).default("manual"),
  probes: z.boolean().optional(),
  idempotencyKey: z.string().min(8).max(100).optional(),
});

export const POST = defineRoute({
  name: "geo/scans:create",
  auth: "workspace",
  minRole: "editor",
  body: BodySchema,
  workspaceId: ({ body }) => body.workspaceId,
  // A quick check fetches a handful of URLs; a site scan fetches hundreds.
  rateLimit: ({ body }) => ({ tier: body.mode === "quick" ? "audit" : "geo-scan" }),
  handler: async ({ body, workspaceId, userId, role, supabase }) => {
    // Full site scans count toward the plan's monthly scans; quick checks are
    // always free.
    if (body.mode === "full") {
      const { requireWithinLimit } = await import("@/server/billing/guards.server");
      await requireWithinLimit({ workspaceId, userId, role, limit: "scans" });
    }
    let scanId: string;
    let mode: "quick" | "full" | "targeted";
    try {
      const scan = await createScan({
        workspaceId,
        userId,
        url: body.url,
        mode: body.mode,
        trigger: body.trigger,
        probes: body.probes,
        idempotencyKey: body.idempotencyKey,
      });
      scanId = scan.id;
      mode = scan.mode;
    } catch (error) {
      if (error instanceof GeoScanConflictError) {
        return Response.json(
          { error: error.message, activeScanId: error.activeScanId },
          { status: 409 },
        );
      }
      if (error instanceof TypeError) return jsonError(400, "That URL is not valid.");
      throw error;
    }

    if (mode === "quick") await driveScan(scanId, { budgetMs: 45_000 });
    else kickScan(scanId);

    const scan = await loadScanView(supabase, workspaceId, scanId, { resume: mode === "quick" });
    return Response.json({ scan }, { status: 201 });
  },
});
