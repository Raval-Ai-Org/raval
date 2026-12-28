import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { jsonError } from "@/server/api-auth";
import { defineRoute } from "@/server/route";
import { CONTENT_USES } from "@/lib/content-uses";

export const dynamic = "force-dynamic";

/** A person downloaded or copied a finished post (content_uses; free, counted once). */
export const POST = defineRoute({
  name: "content/uses",
  auth: "workspace",
  rateLimit: "upload",
  body: z.object({
    workspaceId: z.string().uuid(),
    contentItemId: z.string().uuid(),
    kind: z.enum(CONTENT_USES),
  }),
  workspaceId: ({ body }) => body.workspaceId,
  handler: async ({ body, workspaceId, supabase }) => {
    // Read with the person's own client, so only a post they can see counts.
    const { data: item } = await supabase
      .from("content_items")
      .select("id")
      .eq("id", body.contentItemId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (!item) return jsonError(404, "This post was not found");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as SupabaseClient)
      .from("content_uses")
      .upsert(
        { workspace_id: workspaceId, content_item_id: item.id, kind: body.kind },
        { onConflict: "content_item_id,kind", ignoreDuplicates: true },
      );
    if (error) console.warn("[content] use not counted", error.message);
    return Response.json({ ok: !error });
  },
});
