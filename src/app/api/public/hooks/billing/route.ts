import { defineCronRoute } from "@/server/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export const POST = defineCronRoute({
  job: "billing",
  expectedIntervalSeconds: 300,
  handler: async () => {
    const { issueDueGrants } = await import("@/server/billing/grants.server");
    const { replayFailedBillingEvents } = await import("@/server/billing/stripe-account.server");
    const { reconcilePendingBillingCapacity } = await import("@/server/billing/capacity.server");
    const { advanceStudioBillingJobs, recoverStaleStudioJobs } =
      await import("@/server/billing/studio-async.server");
    const { settleTerminalUgcBilling } = await import("@/server/billing/ugc-async.server");
    const { settleOpenAsyncCharges } = await import("@/server/billing/async-charges.server");
    const { notifyEndingComps, rewardReferrals } =
      await import("@/server/billing/lifecycle.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Each step runs even when an earlier one failed; the job still reports
    // the failure at the end, so its heartbeat goes red.
    const failures: string[] = [];
    const step = async <T>(name: string, run: () => Promise<T>): Promise<T | null> => {
      try {
        return await run();
      } catch (cause) {
        console.error(`[billing] ${name} failed`, cause);
        failures.push(name);
        return null;
      }
    };
    // Rollover runs inside issueDueGrants before old grants expire.
    const grants = await step("monthly grants", () => issueDueGrants());
    if (grants?.failed) failures.push(`monthly grants for ${grants.failed} account(s)`);
    const stripeReplay = await step("Stripe replay", () => replayFailedBillingEvents());
    const capacity = await step("capacity check", () => reconcilePendingBillingCapacity());
    const recoveredStudio = await step("Studio recovery", () => recoverStaleStudioJobs());
    if (recoveredStudio?.failed)
      failures.push(`Studio recovery for ${recoveredStudio.failed} job(s)`);
    const studio = await step("Studio settlement", () => advanceStudioBillingJobs());
    const ugc = await step("UGC settlement", () => settleTerminalUgcBilling());
    // Background jobs settle before the expiry sweep, so a finished job is
    // charged rather than released.
    const background = await step("background settlement", () => settleOpenAsyncCharges());
    // People chores never block the money work above.
    const endingPlans = await notifyEndingComps().catch((cause) => {
      console.error("[billing] ending-plan notices failed", cause);
      return 0;
    });
    const referrals = await rewardReferrals().catch((cause) => {
      console.error("[billing] referral rewards failed", cause);
      return 0;
    });
    const { warnCreationCosts } = await import("@/server/billing/creation-cost.server");
    const creationCostWarnings = await warnCreationCosts().catch((cause) => {
      console.error("[billing] provider-cost monitoring unavailable", cause);
      return null;
    });
    // An account whose month failed still has its rollover to come: expiring now
    // would take those credits. An expired grant can't be spent meanwhile.
    const expired =
      grants && !grants.failed
        ? await step("grant expiry", async () => {
            const { data, error } = await supabaseAdmin.rpc("meter_expire_due" as never);
            if (error) throw new Error("Could not expire billing grants.");
            return data;
          })
        : null;
    // Finished work that couldn't be settled keeps its hold until the next run.
    const releasedHolds =
      studio && ugc && background !== null
        ? await step("expired hold release", async () => {
            const { data, error } = await supabaseAdmin.rpc("meter_release_expired_holds" as never);
            if (error) throw new Error("Could not release expired billing holds.");
            return data;
          })
        : null;
    await step("shadow event purge", async () => {
      const cutoff = new Date(Date.now() - 60 * 86_400_000).toISOString();
      const { error } = await supabaseAdmin
        .from("billing_shadow_events" as never)
        .delete()
        .lt("created_at", cutoff);
      if (error) throw new Error("Could not purge old billing shadow events.");
    });
    if (failures.length) throw new Error(`Billing steps failed: ${failures.join("; ")}`);
    return {
      ...grants,
      stripeReplay,
      capacity,
      studio,
      recoveredStudio: recoveredStudio?.recovered ?? 0,
      ugc,
      background,
      endingPlans,
      referrals,
      creationCostWarnings,
      expired,
      releasedHolds,
    };
  },
});
