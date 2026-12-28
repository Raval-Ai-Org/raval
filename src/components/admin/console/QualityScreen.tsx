"use client";

// Picture quality (Round 10, Phase 0): how many finished pictures were good,
// weak or bad, by format, language, script and market, and the latest bad
// ones with what was wrong. Read from the quality ledger the Studio runner
// writes, plus signals from rows that already exist (a revision within ten
// minutes, a "less" reaction). Every creative change is judged here.

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { GroupLabel, Stat } from "@/components/app/surface/SurfaceLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { Gauge, Star } from "@/components/icons";
import type { AdminQuality, AdminQualityGroup } from "@/lib/admin/types";
import { AdminPage } from "./AdminPage";
import { adminApi } from "./api";
import { LoadError } from "./LoadError";
import { ago, fmtDateTime, fmtNumber } from "./format";
import { Chip, TableFrame, rowClass, td, th } from "./parts";

const RANGES = [7, 14, 30, 90] as const;

const DIMS: Array<{ dim: AdminQualityGroup["dim"]; label: string }> = [
  { dim: "type", label: "Format" },
  { dim: "language", label: "Language" },
  { dim: "script", label: "Script on the picture" },
  { dim: "country", label: "Market" },
  { dim: "sector", label: "Business type" },
  { dim: "kind", label: "Judged as" },
];

const pct = (value: number | null) => (value === null ? "—" : `${(value * 100).toFixed(1)}%`);

function rateTone(rate: number | null): "success" | "warning" | "destructive" | "default" {
  if (rate === null) return "default";
  if (rate > 0.15) return "destructive";
  if (rate > 0.05) return "warning";
  return "success";
}

function GroupTable({ label, rows }: { label: string; rows: AdminQualityGroup[] }) {
  if (rows.length === 0)
    return <p className="text-[13px] text-muted-foreground">Nothing measured yet.</p>;
  return (
    <TableFrame label={label}>
      <thead>
        <tr>
          <th className={th}>{label}</th>
          <th className={`${th} text-right`}>Pictures</th>
          <th className={`${th} text-right`}>Good</th>
          <th className={`${th} text-right`}>Weak</th>
          <th className={`${th} text-right`}>Bad</th>
          <th className={`${th} text-right`}>Bad rate</th>
          <th className={`${th} text-right`}>Avg score</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.dim}:${row.key}`} className={rowClass}>
            <td className={`${td} font-medium`}>{row.key}</td>
            <td className={`${td} text-right tabular-nums`}>{fmtNumber(row.pieces)}</td>
            <td className={`${td} text-right tabular-nums`}>{fmtNumber(row.good)}</td>
            <td className={`${td} text-right tabular-nums`}>{fmtNumber(row.weak)}</td>
            <td className={`${td} text-right tabular-nums`}>{fmtNumber(row.bad)}</td>
            <td className={`${td} text-right tabular-nums`}>
              <Chip
                tone={
                  rateTone(row.badRate) === "destructive"
                    ? "danger"
                    : rateTone(row.badRate) === "warning"
                      ? "warning"
                      : "success"
                }
              >
                {pct(row.badRate)}
              </Chip>
            </td>
            <td className={`${td} text-right tabular-nums`}>
              {row.avgScore === null ? "—" : row.avgScore.toFixed(1)}
            </td>
          </tr>
        ))}
      </tbody>
    </TableFrame>
  );
}

export function QualityScreen() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(14);
  const quality = useQuery({
    queryKey: ["admin", "quality", days],
    queryFn: () => adminApi<AdminQuality>(`/api/admin/quality?days=${days}`),
  });
  const data = quality.data;
  const weeks = data?.groups
    .filter((g) => g.dim === "week")
    .sort((a, b) => (a.key < b.key ? 1 : -1));

  return (
    <AdminPage
      title="Picture quality"
      subtitle={
        data
          ? `Last ${days} days · updated ${ago(data.generatedAt)} · bad = hard defect, score under 5.5, a "less" heart or a revision within 10 minutes`
          : "How many finished pictures were good, weak or bad"
      }
      actions={
        <div className="flex gap-1" role="group" aria-label="Period">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              aria-pressed={days === range}
              className={`rounded-full px-3 py-1 text-[12.5px] ${
                days === range
                  ? "bg-primary text-primary-foreground"
                  : "bg-foreground/[0.06] text-foreground/75 hover:bg-foreground/10"
              }`}
            >
              {range} d
            </button>
          ))}
        </div>
      }
    >
      {quality.isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {quality.error && <LoadError error={quality.error} onRetry={() => void quality.refetch()} />}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Bad rate"
              value={pct(data.totals.badRate)}
              icon={Gauge}
              tone={rateTone(data.totals.badRate)}
              hint={`${fmtNumber(data.totals.bad)} of ${fmtNumber(data.totals.pieces)} pictures`}
            />
            <Stat
              label="Average score"
              value={data.totals.avgScore === null ? "—" : data.totals.avgScore.toFixed(1)}
              icon={Star}
              hint={`${fmtNumber(data.totals.weak)} weak · ${fmtNumber(data.totals.good)} good`}
            />
            <Stat
              label="Redrawn after review"
              value={fmtNumber(data.firstTakes.redos)}
              hint={`${fmtNumber(data.firstTakes.hardRedos)} defects · ${fmtNumber(data.firstTakes.scoreRedos)} low score · ${fmtNumber(data.totals.keptFirst)} first take kept`}
            />
            <Stat
              label="People's signals"
              value={`${fmtNumber(data.totals.less)} / ${fmtNumber(data.totals.love)}`}
              hint={`"less" / "love" · ${fmtNumber(data.totals.quickRedo)} quick revisions · ${fmtNumber(data.totals.accepted)} of ${fmtNumber(data.totals.posts)} posts used (${fmtNumber(data.totals.sent)} sent, ${fmtNumber(data.totals.taken)} downloaded or copied)`}
            />
          </div>

          {DIMS.map(({ dim, label }) => (
            <div key={dim}>
              <GroupLabel>By {label.toLowerCase()}</GroupLabel>
              <GroupTable label={label} rows={data.groups.filter((g) => g.dim === dim)} />
            </div>
          ))}

          <GroupLabel>By week</GroupLabel>
          <GroupTable label="Week starting" rows={weeks ?? []} />

          <GroupLabel>Latest bad pictures</GroupLabel>
          {data.worst.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">None in this period.</p>
          ) : (
            <TableFrame label="Latest bad pictures">
              <thead>
                <tr>
                  <th className={th}>Piece</th>
                  <th className={th}>Where</th>
                  <th className={th}>What was wrong</th>
                  <th className={`${th} text-right`}>Score</th>
                </tr>
              </thead>
              <tbody>
                {data.worst.map((piece) => (
                  <tr key={piece.jobId} className={rowClass}>
                    <td className={`${td} font-medium`}>
                      {piece.title ?? piece.studioType}
                      <span className="block text-[12px] font-normal text-muted-foreground">
                        {piece.studioType} · {fmtDateTime(piece.createdAt)}
                      </span>
                    </td>
                    <td className={td}>
                      <Link
                        href={`/admin/workspaces/${piece.workspaceId}`}
                        className="hover:underline"
                      >
                        {piece.workspaceName ?? piece.workspaceId}
                      </Link>
                      <span className="block text-[12px] text-muted-foreground">
                        {[piece.language, piece.country, piece.script].filter(Boolean).join(" · ")}
                      </span>
                    </td>
                    <td className={`${td} max-w-[420px] text-[12.5px]`}>
                      <div className="flex flex-wrap gap-1">
                        {piece.hardDefect && <Chip tone="danger">defect</Chip>}
                        {piece.less && <Chip tone="warning">“less”</Chip>}
                        {piece.quickRedo && <Chip tone="warning">quick revision</Chip>}
                      </div>
                      {piece.issues.length > 0 && (
                        <p className="mt-1 text-muted-foreground">{piece.issues.join(" · ")}</p>
                      )}
                    </td>
                    <td className={`${td} text-right tabular-nums`}>
                      {piece.score === null ? "—" : piece.score.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableFrame>
          )}
        </>
      )}
    </AdminPage>
  );
}
