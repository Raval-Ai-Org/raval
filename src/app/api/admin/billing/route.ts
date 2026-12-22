import { z } from "zod";
import { UNITS_PER_CREDIT } from "@/lib/billing/catalog";
import { adjustBalance, getBillingHealth } from "@/server/admin/billing-desk.server";
import { defineAdminRoute } from "@/server/admin/route";
import { USER_CREDIT_GIFT_MAX } from "@/server/admin/user-grants.server";

export const dynamic = "force-dynamic";

/** One adjustment never moves more than this: whole credits as units, or messages. */
const MAX_UNITS = USER_CREDIT_GIFT_MAX * UNITS_PER_CREDIT;

const Common = {
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  amount: z.number().int().positive().max(MAX_UNITS),
  reason: z.string().trim().min(20).max(200),
};
// Only what the current plans sell can be given: video units and creation
// points are old balances that only spend down (pricing v4).
const Adjustment = z.discriminatedUnion("operation", [
  z.object({
    ...Common,
    operation: z.literal("grant"),
    meter: z.enum(["credits", "pro_messages", "flash_messages"]),
  }),
  z.object({ ...Common, operation: z.literal("clawback"), grantId: z.string().uuid() }),
]);

export const GET = defineAdminRoute({
  name: "admin.billing.health",
  permission: "billing.read",
  handler: () => getBillingHealth(),
});

export const POST = defineAdminRoute({
  name: "admin.billing.adjust",
  permission: "billing.manage",
  stepUp: true,
  body: Adjustment,
  handler: ({ body, admin, audit }) =>
    adjustBalance({ actorId: admin.userId, actorRole: admin.role, audit }, body),
});
