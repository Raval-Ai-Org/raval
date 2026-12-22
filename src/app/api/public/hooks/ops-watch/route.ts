// POST /api/public/hooks/ops-watch — pg_cron (every 5 min): alert on missed
// scheduler runs, AI spend anomalies, truncation spikes, webhook rejection
// spikes and low AI balances; prune operational logs. Auth + heartbeat from defineCronRoute.
import { defineCronRoute } from "@/server/cron";

export const dynamic = "force-dynamic";

export const POST = defineCronRoute({
  job: "ops-watch",
  expectedIntervalSeconds: 300,
  handler: async () => {
    const [{ supabaseAdmin }, { runOpsWatch }, { sendAlert }, { fundsProblems }] =
      await Promise.all([
        import("@/integrations/supabase/client.server"),
        import("@/server/observability/ops-watch"),
        import("@/server/observability/alerts"),
        import("@/server/ai/provider-funds.server"),
      ]);
    return runOpsWatch({ db: supabaseAdmin, alert: sendAlert, funds: fundsProblems });
  },
});
