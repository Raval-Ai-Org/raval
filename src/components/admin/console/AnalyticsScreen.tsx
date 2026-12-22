"use client";

// Growth — is Mellox growing, how far new people get, and what they do once they
// are set up. Every figure is counted from stored rows and says what it counts:
// the platform keeps no page views, so "active" means a person used an AI
// feature or started a piece, never a guess.

import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2,
  Compass,
  CreditCard,
  Layers,
  RefreshCw,
  Send,
  UserPlus,
  Users,
  Activity,
} from "@/components/icons";
import {
  FUNNEL_STEPS,
  SETUP_STEPS,
  areaLabel,
  biggestDrop,
  changeText,
  share,
  sourceLabel,
} from "@/lib/admin/growth";
import type { AdminGrowth } from "@/lib/admin/types";
import { AdminPage } from "./AdminPage";
import { adminApi } from "./api";
import { ago } from "./format";
import { LoadError } from "./LoadError";
import { BarRow, Card, CountUp, Kpi, Pills, SERIES, shortDay } from "./pulse-ui";
import { TrendCard } from "./TrendCard";

const RANGES = [7, 30, 90] as const;
type Range = `${(typeof RANGES)[number]}`;

const TREND = {
  active: { ...SERIES.activeUsers, total: "days a person was active" },
  signups: SERIES.signups,
  pieces: SERIES.pieces,
  published: { label: "Published", color: "#4f8ef7" },
} as const;

const Note = ({ children }: { children: ReactNode }) => (
  <p className="mt-3 text-[12px] leading-snug text-muted-foreground">{children}</p>
);
const Empty = ({ children }: { children: ReactNode }) => (
  <p className="py-6 text-center text-[12.5px] text-muted-foreground">{children}</p>
);

/** People, and their share of `whole`, on one line. */
function ShareRow({
  label,
  value,
  whole,
  color,
}: {
  label: string;
  value: number;
  whole: number;
  color: string;
}) {
  return (
    <BarRow
      label={label}
      value={value}
      max={Math.max(1, whole)}
      color={color}
      display={
        <span className="inline-flex items-baseline justify-end gap-2">
          <span>{value.toLocaleString()}</span>
          <span className="w-10 text-right text-[11.5px] font-normal text-muted-foreground">
            {share(value, whole)}
          </span>
        </span>
      }
    />
  );
}

function hours(value: number): string {
  if (value < 1) return "under an hour";
  if (value < 48) return `${Math.round(value)} ${Math.round(value) === 1 ? "hour" : "hours"}`;
  return `${Math.round(value / 24)} days`;
}

function FirstSteps({ data }: { data: AdminGrowth }) {
  const total = data.funnel.signed_up;
  const drop = biggestDrop(data.funnel);
  return (
    <Card title="First steps of new people" icon={UserPlus}>
      {total === 0 ? (
        <Empty>Nobody signed up in this period.</Empty>
      ) : (
        <>
          <div className="grid gap-1">
            {FUNNEL_STEPS.map((step) => (
              <ShareRow
                key={step.id}
                label={step.label}
                value={data.funnel[step.id]}
                whole={total}
                color={SERIES.signups.color}
              />
            ))}
          </div>
          <Note>
            {drop && (
              <>
                Most people stop between &ldquo;{drop.from}&rdquo; and &ldquo;{drop.to}&rdquo; (
                {drop.lost.toLocaleString()}).{" "}
              </>
            )}
            {data.firstPieceHours !== null &&
              `Half of those who made a piece did it within ${hours(data.firstPieceHours)}.`}
          </Note>
        </>
      )}
    </Card>
  );
}

function Setup({ data }: { data: AdminGrowth }) {
  const total = data.setup.workspaces;
  return (
    <Card title="How far new workspaces are set up" icon={CheckCircle2}>
      {total === 0 ? (
        <Empty>No new workspaces in this period.</Empty>
      ) : (
        <>
          <div className="grid gap-1">
            {SETUP_STEPS.map((step) => (
              <ShareRow
                key={step.id}
                label={step.label}
                value={data.setup[step.id]}
                whole={total}
                color={SERIES.activeUsers.color}
              />
            ))}
          </div>
          <Note>
            Of the {total.toLocaleString()} {total === 1 ? "workspace" : "workspaces"} created in
            this period, as they stand now.
          </Note>
        </>
      )}
    </Card>
  );
}

function AfterSetup({ data }: { data: AdminGrowth }) {
  const { ready, didSomething, weekOld, cameBack, areas } = data.afterSetup;
  const facts = [
    { label: "finished onboarding", value: String(ready) },
    { label: "then used Mellox", value: share(didSomething, ready) },
    { label: "came back another day within a week", value: share(cameBack, weekOld) },
  ];
  return (
    <Card title="What workspaces do after onboarding" icon={Compass} className="lg:col-span-2">
      {ready === 0 ? (
        <Empty>No workspace finished onboarding in this period.</Empty>
      ) : (
        <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
          <dl className="grid content-start gap-4">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dd className="text-[26px] font-semibold leading-none tabular-nums">
                  {fact.value}
                </dd>
                <dt className="mt-1 text-[12.5px] text-muted-foreground">{fact.label}</dt>
              </div>
            ))}
          </dl>
          <div className="min-w-0">
            {areas.length === 0 ? (
              <Empty>None of them has used anything yet.</Empty>
            ) : (
              <div className="grid gap-1">
                {areas.map((area) => (
                  <ShareRow
                    key={area.area}
                    label={areaLabel(area.area)}
                    value={area.workspaces}
                    whole={ready}
                    color="#4f8ef7"
                  />
                ))}
              </div>
            )}
            <Note>
              Workspaces that used each part after onboarding.
              {weekOld < ready &&
                ` "Came back" counts the ${weekOld.toLocaleString()} that finished at least a week ago.`}
            </Note>
          </div>
        </div>
      )}
    </Card>
  );
}

function Retention({ rows }: { rows: AdminGrowth["retention"] }) {
  const weeks = Math.max(1, ...rows.map((row) => row.active.length));
  return (
    <Card title="Do people stay?" icon={RefreshCw} className="lg:col-span-2">
      {rows.length === 0 ? (
        <Empty>Nobody signed up in the last eight weeks.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-separate border-spacing-[3px] text-[12px]">
            <thead>
              <tr className="text-left text-[11.5px] text-muted-foreground">
                <th className="py-1 pr-2 font-medium">Joined in the week of</th>
                <th className="py-1 pr-2 text-right font-medium">People</th>
                {Array.from({ length: weeks }, (_, week) => (
                  <th key={week} className="py-1 text-center font-medium">
                    {week === 0 ? "First week" : `Week ${week + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.week}>
                  <th className="whitespace-nowrap py-1 pr-2 text-left font-medium">
                    {shortDay(row.week)}
                  </th>
                  <td className="pr-2 text-right tabular-nums">{row.people}</td>
                  {Array.from({ length: weeks }, (_, week) => {
                    const count = row.active[week];
                    if (count === undefined) return <td key={week} />;
                    const part = row.people ? count / row.people : 0;
                    return (
                      <td
                        key={week}
                        title={`${count} of ${row.people} people were active`}
                        className="h-9 rounded-md text-center font-medium tabular-nums"
                        style={{
                          background: `color-mix(in oklab, ${SERIES.activeUsers.color} ${Math.round(8 + part * 92)}%, transparent)`,
                          color: part >= 0.5 ? "#06201d" : undefined,
                        }}
                      >
                        {share(count, row.people)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Note>
        The share of each week&apos;s new people who were active again, week by week. Always the
        last eight weeks. From week 2, a week shows once it is over for everyone in the row.
      </Note>
    </Card>
  );
}

export function AnalyticsScreen() {
  const [range, setRange] = useState<Range>("30");
  const days = Number(range);
  const growth = useQuery({
    queryKey: ["admin", "growth", days],
    queryFn: () => adminApi<AdminGrowth>(`/api/admin/analytics?days=${days}`),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const data = growth.data;

  return (
    <AdminPage
      title="Growth"
      subtitle="Who joins, how far they get, and what they do once they are set up."
      actions={
        <>
          {data && (
            <span className="text-[11.5px] text-muted-foreground">
              Updated {ago(data.generatedAt)}
            </span>
          )}
          <Pills<Range>
            value={range}
            onChange={setRange}
            items={RANGES.map((value) => ({ id: `${value}` as Range, label: `${value} days` }))}
          />
        </>
      }
    >
      {growth.isLoading && (
        <div className="grid gap-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      )}
      {growth.error && <LoadError error={growth.error} onRetry={() => void growth.refetch()} />}
      {data && (
        <div className={growth.isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {(
              [
                ["signups", "New people", UserPlus, SERIES.signups.color],
                ["active", "Active people", Users, SERIES.activeUsers.color],
                ["pieces", "Pieces made", Layers, SERIES.pieces.color],
                ["published", "Published", Send, "#4f8ef7"],
                ["newPaying", "First payments", CreditCard, "#f5a524"],
              ] as const
            ).map(([key, label, icon, color]) => (
              <Kpi
                key={key}
                label={label}
                value={<CountUp value={data.totals[key].now} />}
                hint={
                  <span className="block whitespace-normal leading-snug">
                    {changeText(data.totals[key].now, data.totals[key].before, data.days)}
                  </span>
                }
                icon={icon}
                color={color}
              />
            ))}
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <TrendCard
              title={`Last ${data.days} days`}
              days={data.byDay}
              series={TREND}
              className="lg:col-span-2"
            />
            <FirstSteps data={data} />
            <Setup data={data} />
            <AfterSetup data={data} />
            <Retention rows={data.retention} />
            <Card title="Where new people heard of Mellox" icon={Activity}>
              {data.sources.length === 0 ? (
                <Empty>Nobody signed up in this period.</Empty>
              ) : (
                <div className="grid gap-1">
                  {data.sources.map((source) => (
                    <ShareRow
                      key={source.source}
                      label={sourceLabel(source.source)}
                      value={source.people}
                      whole={data.totals.signups.now}
                      color={SERIES.signups.color}
                    />
                  ))}
                </div>
              )}
            </Card>
            <Card title="What these numbers count" icon={CheckCircle2}>
              <div className="grid gap-2 text-muted-foreground">
                <p className="text-[12.5px] leading-snug">
                  Active: used an AI feature or started a piece that day. Not page views.
                </p>
                <p className="text-[12.5px] leading-snug">
                  Pieces: finished in Studio, including the ones Autopilot made.
                </p>
                <p className="text-[12.5px] leading-snug">
                  Published: posts marked published, on their planned day or the day they last
                  changed.
                </p>
                <p className="text-[12.5px] leading-snug">
                  First payments: accounts whose first kept Stripe payment fell in the period.
                </p>
                <p className="text-[12.5px] leading-snug">Days are in UTC.</p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
