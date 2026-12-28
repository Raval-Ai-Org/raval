// The posts that wait for a person's OK (Autopilot's and campaigns' alike),
// for Home. One free read with the caller's own client (RLS) for one verified
// workspace id; it starts nothing.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MAX_WAITING_POSTS,
  presentWaiting,
  waitingPaths,
  type WaitingActionRow,
  type WaitingContentRow,
  type WaitingPosts,
} from "@/lib/approvals/waiting";
import { signStoragePaths } from "@/server/assets/storage.server";

export async function readWaitingPosts(
  client: SupabaseClient,
  workspaceId: string,
  canEdit: boolean,
): Promise<WaitingPosts> {
  const steps = (status: "needs_approval" | "proposed", head = false) =>
    client
      .from("autopilot_actions")
      .select("id, title, platform, content_type, planned_for, content_item_ids", {
        count: "exact",
        head,
      })
      .eq("workspace_id", workspaceId)
      .eq("kind", "content")
      .eq("status", status);
  const [made, planned] = await Promise.all([
    steps("needs_approval")
      .order("planned_for", { ascending: true, nullsFirst: false })
      .limit(MAX_WAITING_POSTS),
    steps("proposed", true),
  ]);
  if (made.error) throw new Error(made.error.message);
  const actions = (made.data ?? []) as WaitingActionRow[];
  const ids = actions.flatMap((a) => a.content_item_ids?.slice(0, 1) ?? []);
  let content: WaitingContentRow[] = [];
  if (ids.length) {
    const read = await client
      .from("content_items")
      .select("id, title, body, media_url, meta")
      .eq("workspace_id", workspaceId)
      .in("id", ids);
    if (read.error) throw new Error(read.error.message);
    content = (read.data ?? []) as WaitingContentRow[];
  }
  // A picture that can't be signed leaves the words; it never hides the post.
  const signed = await signStoragePaths(
    client,
    content.flatMap((c) => waitingPaths(c.meta, workspaceId).slice(0, 1)),
    6 * 3600,
  ).catch(() => new Map<string, string>());
  const posts = presentWaiting({ workspaceId, actions, content, signed });
  return {
    posts,
    total: Math.max(posts.length, (made.count ?? actions.length) - (actions.length - posts.length)),
    planned: planned.count ?? 0,
    canEdit,
  };
}
