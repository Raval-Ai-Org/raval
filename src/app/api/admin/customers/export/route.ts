import { z } from "zod";
import { CUSTOMER_VIEW_IDS } from "@/lib/admin/customers";
import { exportCustomers } from "@/server/admin/export.server";
import { defineAdminRoute } from "@/server/admin/route";

export const dynamic = "force-dynamic";

const Body = z.object({
  plan: z.string().trim().max(40).default("all"),
  view: z.enum(CUSTOMER_VIEW_IDS).default("all"),
  search: z.string().trim().max(120).default(""),
  reason: z.string().trim().min(10).max(300),
});

// Copies the customer list out of the console: its own permission, a written
// reason, a fresh second factor and an audit row. The file is built here, never
// in the browser, so it can't leave without a trace.
export const POST = defineAdminRoute({
  name: "admin.customers.export",
  permission: "data.export",
  danger: true,
  body: Body,
  handler: ({ body, admin, audit, can }) => {
    const { reason, ...filter } = body;
    return exportCustomers(
      { actorId: admin.userId, actorRole: admin.role, audit },
      filter,
      reason,
      can("users.pii.read"),
    );
  },
});
