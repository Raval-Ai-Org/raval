// The brand's own pictures for Home's cards (src/lib/home/brand-pictures.ts):
// its newest finished posts and its product photos, read with the caller's own
// client (RLS) for one verified workspace id. Free; it starts nothing.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isWorkingFile } from "@/lib/assets/working-files";
import type { OwnPicture } from "@/lib/home/brand-pictures";
import { isWorkspaceStoragePath } from "@/lib/workspace/storage-path";
import { signStoragePaths } from "@/server/assets/storage.server";

const MAX_POSTS = 14;
const MAX_PRODUCTS = 6;

type Row = {
  id: string;
  storage_path: string | null;
  thumbnail_path: string | null;
  metadata: unknown;
  content_item_id: string | null;
};
const COLUMNS = "id, storage_path, thumbnail_path, metadata, content_item_id";

export async function readBrandPictures(
  client: SupabaseClient,
  workspaceId: string,
): Promise<OwnPicture[]> {
  const images = (columns = COLUMNS) =>
    client
      .from("assets")
      .select(columns)
      .eq("workspace_id", workspaceId)
      .eq("asset_type", "image")
      .eq("status", "ready")
      .is("deleted_at", null);
  const [made, catalogue] = await Promise.all([
    // A post the team turned down, or one that failed, is not the brand's picture.
    images(`${COLUMNS}, content_items!inner(status)`)
      .not("content_items.status", "in", "(rejected,failed)")
      .order("created_at", { ascending: false })
      .limit(60),
    client
      .from("workspace_products")
      .select("name, primary_asset_id, image_asset_ids")
      .eq("workspace_id", workspaceId)
      .eq("status", "active")
      .order("position", { ascending: true })
      .limit(MAX_PRODUCTS),
  ]);
  if (made.error) throw new Error(made.error.message);

  const productNames = new Map<string, string>();
  for (const p of (catalogue.data ?? []) as {
    name: string;
    primary_asset_id: string | null;
    image_asset_ids: string[] | null;
  }[]) {
    const id = p.primary_asset_id ?? p.image_asset_ids?.[0];
    if (id && !productNames.has(id)) productNames.set(id, p.name);
  }
  const productIds = [...productNames.keys()];
  const photos = productIds.length ? await images().in("id", productIds) : { data: [] };

  const path = (r: Row) => r.thumbnail_path ?? r.storage_path;
  const usable = (r: Row) => isWorkspaceStoragePath(path(r), workspaceId);
  // One picture per post: a post remade three times is still one post.
  const seen = new Set<string>();
  const posts = ((made.data ?? []) as unknown as Row[])
    .filter((r) => usable(r) && !isWorkingFile(r.metadata))
    .filter((r) => !seen.has(r.content_item_id!) && seen.add(r.content_item_id!))
    .slice(0, MAX_POSTS);
  const products = ((photos.data ?? []) as unknown as Row[]).filter(usable);

  const signed = await signStoragePaths(
    client,
    [...posts, ...products].map((r) => path(r)!),
    6 * 3600,
  );
  const present = (rows: Row[], from: OwnPicture["from"]) =>
    rows.flatMap((r) => {
      const url = signed.get(path(r)!);
      const name = from === "product" ? productNames.get(r.id) : undefined;
      return url ? [{ url, from, ...(name ? { name } : {}) }] : [];
    });
  return [...present(posts, "post"), ...present(products, "product")];
}
