import { defineAdminRoute } from "@/server/admin/route";
import { getFinanceOverview } from "@/server/admin/finance.server";

export const dynamic = "force-dynamic";

// Revenue figures from Stripe and the billing records.
export const GET = defineAdminRoute({
  name: "admin.finance.overview",
  permission: "revenue.read",
  handler: () => getFinanceOverview(),
});
