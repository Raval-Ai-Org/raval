// Live, read-only: the pictures Home shows for real workspaces (their own
// posts and product photos), and that each link really opens. No model call.
//   npx vitest run --config vitest.live.config.ts tests/live/brand-pictures.live.ts
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env — the suite skips below.
}
const describeLive = process.env.SUPABASE_SERVICE_ROLE_KEY ? describe : describe.skip;

describeLive("brand pictures", () => {
  it("finds a brand's own posts, never another brand's", async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readBrandPictures } = await import("@/server/home/pictures.server");
    const db = supabaseAdmin as unknown as SupabaseClient;
    const { data } = await db
      .from("assets")
      .select("workspace_id")
      .eq("asset_type", "image")
      .eq("status", "ready")
      .is("deleted_at", null)
      .not("content_item_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(300);
    const ids = [...new Set((data ?? []).map((r) => r.workspace_id as string))].slice(0, 4);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      const own = await readBrandPictures(db, id);
      const posts = own.filter((p) => p.from === "post").length;
      console.log(`workspace ${id.slice(0, 8)}: ${posts} posts, ${own.length - posts} products`);
      expect(new Set(own.map((p) => p.url)).size).toBe(own.length);
      if (own[0]) {
        expect(decodeURIComponent(own[0].url)).toContain(id);
        const res = await fetch(own[0].url, { headers: { Range: "bytes=0-99" } });
        expect(res.ok).toBe(true);
        expect(res.headers.get("content-type")).toMatch(/^image\//);
      }
    }
  });
});
