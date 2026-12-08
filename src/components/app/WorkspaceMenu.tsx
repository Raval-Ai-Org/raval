"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "@/lib/navigation";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ErrorState } from "@/components/ui/empty-state";
import { Check, Search, LayoutGrid } from "@/components/brand/icons";
import { useWorkspaces, workspaceLabel, type WorkspaceSummary } from "@/hooks/use-workspaces";
import { workspacePath, ALL_WORKSPACES } from "@/lib/workspace/paths";
import { WorkspaceLogo } from "./WorkspaceLogo";
import { cn } from "@/lib/utils";

type Props = {
  workspaceName: string;
  workspaceId: string | null;
  trigger: ReactNode;
};

export function WorkspaceMenu({ workspaceName, workspaceId, trigger }: Props) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { data, isLoading: loading, isError, refetch } = useWorkspaces({ enabled: open });
  const workspaces = useMemo(() => data ?? [], [data]);
  const workspaceListFailed = isError && !data;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? workspaces.filter((w) => workspaceLabel(w).toLowerCase().includes(needle))
      : workspaces;
    // Current workspace first
    return [...list].sort((a, b) => {
      if (a.id === workspaceId) return -1;
      if (b.id === workspaceId) return 1;
      return 0;
    });
  }, [q, workspaces, workspaceId]);

  const pick = (w: WorkspaceSummary) => {
    setOpen(false);
    if (w.id === workspaceId) return;
    navigate({ to: workspacePath(w.id) });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={10}
        className="w-[300px] overflow-hidden rounded-2xl border border-border/60 bg-popover/95 p-0 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
      >
        {/* Workspaces */}
        <div className="flex items-center justify-between px-3 pb-1 pt-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/80">
            Workspaces
          </div>
        </div>

        <div className="mx-2 mb-2 flex items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search workspaces…"
            aria-label="Search workspaces"
            className="flex-1 bg-transparent text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="max-h-[min(260px,45dvh)] overflow-y-auto px-1.5 pb-1.5 [scrollbar-width:thin]">
          {loading && (
            <div className="space-y-1 px-1 py-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-9 animate-pulse rounded-lg bg-surface/60" />
              ))}
            </div>
          )}

          {!loading && workspaceListFailed && (
            <ErrorState size="sm" title="Workspaces didn't load" onRetry={() => void refetch()} />
          )}

          {!loading && !workspaceListFailed && filtered.length === 0 && (
            <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">
              No workspaces found
            </div>
          )}

          {!loading &&
            !workspaceListFailed &&
            filtered.map((w) => {
              const active = w.id === workspaceId;
              const name = workspaceLabel(w);
              return (
                <button
                  key={w.id}
                  onClick={() => pick(w)}
                  className={cn(
                    "group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-foreground/85 hover:bg-secondary/70",
                  )}
                >
                  <WorkspaceLogo name={name} websiteUrl={w.websiteUrl} size={28} />

                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-primary-ink" aria-hidden />}
                </button>
              );
            })}
        </div>

        <div className="border-t border-border/60 p-1.5">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate({ to: ALL_WORKSPACES });
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-foreground/85 transition-colors hover:bg-secondary/70 hover:text-foreground max-lg:py-2"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-secondary/80 text-muted-foreground">
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="flex-1 truncate">All workspaces</span>
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
