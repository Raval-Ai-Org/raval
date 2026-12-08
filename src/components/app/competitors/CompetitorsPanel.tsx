"use client";
// CompetitorsPanel.tsx — the Competitors surface.
//
// Three pages for the three questions: who they are (Competitors), what
// changed (Updates), and who else might matter (Discover). Everything is one
// entity underneath, so a competitor added by hand, found by search or carried
// over from Brand DNA lands in the same place.
import * as React from "react";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Compass, Plus, Search, Spinner, Target, Users } from "@/components/icons";
import { dsGhostBtn, dsPrimaryBtn } from "@/components/app/surface/buttons";
import {
  BrainEmpty,
  BrainHero,
  BrainStage,
  BrainTabs,
  BrainWord,
  OrbitChip,
} from "@/components/app/brain/BrainStage";
import { SiteMark } from "./competitors-ui";
import {
  useAddCompetitor,
  useCompetitorOverview,
  useDiscoverCompetitors,
  useMarkUpdatesRead,
  useRefreshCompetitor,
  useRemoveCompetitor,
  useSetCompetitorStatus,
} from "./hooks";
import { CompetitorCard } from "./CompetitorCard";
import { bootstrapCompetitors } from "@/lib/competitors.functions";
import { CompetitorDetail } from "./CompetitorDetail";
import { DiscoverTab } from "./DiscoverTab";
import { UpdatesFeed } from "./UpdatesFeed";
import { CostChip } from "@/components/app/CostChip";
import { FeatureGate } from "@/components/app/FeatureGate";

type TabId = "competitors" | "updates" | "discover";

export function CompetitorsPanel({ workspaceId }: { workspaceId: string | null }) {
  if (!workspaceId) {
    return (
      <EmptyState title="Select a workspace" description="Competitors are tracked per brand." />
    );
  }
  // Remount on switch, so no state from one brand ever survives into another.
  return <Panel key={workspaceId} workspaceId={workspaceId} />;
}

function Panel({ workspaceId }: { workspaceId: string }) {
  const [tab, setTab] = React.useState<TabId>("competitors");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = React.useState(false);
  const bootstrapStarted = React.useRef(false);

  const overview = useCompetitorOverview(workspaceId);
  const discover = useDiscoverCompetitors(workspaceId);
  const add = useAddCompetitor(workspaceId);
  const setStatus = useSetCompetitorStatus(workspaceId);
  const refresh = useRefreshCompetitor(workspaceId);
  const markRead = useMarkUpdatesRead(workspaceId);
  const remove = useRemoveCompetitor(workspaceId);

  const data = overview.data;
  const selected = data?.competitors.find((competitor) => competitor.id === openId) ?? null;

  // Existing workspaces may have completed a Brand DNA scan before this flow
  // existed. Give them the same researched starting set on their first visit.
  React.useEffect(() => {
    if (
      !data ||
      bootstrapStarted.current ||
      !data.researchAvailable ||
      data.competitors.length ||
      data.suggestions.length ||
      data.lastDiscoveryAt
    )
      return;
    const key = `competitors:bootstrap:${workspaceId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Private browsing can block storage; the in-memory guard remains.
    }
    bootstrapStarted.current = true;
    setBootstrapping(true);
    void bootstrapCompetitors({ data: { workspaceId } })
      .then(() => overview.refetch())
      .catch(() => {
        try {
          sessionStorage.removeItem(key);
        } catch {
          // Storage unavailable.
        }
      })
      .finally(() => setBootstrapping(false));
    // The query's data is the trigger; bootstrapStarted prevents repeat calls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, workspaceId]);

  // Opening the feed is the user reading it; nothing stays "new" behind them.
  React.useEffect(() => {
    if (tab === "updates" && (data?.unreadUpdates ?? 0) > 0 && !markRead.isPending) {
      markRead.mutate(null);
    }
    // markRead is stable enough for this: re-running on its identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, data?.unreadUpdates]);

  if (overview.isLoading) {
    return (
      <BrainStage>
        <div aria-busy className="space-y-3">
          <Skeleton className="h-[220px] w-full rounded-[var(--ds-radius-tile)]" />
          <div className="grid gap-3 @3xl:grid-cols-2 @6xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-56 w-full rounded-[var(--ds-radius-tile)]" />
            ))}
          </div>
        </div>
      </BrainStage>
    );
  }

  if (overview.isError) {
    return (
      <ErrorState
        title="We couldn't load your competitors"
        detail={overview.error instanceof Error ? overview.error.message : null}
        onRetry={() => void overview.refetch()}
      />
    );
  }

  if (!data) return null;

  const findButton = (cta?: boolean) => (
    <FeatureGate feature="competitors">
      <button
        type="button"
        onClick={() => {
          setOpenId(null);
          setTab("discover");
          if (data.researchAvailable) discover.mutate();
        }}
        disabled={discover.isPending || bootstrapping || !data.researchAvailable}
        className={cn(
          cta || !data.competitors.length ? cn(dsPrimaryBtn, "studio-cta") : dsGhostBtn,
          "h-10 px-5 text-[13.5px]",
        )}
      >
        {discover.isPending ? (
          <Spinner className="h-4 w-4 animate-spin" />
        ) : (
          <Search className="h-4 w-4" />
        )}
        {discover.isPending ? "Looking" : "Find more"}
        {!discover.isPending && <CostChip action="competitor_discovery" />}
      </button>
    </FeatureGate>
  );

  if (selected) {
    return (
      <section aria-label="Competitors" className="h-full">
        <BrainStage className="max-w-[1100px]">
          <div key={selected.id} className="animate-in fade-in duration-300">
            <CompetitorDetail
              competitor={selected}
              updates={data.updates.filter((update) => update.competitorId === selected.id)}
              onBack={() => setOpenId(null)}
              onRefresh={(full) => refresh.mutate({ competitorId: selected.id, full })}
              onRemove={() => {
                remove.mutate(selected.id);
                setOpenId(null);
              }}
              refreshing={refresh.isPending}
            />
          </div>
        </BrainStage>
      </section>
    );
  }

  const researched = data.competitors.filter((entry) => entry.profileStatus === "ready").length;
  const researching = data.competitors.filter(
    (entry) => entry.profileStatus === "running" || entry.profileStatus === "pending",
  ).length;
  const direct = data.competitors.filter((entry) => entry.relationship === "direct").length;

  let page: React.ReactNode;
  if (tab === "competitors") {
    page = data.competitors.length ? (
      <div className="mt-5 grid gap-3 @3xl:grid-cols-2 @6xl:grid-cols-3">
        {data.competitors.map((competitor) => (
          <CompetitorCard
            key={competitor.id}
            competitor={competitor}
            onOpen={() => setOpenId(competitor.id)}
            onRefresh={() => refresh.mutate({ competitorId: competitor.id })}
            refreshing={refresh.isPending && refresh.variables?.competitorId === competitor.id}
          />
        ))}
        <button
          type="button"
          onClick={() => setTab("discover")}
          className="flex min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-[var(--ds-radius-tile,20px)] border border-dashed border-border/80 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--ds-well-bg)]">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-[14px] font-semibold">Add a competitor</span>
        </button>
      </div>
    ) : (
      <BrainEmpty
        brain="competitors"
        title={bootstrapping ? "Looking for your competitors" : "No competitors yet"}
        line={
          bootstrapping
            ? "Searching from your Brand DNA."
            : "Mellox can find them from your Brand DNA, or add one by its website."
        }
      >
        {bootstrapping ? (
          <Spinner className="h-5 w-5 animate-spin text-primary-ink" />
        ) : (
          <>
            {data.researchAvailable && findButton(true)}
            <button
              type="button"
              onClick={() => setTab("discover")}
              className={cn(dsGhostBtn, "h-10 px-5 text-[13.5px]")}
            >
              <Plus className="h-4 w-4" />
              Add by website
            </button>
          </>
        )}
      </BrainEmpty>
    );
  } else if (tab === "updates") {
    page = (
      <div className="mx-auto mt-5 max-w-[920px]">
        <UpdatesFeed
          updates={data.updates}
          unread={data.unreadUpdates}
          onMarkRead={() => markRead.mutate(null)}
          hasCompetitors={data.competitors.length > 0}
        />
      </div>
    );
  } else {
    page = (
      <div className="mt-5">
        <DiscoverTab
          suggestions={data.suggestions}
          researchAvailable={data.researchAvailable}
          discovering={discover.isPending}
          onDiscover={() => discover.mutate()}
          onTrack={(id) => setStatus.mutate({ competitorId: id, status: "tracked" })}
          onIgnore={(id) => setStatus.mutate({ competitorId: id, status: "ignored" })}
          onAdd={(url) => add.mutateAsync({ url })}
          adding={add.isPending}
          busyId={setStatus.isPending ? (setStatus.variables?.competitorId ?? null) : null}
        />
      </div>
    );
  }

  return (
    <section aria-label="Competitors" className="h-full">
      <BrainStage>
        <BrainHero
          brain="competitors"
          busy={bootstrapping || discover.isPending || researching > 0}
          title={
            <>
              Your <BrainWord brain="competitors">rivals</BrainWord>
            </>
          }
          line={
            data.competitors.length ? "What they launch, price and say." : "Who you're up against."
          }
          orbit={data.competitors.slice(0, 4).map((competitor) => (
            <OrbitChip key={competitor.id}>
              <SiteMark domain={competitor.domain} size={24} />
              <span className="truncate">{competitor.name}</span>
            </OrbitChip>
          ))}
          action={data.researchAvailable && data.competitors.length > 0 ? findButton() : undefined}
          figures={
            !data.competitors.length && !data.suggestions.length
              ? undefined
              : [
                  {
                    label: "Tracked",
                    value: data.competitors.length,
                    icon: Users,
                    onClick: () => setTab("competitors"),
                  },
                  { label: "Direct", value: direct, icon: Target },
                  {
                    label: "New",
                    value: data.unreadUpdates,
                    icon: Bell,
                    attention: data.unreadUpdates > 0,
                    onClick: () => setTab("updates"),
                  },
                  {
                    label: "To review",
                    value: data.suggestions.length,
                    icon: Compass,
                    onClick: () => setTab("discover"),
                  },
                ]
          }
        >
          {researching > 0 && (
            <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <Spinner className="h-3.5 w-3.5 animate-spin" />
              Reading {researching} {researching === 1 ? "website" : "websites"} · {researched} done
            </p>
          )}
        </BrainHero>

        <BrainTabs<TabId>
          label="Competitors"
          value={tab}
          onChange={setTab}
          items={[
            { id: "competitors", label: "Tracked", icon: Users },
            {
              id: "updates",
              label: "Updates",
              icon: Bell,
              count: data.unreadUpdates,
              highlight: true,
            },
            {
              id: "discover",
              label: "Discover",
              icon: Compass,
              count: data.suggestions.length,
              highlight: true,
            },
          ]}
        />

        <div key={tab} className="animate-in fade-in duration-300">
          {page}
        </div>
      </BrainStage>
    </section>
  );
}
