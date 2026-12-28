// Delete my account: a person's own click, for good (both app stores require
// it inside the app, ADR-0054). In order: stop the plan so nothing is charged
// again, delete every brand they own through the one workspace delete, then
// the sign-in itself. Each step can be repeated, so a failure part-way is
// finished by pressing the button again.
//
// Kept on purpose: the billing ledger (an account id and amounts, no name or
// email), which must be kept by law. Brands they were only a member of stay
// with their owner.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { DELETE_ACCOUNT_WORD, type AccountDeletionPreview } from "@/lib/account/delete";
import { HttpError } from "@/server/http-error";

export type DeleteAccountDeps = {
  db: SupabaseClient;
  isStaff: (userId: string) => Promise<boolean>;
  /** Ends the subscription today. True when there was one. */
  endPlan: (userId: string) => Promise<boolean>;
  hasPlan: (userId: string) => Promise<boolean>;
  deleteWorkspace: (workspaceId: string, userId: string) => Promise<unknown>;
  /** Ends Apple's side of the sign-in; never throws. */
  revokeApple: (code: string) => Promise<unknown>;
};

export function defaultDeps(): DeleteAccountDeps {
  return {
    db: supabaseAdmin as unknown as SupabaseClient,
    isStaff: async (userId) => {
      const { resolveAdmin } = await import("@/server/admin/access.server");
      return Boolean(await resolveAdmin(userId));
    },
    endPlan: async (userId) => {
      const { endAccountPlanNow } = await import("@/server/billing/stripe-account.server");
      return endAccountPlanNow(userId);
    },
    hasPlan: async (userId) => {
      const { accountForUser } = await import("@/server/billing/accounts.server");
      return Boolean((await accountForUser(userId)).provider_subscription_id);
    },
    deleteWorkspace: async (workspaceId, userId) => {
      const { deleteWorkspace } = await import("@/server/workspaces/service.server");
      return deleteWorkspace({ workspaceId, userId, confirmation: "CONFIRM" });
    },
    revokeApple: async (code) => {
      const { revokeApple } = await import("@/server/account/apple-revoke.server");
      return revokeApple(code);
    },
  };
}

async function ownedBrands(db: SupabaseClient, userId: string) {
  const { data, error } = await db
    .from("workspaces")
    .select("id, name")
    .eq("owner_id", userId)
    .order("created_at");
  if (error) throw new HttpError(503, "Couldn't read your brands. Try again.");
  return (data ?? []) as Array<{ id: string; name: string | null }>;
}

export async function previewAccountDeletion(
  userId: string,
  deps: DeleteAccountDeps = defaultDeps(),
): Promise<AccountDeletionPreview> {
  const [brands, hasPlan, staff] = await Promise.all([
    ownedBrands(deps.db, userId),
    deps.hasPlan(userId),
    deps.isStaff(userId),
  ]);
  return { brands: brands.map((brand) => brand.name || "Untitled brand"), hasPlan, staff };
}

export async function deleteAccount(
  args: { userId: string; confirmation: string; appleCode?: string },
  deps: DeleteAccountDeps = defaultDeps(),
): Promise<{ deleted: true }> {
  if (args.confirmation !== DELETE_ACCOUNT_WORD) {
    throw new HttpError(400, `Type ${DELETE_ACCOUNT_WORD} to delete your account`);
  }
  // Staff access is audited and has a last-super-admin rule; it ends in the console.
  if (await deps.isStaff(args.userId)) {
    throw new HttpError(409, "Remove this account's staff access in the admin console first.");
  }
  // First and never skipped: a person must not be charged for a deleted account.
  await deps.endPlan(args.userId);
  // Before the brands: the code lasts five minutes, and brands can take longer.
  if (args.appleCode) await deps.revokeApple(args.appleCode);
  for (const brand of await ownedBrands(deps.db, args.userId)) {
    await deps.deleteWorkspace(brand.id, args.userId);
  }
  const { error } = await deps.db.auth.admin.deleteUser(args.userId);
  if (error && error.status !== 404) {
    console.error("[account] sign-in not deleted", args.userId, error.message);
    throw new HttpError(500, "Your brands are deleted, but your sign-in isn't yet. Try again.");
  }
  return { deleted: true };
}
