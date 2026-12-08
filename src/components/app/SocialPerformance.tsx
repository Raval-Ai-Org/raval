"use client";

// SocialPerformance — delivery of what Mellox sent, for Analytics › Content:
// published, failed (and why) and accounts to reconnect. Likes, views and top
// posts live in the Social tab, from one source, so numbers never disagree.
import { useQuery } from "@tanstack/react-query";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { emitAppEvent } from "@/lib/app-events";
import { DISTRIBUTION_PLATFORMS, isDistributionPlatform } from "@/lib/distribution-platforms";
import { getSocialAnalytics, type SocialAnalytics } from "@/lib/sdr.functions";

function PlatformName({ platform }: { platform: string }) {
  const meta = isDistributionPlatform(platform) ? DISTRIBUTION_PLATFORMS[platform] : null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {meta ? (
        <span style={{ color: meta.tint }} className="grid shrink-0 place-items-center">
          <BrandLogo name={meta.logo} brand size={13} />
        </span>
      ) : null}
      <span className="truncate">{meta?.label ?? platform}</span>
    </span>
  );
}

function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SocialPerformance({
  workspaceId,
  days,
}: {
  workspaceId: string | null;
  days: number;
}) {
  const query = useQuery({
    queryKey: ["social-analytics", workspaceId, days],
    queryFn: () => getSocialAnalytics(workspaceId as string, days),
    enabled: Boolean(workspaceId),
    staleTime: 60_000,
  });

  if (!workspaceId) return null;

  if (query.isLoading) {
    return (
      <Card title="Sent from Mellox" subtitle="Loading…">
        <div className="grid grid-cols-2 gap-3" aria-label="Loading deliveries">
          {[0, 1].map((i) => (
            <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-secondary/60" />
          ))}
        </div>
      </Card>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Card title="Sent from Mellox">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-3">
          <p className="text-[12px] text-destructive">
            {query.error instanceof Error ? query.error.message : "Couldn't load what went out."}
          </p>
          <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      </Card>
    );
  }

  const data: SocialAnalytics = query.data;
  const { totals } = data;

  if (!data.provider && totals.deliveries === 0) {
    return (
      <Card title="Sent from Mellox" subtitle="What went out to your connected accounts">
        <p className="rounded-xl border border-dashed border-border p-5 text-center text-[12px] text-muted-foreground">
          Direct publishing isn&apos;t enabled for this workspace, so there is nothing to report.
        </p>
      </Card>
    );
  }

  return (
    <Card title="Sent from Mellox" subtitle="Likes, comments and views are in the Social tab">
      <div className="space-y-5">
        {data.accounts.reconnect > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-warning-surface px-3 py-2 text-[12px] text-warning">
            <span>
              {data.accounts.reconnect === 1
                ? "1 account needs"
                : `${data.accounts.reconnect} accounts need`}{" "}
              to be reconnected before it can publish.
            </span>
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => emitAppEvent("open:settings", { section: "accounts" })}
            >
              Manage accounts
            </button>
          </div>
        ) : null}

        {totals.deliveries === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-[12px] text-muted-foreground">
            No posts were sent to social accounts in the last {data.rangeDays} days. Publish or
            schedule from Studio and results appear here.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: `Published (${data.rangeDays}d)`, value: totals.published },
                { label: "Didn't go out", value: totals.failed },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl border border-border bg-card/70 p-3.5">
                  <div className="text-[11px] text-muted-foreground">{k.label}</div>
                  <div className="mt-1.5 text-lg font-semibold tabular-nums">{k.value}</div>
                </div>
              ))}
            </div>

            {data.byPlatform.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="text-left text-[10.5px] text-muted-foreground">
                      <th className="py-1.5 pr-3 font-medium">Network</th>
                      <th className="py-1.5 pr-3 text-right font-medium">Published</th>
                      <th className="py-1.5 text-right font-medium">Failed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.byPlatform.map((p) => (
                      <tr key={p.platform}>
                        <td className="py-2 pr-3">
                          <PlatformName platform={p.platform} />
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{p.published}</td>
                        <td
                          className={`py-2 text-right tabular-nums ${p.failed ? "text-danger" : ""}`}
                        >
                          {p.failed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {data.failures.length ? (
              <div>
                <h3 className="mb-2 text-[12px] font-semibold">Recent failures</h3>
                <ul className="divide-y divide-border">
                  {data.failures.map((f) => (
                    <li
                      key={`${f.contentItemId}-${f.platform}-${f.at}`}
                      className="py-2 text-[12px]"
                    >
                      <p className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{f.title}</span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          <PlatformName platform={f.platform} />
                        </span>
                      </p>
                      {f.error ? (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {f.error}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}
