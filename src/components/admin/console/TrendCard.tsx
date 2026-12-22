"use client";

// TrendCard — one measure at a time over days: pick it, read its total, hover a
// day. One line on one axis, so two measures of different size never share a scale.

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity } from "@/components/icons";
import { Card, CountUp, Pills, shortDay } from "./pulse-ui";

export type TrendSeries = {
  label: string;
  color: string;
  /** What the sum of the days means, when it isn't simply "label". */
  total?: string;
};

export function TrendCard<K extends string>({
  title,
  days,
  series,
  className,
}: {
  title: string;
  days: ReadonlyArray<{ day: string } & Record<NoInfer<K>, number>>;
  series: Readonly<Record<K, TrendSeries>>;
  className?: string;
}) {
  const keys = Object.keys(series) as K[];
  const [shown, setShown] = useState<K>(keys[0]);
  const { label, color, total } = series[shown];
  const sum = days.reduce((value, day) => value + day[shown], 0);
  const data = days.map((day) => ({ label: shortDay(day.day), value: day[shown] }));
  return (
    <Card title={title} icon={Activity} className={className}>
      <Pills
        value={shown}
        onChange={setShown}
        items={keys.map((key) => ({ id: key, label: series[key].label, color: series[key].color }))}
      />
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[28px] font-semibold leading-none tabular-nums">
          <CountUp value={sum} />
        </span>
        <span className="text-[12px] text-muted-foreground">
          {total ?? label.toLowerCase()} in {days.length} days
        </span>
      </div>
      <div className="mt-3 h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
            <defs>
              <linearGradient id={`trend-${shown}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 6" className="stroke-border" />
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
              contentStyle={{
                borderRadius: 12,
                fontSize: 12,
                background: "var(--ds-tile-bg)",
                border: "1px solid var(--ds-tile-border)",
              }}
              labelStyle={{ color: "inherit" }}
              itemStyle={{ color: "inherit" }}
              formatter={(value: number) => [value.toLocaleString(), label]}
            />
            <Area
              key={shown}
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#trend-${shown})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
