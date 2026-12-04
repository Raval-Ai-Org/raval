import { z } from "zod";
import { defineAdminRoute } from "@/server/admin/route";
import { getQuality } from "@/server/admin/quality.server";

export const dynamic = "force-dynamic";

const Query = z.object({ days: z.coerce.number().int().min(1).max(180).default(14) });

/** Picture quality: the bad rate by format, language, script and market (Round 10). */
export const GET = defineAdminRoute({
  name: "admin.quality",
  permission: "usage.read",
  query: Query,
  handler: ({ query }) => getQuality(query.days),
});
