"use client";

// Posts that wait for a person's OK, on Home. The web and both phone apps read
// this one list, and it is read again every minute, on return to the app and
// after any change, so a post approved on one screen leaves the others.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppEvent } from "@/hooks/use-app-event";
import { emitAppEvent } from "@/lib/app-events";
import {
  goesOut,
  withoutPosts,
  type WaitingPost,
  type WaitingPosts,
} from "@/lib/approvals/waiting";
import { decideAutopilotAction, getWaitingPosts } from "@/lib/autopilot.functions";
import { toast } from "@/lib/toast";
import { autopilotKeys } from "../autopilot/hooks";
import { pulseKeys } from "../pulse/use-pulse";

/** How long Skip can be taken back. Nothing is sent before it passes. */
const UNDO_MS = 5_000;

/** Decided here, not settled on the server yet: a read in between hides them. */
const decided = new Set<string>();

export type WaitingPostsHandlers = {
  approve: (post: WaitingPost) => void;
  skip: (post: WaitingPost) => void;
};

export function useWaitingPosts(workspaceId: string, enabled: boolean) {
  const client = useQueryClient();
  const key = autopilotKeys.waiting(workspaceId);
  const list = useQuery({
    queryKey: key,
    enabled,
    staleTime: 15_000,
    retry: false,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => withoutPosts(await getWaitingPosts({ data: { workspaceId } }), decided),
  });
  const reread = () => void client.invalidateQueries({ queryKey: key });
  useAppEvent("content:changed", reread);
  useAppEvent("approvals:changed", reread);

  const hide = async (post: WaitingPost) => {
    decided.add(post.actionId);
    // A read already on its way would bring the post back for a moment.
    await client.cancelQueries({ queryKey: key });
    client.setQueryData<WaitingPosts>(key, (now) => now && withoutPosts(now, decided));
  };
  const bringBack = (post: WaitingPost) => {
    decided.delete(post.actionId);
    reread();
  };
  const send = async (post: WaitingPost, decision: "approve" | "skip") => {
    try {
      await decideAutopilotAction({ data: { workspaceId, actionId: post.actionId, decision } });
      decided.delete(post.actionId);
      if (decision === "approve")
        toast.success("Approved", {
          id: `approved:${post.actionId}`,
          description: post.plannedFor ? `Planned for ${goesOut(post.plannedFor)}.` : undefined,
        });
      void client.invalidateQueries({ queryKey: autopilotKeys.all(workspaceId) });
      void client.invalidateQueries({ queryKey: pulseKeys.all(workspaceId) });
      emitAppEvent("content:changed");
    } catch (e) {
      bringBack(post);
      toast.error("That didn't go through", {
        description: e instanceof Error && e.message ? e.message : "Try again.",
      });
    }
  };

  const handlers: WaitingPostsHandlers = {
    approve: (post) => void hide(post).then(() => send(post, "approve")),
    skip: (post) => {
      void hide(post);
      const timer = window.setTimeout(() => void send(post, "skip"), UNDO_MS);
      toast("Skipped", {
        id: `skipped:${post.actionId}`,
        duration: UNDO_MS - 500,
        action: {
          label: "Undo",
          onClick: () => {
            window.clearTimeout(timer);
            bringBack(post);
          },
        },
      });
    },
  };
  return { list: list.data ?? null, ...handlers };
}
