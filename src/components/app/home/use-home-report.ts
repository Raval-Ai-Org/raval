"use client";

// Home's stored results: the same free read as Analytics → Overview, always
// the last 28 days, sharing its cache key. Reads rows only; nothing is
// fetched from a provider or paid for.
import { useQuery } from "@tanstack/react-query";
import { getAnalyticsReport } from "@/lib/analytics.functions";
import type { OverviewReport } from "@/lib/analytics/types";
import { useServerFn } from "@/lib/use-server-fn";
import { analyticsKeys, useAnalyticsInvalidation } from "../analytics/hooks";

export function useHomeReport(workspaceId: string, enabled: boolean) {
  useAnalyticsInvalidation();
  const fetcher = useServerFn(getAnalyticsReport);
  return useQuery<OverviewReport>({
    queryKey: analyticsKeys.report(workspaceId, "overview", "28d"),
    enabled,
    queryFn: async () => {
      const res = await fetcher({
        data: { workspaceId, section: "overview", range: { preset: "28d" } },
      });
      return res.report as OverviewReport;
    },
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
