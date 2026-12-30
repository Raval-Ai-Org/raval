import { z } from "zod";
import { after } from "next/server";
import { jsonError } from "@/server/api-auth";
import { defineRoute } from "@/server/route";
import { assertPublicUrl } from "@/server/safe-fetch";
import { normalizeUrl } from "@/lib/crawl/html";
import { runBrandExtraction } from "@/lib/brand-extract.server";
import type { BrandExtractEvent, BrandExtractResult } from "@/lib/brand-extract-events";
import { normalizeDomain } from "@/lib/workspace/domain";
import { userSafeMessage } from "@/lib/user-errors";
import { paidTargetForUserRoute } from "@/server/billing/accounts.server";
import { beginDeferredMetered } from "@/server/billing/metered.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getEntitlements } from "@/server/billing/entitlements.server";
import { billingSchemaReady } from "@/server/billing/schema.server";
import { creditsFor, hasActivePlan } from "@/lib/billing/catalog";
import {
  BrandFrozenError,
  SpendNotAllowedError,
  UpgradeRequiredError,
} from "@/server/billing/errors";

export const dynamic = "force-dynamic";

const SCAN_FAILED = "We couldn't finish reading your site. Please try again.";

const BodySchema = z.object({
  url: z.string().min(1).max(2000),
});

// Streams NDJSON events ({type: "progress" | "error" | "result"}) while the
// pipeline in src/lib/brand-extract.server.ts crawls and analyses the site.
export const POST = defineRoute({
  name: "brand-extract",
  auth: "user",
  body: BodySchema,
  // Multi-page crawl + Claude extraction — expensive and slow.
  rateLimit: "audit",
  handler: async ({ body, request, userId, attributedWorkspaceId, supabase }) => {
    let safeUrl: URL;
    try {
      safeUrl = assertPublicUrl(normalizeUrl(body.url));
    } catch {
      return jsonError(400, "URL is not allowed");
    }

    const target = await paidTargetForUserRoute({
      attributedWorkspaceId,
      userId,
      supabase: supabase as unknown as SupabaseClient,
    });
    const entitlements = await getEntitlements({ ...target, userId });
    if (entitlements.enforcement === "on") {
      if (entitlements.frozen) throw new BrandFrozenError();
      if (entitlements.role === "viewer") throw new SpendNotAllowedError();
      // The first scan of a site is included in a plan, not free to anyone
      // signed in: with no plan, every new domain would be a free model run.
      // Billing staff pass the plan gate without a plan, so their scan runs too.
      const { hasBillingAdminAccess } = await import("@/server/billing/admin.server");
      if (!hasActivePlan(entitlements.entitledPlan) && !(await hasBillingAdminAccess(userId))) {
        throw new UpgradeRequiredError({
          feature: "studio",
          requiredPlan: "starter",
          currentPlan: entitlements.entitledPlan,
        });
      }
    }
    const domain = normalizeDomain(safeUrl.hostname);
    if (!domain) return jsonError(400, "Invalid website domain");
    const marker = new Date().toISOString();
    const { error: allowanceError } = !(await billingSchemaReady())
      ? { error: null }
      : await supabaseAdmin.from("brand_scan_allowances" as never).insert({
          account_id: entitlements.accountId,
          normalized_domain: domain,
          kind: "brand_dna",
          used_at: marker,
        } as never);
    if (allowanceError && allowanceError.code !== "23505") {
      throw new Error("Could not check the free Brand DNA scan.");
    }
    const free = !allowanceError;
    let charge: Awaited<ReturnType<typeof beginDeferredMetered>> | undefined;
    if (!free) {
      charge = await beginDeferredMetered({
        workspaceId: target.workspaceId,
        userId,
        role: target.role,
        actionName: "brand_dna_rescan",
        meter: "credits",
        amount: creditsFor("brand_dna_rescan"),
        idempotencyKey: request.headers.get("Idempotency-Key") ?? crypto.randomUUID(),
        route: "brand-extract",
      });
    }

    const releaseScan = async () => {
      await charge?.release();
      if (!free) return;
      await supabaseAdmin
        .from("brand_scan_allowances" as never)
        .delete()
        .eq("account_id", entitlements.accountId)
        .eq("normalized_domain", domain)
        .eq("kind", "brand_dna")
        .eq("used_at", marker);
    };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let finalEvent: Extract<BrandExtractEvent, { type: "result" }> | null = null;
        await runBrandExtraction(safeUrl, (event) => {
          if (event.type === "result") {
            finalEvent = event;
            return;
          }
          // A stream skips the route's error filter, so failures are made safe here.
          const safe =
            event.type === "error"
              ? { ...event, error: userSafeMessage(event.error, SCAN_FAILED) }
              : event;
          try {
            controller.enqueue(encoder.encode(JSON.stringify(safe) + "\n"));
          } catch {
            // Client disconnected; the pipeline finishes and is discarded.
          }
        });
        try {
          if (finalEvent) {
            const result = (finalEvent as { data: BrandExtractResult }).data;
            try {
              // A profile made without the AI step costs nothing, and the
              // included first scan is still there for the next try.
              if (result.limited) await releaseScan();
              else await charge?.capture();
            } catch {
              console.error("[billing] Brand DNA capture failed");
              try {
                controller.enqueue(
                  encoder.encode(
                    JSON.stringify({
                      type: "error",
                      stage: "billing",
                      code: "billing_capture_failed",
                      error: "Could not complete billing. Please contact support.",
                    }) + "\n",
                  ),
                );
              } catch {
                // The client disconnected; billing remains open for recovery.
              }
              return;
            }
            try {
              controller.enqueue(encoder.encode(JSON.stringify(finalEvent) + "\n"));
            } catch {
              // Provider work finished; capture remains valid after disconnect.
            }
            // A site that refuses readers has no screenshots worth learning from.
            if (target.workspaceId && target.role !== "viewer" && !result.siteUnreadable) {
              const workspaceId = target.workspaceId;
              after(async () => {
                try {
                  // The included first style read (ADR-0048): learns the look
                  // from the site's screenshots and artwork, and uses it by
                  // itself when the brand has no look of its own.
                  const { startIncludedSiteRead } =
                    await import("@/server/brand-visuals/service.server");
                  const job = await startIncludedSiteRead(
                    { workspaceId, userId, role: target.role },
                    safeUrl.href,
                  );
                  if (!job) return;
                  const { advanceVisualCapture } =
                    await import("@/server/brand-visuals/worker.server");
                  await advanceVisualCapture(job.id, workspaceId);
                } catch (error) {
                  console.warn(
                    "[brand-extract] visual capture could not start",
                    error instanceof Error ? error.message : error,
                  );
                }
              });
            }
          } else {
            await releaseScan();
          }
        } finally {
          try {
            controller.close();
          } catch {
            // The client disconnected after the job completed.
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  },
});
