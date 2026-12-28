import { expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env: skipped below.
}
const URL_ = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Home's approvals read, on real rows. Reads only; prints counts, never words. */
it.skipIf(!URL_ || !KEY)(
  "reads the posts that wait for a person",
  async () => {
    const { readWaitingPosts } = await import("@/server/approvals/waiting.server");
    const client = createClient(URL_!, KEY!);
    const none = await readWaitingPosts(client, "11111111-1111-4111-8111-111111111111", false);
    expect(none).toEqual({ posts: [], total: 0, planned: 0, canEdit: false });

    const { data, error } = await client
      .from("autopilot_actions")
      .select("workspace_id")
      .eq("kind", "content")
      .eq("status", "needs_approval")
      .limit(200);
    expect(error).toBeNull();
    const ids = [...new Set((data ?? []).map((r) => r.workspace_id as string))].slice(0, 3);
    console.log(`${ids.length} workspaces with waiting posts checked`);
    for (const id of ids) {
      const list = await readWaitingPosts(client, id, true);
      expect(list.total).toBeGreaterThanOrEqual(list.posts.length);
      const media = list.posts.flatMap((p) => (p.media ? [p.media.url] : []));
      console.log({ total: list.total, shown: list.posts.length, pictures: media.length });
      if (media[0])
        expect((await fetch(media[0], { headers: { range: "bytes=0-9" } })).ok).toBe(true);
    }
  },
  40_000,
);
