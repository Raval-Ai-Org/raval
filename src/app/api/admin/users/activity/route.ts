import { z } from "zod";
import { defineAdminRoute } from "@/server/admin/route";
import { getUserActivity } from "@/server/admin/growth.server";

export const dynamic = "force-dynamic";

// What one person did, from stored rows. Titles of their own pieces are only
// sent to a role that may see personal details.
export const GET = defineAdminRoute({
  name: "admin.users.activity",
  permission: "users.read",
  query: z.object({
    id: z.string().uuid(),
    days: z.coerce.number().int().min(7).max(90).default(30),
  }),
  handler: ({ query, can }) => getUserActivity(query.id, query.days, can("users.pii.read")),
});
