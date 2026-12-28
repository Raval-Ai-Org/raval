"use client";

// GoalCard — the team's goal on Brain home (ADR-0035). Presentational: every
// number comes from stored rows (posts that went out, their views). What
// Mellox can't read is said plainly, never estimated.
import { motion } from "framer-motion";
import { ChevronRight } from "@/components/icons";
import { dsGhostBtn } from "@/components/app/surface/buttons";
import type { BrainOverview } from "@/lib/brain/brain";
import { formatCount } from "@/lib/goals/decide";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function GoalCard({
  goal,
  onEdit,
}: {
  goal: NonNullable<BrainOverview["goal"]>;
  onEdit?: () => void;
}) {
  const { progress } = goal;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.slow, ease: ease.emphasized, delay: 0.35 }}
      className="ds-tile h-full p-5"
      role="region"
      aria-label="Goal"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-tight tracking-tight">Goal</h3>
          <p className="mt-1 line-clamp-2 text-[14px] leading-5">{goal.line}</p>
        </div>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className={cn(dsGhostBtn, "h-9 shrink-0 px-4 text-[13px]")}
          >
            Change <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
          <span>
            Week {Math.min(progress.weeksElapsed + 1, progress.weeksElapsed + progress.weeksLeft)}
          </span>
          <span>
            {progress.weeksLeft} week{progress.weeksLeft === 1 ? "" : "s"} left
          </span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--ds-well-bg)]">
          <motion.div
            className="h-full rounded-full bg-foreground/80"
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(progress.timeRatio * 100)}%` }}
            transition={{ duration: duration.xslow, ease: ease.emphasized, delay: 0.45 }}
          />
        </div>
      </div>

      <ul className="mt-3 divide-y divide-[var(--ds-card-border)]">
        {progress.rows.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-4 py-2.5 last:pb-0"
            title={row.state === "measured" ? row.detail : `${row.reason} ${row.fix}`}
          >
            <p className="min-w-0 text-[14px] font-medium leading-5">
              {row.label}
              <span className="sr-only">
                {" "}
                {row.state === "measured" ? row.detail : `${row.reason} ${row.fix}`}
              </span>
            </p>
            {row.state === "measured" ? (
              <p className="shrink-0 text-[22px] font-semibold leading-6 tracking-[-0.02em] tabular-nums">
                {formatCount(row.value)}
                {row.target !== null && (
                  <span className="text-[12px] font-normal tracking-normal text-muted-foreground">
                    {" "}
                    / {formatCount(row.target)}
                  </span>
                )}
              </p>
            ) : (
              <p className="shrink-0 text-[12px] leading-5 text-muted-foreground">
                Not measured yet
              </p>
            )}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
