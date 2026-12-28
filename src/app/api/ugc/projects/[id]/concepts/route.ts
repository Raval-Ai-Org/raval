// POST /api/ugc/projects/:id/concepts — generate grounded ad concepts for the
// project's product and brief, or rewrite the current script.
import { GenerateConceptsBody } from "@/lib/ugc/schemas";
import { WRITING_PAUSED } from "@/server/ai/image-funds.server";
import { textFundsOut } from "@/server/ai/provider-funds.server";
import { HttpError } from "@/server/http-error";
import { defineRoute } from "@/server/route";
import { runMetered } from "@/server/billing/metered.server";
import { generateConcepts, rewriteScript } from "@/server/ugc/concepts.server";
import { assertUgcEnabled, idAfter } from "@/server/ugc/route-helpers";
import {
  getProjectView,
  projectContext,
  recentCreatorWork,
  saveConcepts,
  updateProject,
} from "@/server/ugc/service.server";

export const dynamic = "force-dynamic";
export const maxDuration = 240;

export const POST = defineRoute({
  name: "ugc/projects:concepts",
  auth: "workspace",
  minRole: "editor",
  body: GenerateConceptsBody,
  workspaceId: ({ body }) => body.workspaceId,
  rateLimit: "ugc-draft",
  handler: async ({ request, body, workspaceId, userId, role, supabase }) => {
    assertUgcEnabled(workspaceId);
    const id = idAfter(request, "projects");
    const ctx = await projectContext(supabase, workspaceId, id);
    if (!ctx.product.name) throw new HttpError(400, "Add the product first.");
    // No provider can pay for writing: say so before anything is charged.
    if (await textFundsOut()) throw new HttpError(503, WRITING_PAUSED);
    const conceptCtx = {
      product: ctx.product,
      brief: ctx.brief,
      brand: ctx.brand,
      workspace: ctx.workspace,
      durationSec: body.durationSec ?? ctx.brief.durationSec ?? 10,
      styleText: ctx.styleText || undefined,
      memoryText: ctx.memoryText || undefined,
      planText: ctx.planText || undefined,
      // Openings and variants this brand already used, so new ideas never repeat them.
      recent: await recentCreatorWork(supabase, workspaceId),
      seed: `${id}:${crypto.randomUUID()}`,
    };
    const metered = await runMetered(
      {
        workspaceId,
        userId,
        role,
        action: "ugc_concepts",
        idempotencyKey: request.headers.get("Idempotency-Key") ?? crypto.randomUUID(),
        route: "ugc/projects:concepts",
      },
      async () => {
        if (body.mode === "rewrite") {
          if (!ctx.script) throw new HttpError(400, "Pick a concept before rewriting its script.");
          if (!body.instruction?.trim())
            throw new HttpError(400, "Say how the script should change.");
          const { script, warnings } = await rewriteScript(
            conceptCtx,
            ctx.script,
            body.instruction,
          );
          const project = await updateProject(supabase, workspaceId, id, { script });
          return { project, warnings };
        }
        const concepts = await generateConcepts(conceptCtx);
        await saveConcepts(supabase, workspaceId, id, concepts, ctx.brand);
        return {
          project: await getProjectView(supabase, workspaceId, id),
          // What the repair pass couldn't fix in the script the composer opens.
          warnings: concepts[0]?.warnings ?? [],
        };
      },
    );
    return Response.json(
      metered.result,
      metered.balance === null
        ? undefined
        : {
            headers: { "X-Billing-Balance": String(metered.balance) },
          },
    );
  },
});
