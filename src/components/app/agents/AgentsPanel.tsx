"use client";

// Settings → Agents (Phase 5 of ADR-0042): the agents, each with what it does,
// where its work shows up and its real state (from getAgents, which only counts
// stored rows), then the Brand check (what repeats or drifts across the newest
// pieces; it only opens them) and the Operations inbox: what the agents found,
// what waits for approval and what they did. `AgentsRoster` and
// `BrandCheckView` are presentational.
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { GroupLabel } from "@/components/app/surface/SurfaceLayout";
import { OperationsInbox } from "@/components/app/OperationsInbox";
import { ShieldCheck } from "@/components/icons";
import { AGENTS } from "@/lib/agents/roster";
import { getAgents, getBrandCheck } from "@/lib/agents.functions";
import { emitAppEvent, onAppEvent } from "@/lib/app-events";
import { AUTOMATION_INFO, type Automation } from "@/lib/autopilot/contracts";
import { cn } from "@/lib/utils";

export type AgentRow = Awaited<ReturnType<typeof getAgents>>[number];
export type BrandCheck = Awaited<ReturnType<typeof getBrandCheck>>;

const STATE_LABEL: Record<AgentRow["state"], string> = {
  working: "Working",
  ready: "Ready",
  needs: "Needs setup",
  paused: "Paused",
};

const STATE_TONE: Record<AgentRow["state"], string> = {
  working: "bg-primary/15 text-foreground",
  ready: "bg-muted text-foreground",
  needs: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  paused: "bg-muted text-muted-foreground",
};

export function AgentsRoster({ agents }: { agents: AgentRow[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="Agents">
      {agents.map((agent) => (
        <li key={agent.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-semibold">{agent.name}</p>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[12px] font-medium",
                STATE_TONE[agent.state],
              )}
            >
              {STATE_LABEL[agent.state]}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-[14px] text-muted-foreground" title={agent.does}>
            {agent.does}
          </p>
          <span className="sr-only">In {agent.place}</span>
          {agent.running.length > 0 && (
            <p className="mt-2 text-[12px]">
              Runs weekly:{" "}
              {agent.running.map((a) => AUTOMATION_INFO[a as Automation]?.label ?? a).join(", ")}
            </p>
          )}
          {agent.missing.length > 0 && (
            <ul className="mt-2 space-y-1">
              {agent.missing.map((m) => (
                <li key={m.need} className="text-[12px]">
                  <span className="font-medium">{m.missing}.</span>{" "}
                  <span className="text-muted-foreground">{m.fix}</span>
                </li>
              ))}
            </ul>
          )}
          {agent.checksOff.length > 0 && (
            <p className="mt-2 text-[12px] text-muted-foreground">
              Some of its checks are switched off.
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** What the Brand check found. It opens pieces; it never changes one. */
export function BrandCheckView({
  report,
  onOpen,
}: {
  report: BrandCheck;
  onOpen: (contentItemId: string) => void;
}) {
  if (!report.enough)
    return (
      <EmptyState
        size="sm"
        icon={ShieldCheck}
        title="Not enough posts yet"
        description="Make at least 5 pieces, and Mellox can check them against each other."
      />
    );
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted-foreground">
        Checked your last {report.checked} pieces.
        {report.findings.length === 0 && " No repeats or broken brand rules found."}
      </p>
      {report.findings.length > 0 && (
        <ul className="grid gap-3" aria-label="What the brand check found">
          {report.findings.map((finding) => (
            <li key={finding.message} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-[14px] font-medium">{finding.message}</p>
              {finding.items.length > 0 && (
                <ul className="mt-2 divide-y divide-border/60">
                  {finding.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-1.5">
                      <span className="min-w-0 truncate text-[13px] text-muted-foreground">
                        {item.title}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0 rounded-full"
                        aria-label={`Open ${item.title}`}
                        onClick={() => onOpen(item.id)}
                      >
                        Open
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function openPiece(id: string) {
  // Settings steps aside, then Studio opens the piece in review.
  emitAppEvent("shell:leave");
  emitAppEvent("open:canvas", { id, mode: "review" });
}

function BrandCheckBlock({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const check = useQuery({
    queryKey: ["brand-check", workspaceId],
    queryFn: () => getBrandCheck({ data: { workspaceId } }),
  });
  useEffect(
    () =>
      onAppEvent("content:changed", () => {
        void queryClient.invalidateQueries({ queryKey: ["brand-check", workspaceId] });
      }),
    [queryClient, workspaceId],
  );
  if (check.isError)
    return <ErrorState title="Couldn't run the brand check" onRetry={() => void check.refetch()} />;
  if (!check.data) return <Skeleton className="h-24 rounded-2xl" />;
  return <BrandCheckView report={check.data} onOpen={openPiece} />;
}

export function AgentsPanel() {
  const workspaceId = useOptionalWorkspaceId();
  const [agents, setAgents] = useState<AgentRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!workspaceId) return;
    let live = true;
    setFailed(false);
    getAgents({ data: { workspaceId } })
      .then((rows) => live && setAgents(rows))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [workspaceId, attempt]);

  if (!workspaceId) return null;
  return (
    <div className="space-y-6">
      {failed ? (
        <ErrorState title="Couldn't load the agents" onRetry={retry} />
      ) : agents ? (
        <AgentsRoster agents={agents} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: AGENTS.length }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      )}
      <div>
        <GroupLabel>Brand check</GroupLabel>
        <BrandCheckBlock workspaceId={workspaceId} />
      </div>
      <div>
        <GroupLabel>Waiting for you</GroupLabel>
        <OperationsInbox />
      </div>
    </div>
  );
}
