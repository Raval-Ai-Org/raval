import { z } from "zod";
import { setEnforcement } from "@/server/admin/billing-desk.server";
import { defineAdminRoute } from "@/server/admin/route";

export const dynamic = "force-dynamic";

const Body = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  mode: z.enum(["off", "shadow", "on"]).nullable(),
  reason: z.string().trim().min(20).max(300),
});

// Turning limits off gives an account free use of everything, so this is a
// "danger" route: a fresh second factor and the slowest rate limit.
export const POST = defineAdminRoute({
  name: "admin.billing.enforcement",
  permission: "billing.manage",
  danger: true,
  body: Body,
  handler: ({ body, admin, audit }) =>
    setEnforcement({ actorId: admin.userId, actorRole: admin.role, audit }, body),
});
