"use client";
// Wires Home's Inbox chip: the same free read as the Inbox (getEngageHome,
// shared query key, so opening the Inbox is instant). It shows nothing when
// the Inbox is off for this workspace, can't be read or needs nobody.
import { useQuery } from "@tanstack/react-query";
import { emitAppEvent } from "@/lib/app-events";
import { getEngageHome } from "@/lib/engage.functions";
import { inboxHealth } from "@/lib/engage/health";
import type { EngageHome } from "@/lib/engage/contracts";
import { engageKeys } from "../engage-shared";
import { InboxChip, type InboxHomeState } from "./InboxChip";

/** Home's view of the Inbox (pure). */
export function inboxHomeState(data: EngageHome | undefined): InboxHomeState {
  if (!data) return { kind: "loading" };
  if (!data.connection) return { kind: "connect" };
  const health = inboxHealth(data);
  const state = (id: string) => health.find((h) => h.id === id)?.state;
  const inactive = data.connection.status !== "active";
  const noPage = state("facebook") !== "ok";
  const readFailed = state("reading") === "warn";
  const broken = inactive || noPage || readFailed;
  // One short thing to do, the most important first. Instagram missing is
  // not "broken": Facebook still answers, so it is a quiet hint.
  const fix = inactive
    ? "Reconnect"
    : noPage
      ? "Pick your Page"
      : readFailed
        ? "Check Inbox"
        : state("instagram") !== "ok"
          ? "Add Instagram"
          : null;
  return { kind: "live", waiting: data.counts.waiting, broken, fix };
}

function useEngageHome(workspaceId: string) {
  return useQuery({
    queryKey: engageKeys.home(workspaceId),
    queryFn: () => getEngageHome({ data: { workspaceId } }),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: false,
  });
}

/** How many people wait for an answer; 0 while unknown or switched off. */
export function useInboxWaiting(workspaceId: string): number {
  return useEngageHome(workspaceId).data?.counts.waiting ?? 0;
}

const openInbox = () => emitAppEvent("open:inbox");

export function HomeInbox({ workspaceId }: { workspaceId: string }) {
  const home = useEngageHome(workspaceId);
  if (home.error) return null;
  return <InboxChip state={inboxHomeState(home.data)} onOpen={openInbox} />;
}
