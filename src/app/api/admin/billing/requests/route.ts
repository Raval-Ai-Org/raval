// Billing desk: the "Upgrade now" request queue.
import { z } from "zod";
import { listPurchaseRequests } from "@/server/admin/billing-desk.server";
import { defineAdminRoute } from "@/server/admin/route";

export const dynamic = "force-dynamic";

export const GET = defineAdminRoute({
  name: "admin.billing.requests",
  permission: "billing.read",
  query: z.object({
    status: z.enum(["pending", "approved", "declined", "canceled", "all"]).default("pending"),
  }),
  handler: ({ query, can }) => listPurchaseRequests(query.status, can("users.pii.read")),
});
