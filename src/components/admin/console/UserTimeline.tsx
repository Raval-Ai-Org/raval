"use client";

// One person over time: what they did each day, the parts of Mellox they use,
// their steps newest first, and how far each workspace is set up. Read from
// /api/admin/users/activity, stored rows only.

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Building2, Check, Clock, Compass } from "@/components/icons";
import { TIMELINE_LABELS, WORKSPACE_STEPS, areaLabel } from "@/lib/admin/growth";
import type { AdminUserActivity } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { adminApi } from "./api";
import { ago, fmtDateTime } from "./format";
import { LoadError } from "./LoadError";
import { BarRow, Card, SERIES, shortDay } from "./pulse-ui";

function useUserActivity(userId: string) {
  return useQuery({
    queryKey: ["admin", "users", "activity", userId],
    queryFn: () => adminApi<AdminUserActivity>(`/api/admin/users/activity?id=${userId}&days=30`),
    staleTime: 30_000,
  });
}

const TONES: Record<string, string> = {
  piece_failed: SERIES.errors.color,
  payment: "#3fbf5a",
  published: "#4f8ef7",
  piece_made: SERIES.activeUsers.color,
};

export function UserTimeline({ userId }: { userId: string }) {
  const activity = useUserActivity(userId);
  if (activity.isLoading) return <Skeleton className="h-72 rounded-2xl" />;
  if (activity.error || !activity.data) {
    return <LoadError error={activity.error} onRetry={() => void activity.refetch()} />;
  }
  const { byDay, areas, timeline, days } = activity.data;
  const actions = byDay.reduce((sum, day) => sum + day.actions, 0);
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <Card title={`AI actions a day · ${days} days`} icon={Activity} className="lg:col-span-2">
        {actions === 0 ? (
          <p className="py-10 text-center text-[12.5px] text-muted-foreground">
            Nothing in the last {days} days.
          </p>
        ) : (
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byDay.map((day) => ({ label: shortDay(day.day), value: day.actions }))}
                margin={{ top: 8, right: 4, bottom: 0, left: -24 }}
              >
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  className="text-muted-foreground"
                />
                <Tooltip
                  cursor={{ fill: "currentColor", opacity: 0.05 }}
                  contentStyle={{
                    borderRadius: 12,
                    fontSize: 12,
                    background: "var(--ds-tile-bg)",
                    border: "1px solid var(--ds-tile-border)",
                  }}
                  labelStyle={{ color: "inherit" }}
                  itemStyle={{ color: "inherit" }}
                  formatter={(value: number) => [value, "Actions"]}
                />
                <Bar
                  dataKey="value"
                  fill={SERIES.activeUsers.color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
      <Card title="What they use" icon={Compass}>
        {areas.length === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-muted-foreground">Nothing yet.</p>
        ) : (
          <div className="grid gap-1">
            {areas.slice(0, 8).map((area) => (
              <BarRow
                key={area.area}
                label={areaLabel(area.area)}
                value={area.actions}
                max={areas[0].actions}
                color="#4f8ef7"
              />
            ))}
          </div>
        )}
      </Card>
      <Card title="Their steps, newest first" icon={Clock} className="lg:col-span-3">
        <ol className="grid">
          {timeline.map((event, index) => (
            <li
              key={`${event.kind}-${event.at}-${index}`}
              className="flex items-baseline gap-3 border-t border-border/50 py-2 text-[13px] first:border-t-0"
            >
              <span
                aria-hidden
                className="size-2 shrink-0 self-center rounded-full"
                style={{ background: TONES[event.kind] ?? "#94a3b8" }}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{TIMELINE_LABELS[event.kind] ?? event.kind}</span>
                {event.detail && <span className="break-words"> · {event.detail}</span>}
                {event.workspace && (
                  <span className="text-muted-foreground"> · {event.workspace}</span>
                )}
              </span>
              <time
                dateTime={event.at}
                title={fmtDateTime(event.at)}
                className="shrink-0 text-[12px] text-muted-foreground"
              >
                {ago(event.at)}
              </time>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

/** Each workspace with its setup ticks, so support sees at once what is missing. */
export function UserWorkspaces({
  userId,
  workspaces,
  canOpen,
}: {
  userId: string;
  workspaces: Array<{
    id: string;
    name: string;
    role: string;
    plan: string | null;
    owned: boolean;
  }>;
  canOpen: boolean;
}) {
  const activity = useUserActivity(userId);
  if (workspaces.length === 0) {
    return (
      <Card title="Workspaces" icon={Building2}>
        <p className="text-[13px] text-muted-foreground">Not a member of any workspace.</p>
      </Card>
    );
  }
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {workspaces.map((workspace) => {
        const steps = activity.data?.workspaces.find((row) => row.id === workspace.id);
        const done = steps ? WORKSPACE_STEPS.filter((step) => steps[step.id]).length : 0;
        return (
          <Card
            key={workspace.id}
            title={workspace.name}
            icon={Building2}
            action={
              canOpen && (
                <Link
                  href={`/admin/workspaces/${workspace.id}`}
                  className="shrink-0 text-[12px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Open
                </Link>
              )
            }
          >
            <p className="text-[12.5px] capitalize text-muted-foreground">
              {workspace.owned ? "Owner" : workspace.role} · {workspace.plan ?? "no plan"}
            </p>
            {activity.isLoading && <Skeleton className="mt-3 h-16 rounded-xl" />}
            {steps && (
              <>
                <p className="mt-3 text-[12.5px] font-medium">
                  {done} of {WORKSPACE_STEPS.length} setup steps done
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {WORKSPACE_STEPS.map((step) => (
                    <li
                      key={step.id}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px]",
                        steps[step.id]
                          ? "bg-success/12 font-medium text-success"
                          : "border border-dashed border-border text-muted-foreground",
                      )}
                    >
                      {steps[step.id] && <Check className="size-3" />}
                      {step.label}
                      <span className="sr-only">{steps[step.id] ? " done" : " not done"}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        );
      })}
    </div>
  );
}
