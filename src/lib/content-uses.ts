// Tells the server that a person took a finished post: downloaded its picture
// or copied its words. With no social account connected this is how most posts
// are used, so it is what "used" means in the quality and cost reports.
import { authedFetch } from "@/lib/authed-fetch";

export const CONTENT_USES = ["download", "copy"] as const;
export type ContentUse = (typeof CONTENT_USES)[number];

/** Fire and forget: a failed count never gets in the way of the download. */
export function recordContentUse(
  workspaceId: string | null | undefined,
  contentItemId: string | null | undefined,
  kind: ContentUse,
): void {
  if (!workspaceId || !contentItemId) return;
  void authedFetch("/api/content/uses", {
    method: "POST",
    workspaceId,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId, contentItemId, kind }),
    keepalive: true,
  }).catch(() => undefined);
}
