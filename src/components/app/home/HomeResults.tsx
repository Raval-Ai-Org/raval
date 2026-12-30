"use client";

// What is going on, in two small cards: the brand's real numbers for the last
// 28 days, and what Mox's brains found lately. Presentational: numbers come
// from `homeResults` (stored rows), never estimated; pressing opens the place
// that owns them. The cards are <div>s: the global rhythm rule puts a gap
// between sibling <section>s.
import { AppLogo } from "@/components/brand/AppLogo";
import { BrainMark } from "@/components/app/brain/BrainMark";
import { ArrowRight } from "@/components/icons";
import { emitAppEvent } from "@/lib/app-events";
import { BRAINS, type BrainId } from "@/lib/brain/brain";
import type { HomeResults, ResultTile } from "@/lib/home/command-center";
import type { HomeUpdate } from "@/lib/home/explore";
import { cn } from "@/lib/utils";

const HEAD = "text-[22px] font-semibold leading-8 tracking-[-0.02em]";
const OPEN =
  "-mr-2 inline-flex h-8 shrink-0 items-center rounded-full px-2.5 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** The days as one quiet line; decoration for the number beside it. */
function Trend({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const d = values
    .map(
      (v, i) =>
        `${i ? "L" : "M"}${((i / (values.length - 1)) * 100).toFixed(1)},${(30 - (v / max) * 28).toFixed(1)}`,
    )
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden className="h-8 w-full">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Tile({ tile }: { tile: ResultTile }) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl bg-[var(--ds-well-bg)] p-4">
      <span className="truncate text-[12.5px] font-medium text-muted-foreground">{tile.label}</span>
      <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
          {tile.value}
        </span>
        {tile.change ? (
          <span
            className={cn(
              "text-[12.5px] font-semibold tabular-nums",
              tile.change.good ? "text-success" : "text-muted-foreground",
            )}
          >
            <span className="sr-only">compared with the 28 days before: </span>
            {tile.change.text}
          </span>
        ) : null}
      </span>
      {tile.line.length > 1 ? (
        <span className="mt-auto block pt-3 text-foreground/45">
          <Trend values={tile.line} />
        </span>
      ) : null}
    </div>
  );
}

const CONNECT = {
  social: {
    label: "Views",
    cta: "Connect accounts",
    logos: ["instagram", "facebook", "linkedin", "youtube", "tiktok"],
    open: () => emitAppEvent("open:settings", { section: "accounts" }),
  },
  google: {
    label: "Website visits",
    cta: "Connect Google",
    logos: ["googleanalytics", "searchconsole"],
    open: () => emitAppEvent("open:settings", { section: "connectors", connector: "google" }),
  },
} as const;

export function ResultsCard({
  results,
  wide,
  className,
}: {
  /** Null while it loads. */
  results: HomeResults | null;
  /** Nothing sits beside it: the numbers go in one row. */
  wide?: boolean;
  className?: string;
}) {
  const room = results ? Math.max(0, 4 - results.tiles.length) : 0;
  const connect = results?.connect.slice(0, room) ?? [];
  const cells = (results?.tiles.length ?? 4) + connect.length;
  return (
    <div
      role="group"
      aria-label="Your results"
      data-testid="home-results"
      className={cn("ds-card flex flex-col p-5", className)}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className={cn(HEAD, "min-w-0 truncate")}>{results?.headline ?? "Your results"}</h3>
        <button type="button" onClick={() => emitAppEvent("open:analytics")} className={OPEN}>
          Last 28 days
          <ArrowRight className="ml-1 inline size-3.5" />
          <span className="sr-only">Open Analytics</span>
        </button>
      </div>
      {results && !cells ? (
        <p className="py-4 text-[14px] text-muted-foreground">
          Your numbers show here after your first posts.
        </p>
      ) : (
        <div
          className={cn(
            "grid flex-1 gap-2.5",
            cells > 1 && "grid-cols-2",
            wide && cells === 3 && "@2xl:grid-cols-3",
            wide && cells > 3 && "@2xl:grid-cols-4",
          )}
        >
          {results
            ? results.tiles.map((t) => <Tile key={t.id} tile={t} />)
            : [0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  aria-hidden
                  className="h-[92px] animate-pulse rounded-2xl bg-[var(--ds-well-bg)]"
                />
              ))}
          {connect.map((id) => {
            const c = CONNECT[id];
            return (
              <button
                key={id}
                type="button"
                onClick={c.open}
                className="group flex min-w-0 flex-col rounded-2xl bg-[var(--ds-well-bg)] p-4 text-left transition-colors hover:bg-[var(--ds-well-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="text-[12.5px] font-medium text-muted-foreground">{c.label}</span>
                {/* The real marks of what connects. */}
                <span className="my-auto flex flex-wrap gap-2 py-4">
                  {c.logos.map((app) => (
                    <AppLogo key={app} app={app} name={app} size={44} />
                  ))}
                </span>
                <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                  {c.cta}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** The newest things Mox found, one line each. */
export function LatelyCard({ updates, className }: { updates: HomeUpdate[]; className?: string }) {
  return (
    <div
      role="group"
      aria-label="What's new"
      data-testid="home-lately"
      className={cn("ds-card flex flex-col p-5", className)}
    >
      <h3 className={cn(HEAD, "mb-1")}>What&apos;s new</h3>
      <ul data-touch-rows className="flex flex-col">
        {updates.map((u) => (
          <li key={u.id} className="border-t border-[var(--ds-card-border)] first:border-t-0">
            <button
              type="button"
              onClick={() => emitAppEvent("open:brain", { section: u.brain })}
              className="group flex w-full items-center gap-3 rounded-lg py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {/* Who found it: that brain's character. */}
              {(BRAINS as readonly string[]).includes(u.brain) ? (
                <BrainMark brain={u.brain as BrainId} size={32} still />
              ) : null}
              <span className="line-clamp-2 min-w-0 flex-1 text-[14px] font-medium leading-snug group-hover:underline group-hover:underline-offset-2">
                {u.title}
              </span>
              <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                {u.when}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
