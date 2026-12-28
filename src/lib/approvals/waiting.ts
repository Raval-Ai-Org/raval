// Posts Mox made that wait for a person's OK, for the approvals row on Home
// (the web and both phone apps draw the same one). Pure and browser-safe: the
// server reads rows that exist, this shapes them. Approving stays where it
// always was (`decideAutopilotAction`); nothing here decides anything.
import { isWorkspaceStoragePath } from "@/lib/workspace/storage-path";

/** The soonest ones are on screen; the rest are one press away. */
export const MAX_WAITING_POSTS = 12;
const MAX_WORDS = 280;

export type WaitingPost = {
  /** The step a person decides on. */
  actionId: string;
  /** The post itself, to open and edit it. */
  contentItemId: string;
  title: string;
  words: string;
  platform: string | null;
  contentType: string | null;
  plannedFor: string | null;
  campaign: string | null;
  media: { url: string; kind: "image" | "video"; count: number } | null;
};

export type WaitingPosts = {
  posts: WaitingPost[];
  /** Every made post that waits, also the ones not in `posts`. */
  total: number;
  /** Planned posts (not made yet) whose plan waits for an OK. */
  planned: number;
  canEdit: boolean;
};

export type WaitingActionRow = {
  id: string;
  title: string | null;
  platform: string | null;
  content_type: string | null;
  planned_for: string | null;
  content_item_ids: string[] | null;
};
export type WaitingContentRow = {
  id: string;
  title: string | null;
  body: string | null;
  media_url: string | null;
  meta: Record<string, unknown> | null;
};

/** The post's own files. `meta` is user-editable, so every path is checked. */
export function waitingPaths(meta: WaitingContentRow["meta"], workspaceId: string): string[] {
  const many = Array.isArray(meta?.asset_storage_paths) ? meta.asset_storage_paths : [];
  return (many.length ? many : [meta?.asset_storage_path]).filter(
    (p): p is string => typeof p === "string" && isWorkspaceStoragePath(p, workspaceId),
  );
}

export function presentWaiting({
  workspaceId,
  actions,
  content,
  signed,
}: {
  workspaceId: string;
  actions: WaitingActionRow[];
  content: WaitingContentRow[];
  signed: ReadonlyMap<string, string>;
}): WaitingPost[] {
  const byId = new Map(content.map((c) => [c.id, c]));
  return actions.flatMap((action): WaitingPost[] => {
    const item = byId.get(action.content_item_ids?.[0] ?? "");
    // Its draft was deleted: there is nothing left to look at or approve.
    if (!item) return [];
    const paths = waitingPaths(item.meta, workspaceId);
    const url =
      (paths[0] && signed.get(paths[0])) ||
      (item.media_url && /^https:\/\//.test(item.media_url) ? item.media_url : null);
    const words = (item.body ?? "").replace(/\s+/g, " ").trim();
    return [
      {
        actionId: action.id,
        contentItemId: item.id,
        title: (item.title || action.title || "Untitled post").trim(),
        words: words.length > MAX_WORDS ? `${words.slice(0, MAX_WORDS - 1).trimEnd()}…` : words,
        platform: action.platform,
        contentType: action.content_type,
        plannedFor: action.planned_for,
        campaign:
          typeof item.meta?.campaign_name === "string" ? item.meta.campaign_name.trim() : null,
        media: url
          ? {
              url,
              kind: item.meta?.media_type === "video" ? "video" : "image",
              count: Math.max(1, paths.length),
            }
          : null,
      },
    ];
  });
}

/** The list without the posts this person just decided on. */
export function withoutPosts(list: WaitingPosts, gone: ReadonlySet<string>): WaitingPosts {
  const posts = list.posts.filter((p) => !gone.has(p.actionId));
  return { ...list, posts, total: list.total - (list.posts.length - posts.length) };
}

/** "Today, 09:00", "Tomorrow, 18:30", "Thu 1 Jan, 09:00", in the reader's own time. */
export function goesOut(iso: string | null, now = new Date()): string {
  const at = iso ? new Date(iso) : null;
  if (!at || Number.isNaN(at.getTime())) return "No date yet";
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(at) - midnight(now)) / 86_400_000);
  const day =
    days === 0
      ? "Today"
      : days === 1
        ? "Tomorrow"
        : at.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  return `${day}, ${at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
}
