// Billing desk: find an account and read everything about it.
import { z } from "zod";
import { getBillingAccount, listBillingAccounts } from "@/server/admin/billing-desk.server";
import { defineAdminRoute } from "@/server/admin/route";

export const dynamic = "force-dynamic";

export const GET = defineAdminRoute({
  name: "admin.billing.accounts",
  permission: "billing.read",
  query: z.object({ q: z.string().trim().max(120).optional(), id: z.string().uuid().optional() }),
  handler: async ({ query, can }) => {
    const pii = can("users.pii.read");
    return query.id
      ? { account: await getBillingAccount(query.id, pii) }
      : listBillingAccounts(query.q ?? "", pii);
  },
});
