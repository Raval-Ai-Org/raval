"use client";
// Wires Home's Inbox tile and chip: the same free read as the Inbox
// (getEngageHome, shared query key, so opening the Inbox is instant). Reads
// only; both open the Inbox. When the Inbox is off for this workspace (or the
// read failed) the tile shows `fallback` and the chip nothing.
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { emitAppEvent } from "@/lib/app-events";
import { getEngageHome } from "@/lib/engage.functions";
import { inboxHealth } from "@/lib/engage/health";
import type { EngageHome } from "@/lib/engage/contracts";
import { engageKeys } from "../engage-shared";
import {
  InboxChip,
  InboxHomeCard,
  type InboxHomeExchange,
  type InboxHomeState,
} from "./InboxHomeCard";

const clip = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** Home's view of the Inbox (pure). */
export function inboxHomeState(data: EngageHome | undefined): InboxHomeState {
  if (!data) return { kind: "loading" };
  if (!data.connection) return { kind: "connect" };
  const health = inboxHealth(data);
  const state = (id: string) => health.find((h) => h.id === id)?.state;
  const latest: InboxHomeExchange[] = data.comments
    .filter((c) => c.status === "replied" && (c.replyText || c.dmText))
    .sort(
      (a, b) => Date.parse(b.repliedAt ?? b.commentedAt) - Date.parse(a.repliedAt ?? a.commentedAt),
    )
    .slice(0, 4)
    .map((c) => ({
      id: c.id,
      platform: c.platform,
      kind: c.kind,
      said: clip(c.body, 90),
      reply: clip(c.replyText ?? c.dmText ?? "", 110),
      byMox: c.moxState === "replied" || c.autoSent,
    }));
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
  return {
    kind: "live",
    autoReply: data.autoReply,
    waiting: data.counts.waiting,
    answered: data.counts.replied,
    byMox: data.counts.autoReplied,
    channels: {
      facebook: state("facebook") === "ok",
      instagram: state("instagram") === "ok",
      dms: state("messages") === "ok",
    },
    latest,
    asked: (data.voice?.asked ?? []).map((q) => ({ question: q.question, count: q.count })),
    broken,
    fix,
  };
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

export function HomeInbox({
  workspaceId,
  variant = "tile",
  fallback = null,
}: {
  workspaceId: string;
  variant?: "tile" | "chip";
  /** Shown in the tile's place when the Inbox is off or can't be read. */
  fallback?: ReactNode;
}) {
  const home = useEngageHome(workspaceId);
  if (home.error) return variant === "tile" ? <>{fallback}</> : null;
  const state = inboxHomeState(home.data);
  return variant === "chip" ? (
    <InboxChip state={state} onOpen={openInbox} />
  ) : (
    <InboxHomeCard state={state} onOpen={openInbox} />
  );
}
