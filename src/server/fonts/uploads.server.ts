import "server-only";
// Uploaded brand fonts (Round 10): store a file, list the brand's uploads with
// signed links for the browser preview. The route checks the role; this file
// checks the bytes and the paths. Rules: src/lib/brand-look/font-uploads.ts.
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  FONT_UPLOAD_MAX_BYTES,
  cleanFontFamily,
  sniffFontFormat,
  uploadedFontPath,
  uploadsOf,
  type UploadedFont,
} from "@/lib/brand-look/font-uploads";
import { HttpError } from "@/server/http-error";
import {
  ASSET_BUCKET,
  isR2StorageEnabled,
  r2AssetPath,
  signStoragePaths,
  uploadAssetObject,
} from "@/server/assets/storage.server";
import { readBrandDna } from "@/server/workspaces/brand-dna.server";
import { invalidateBrandFonts } from "./font-data.server";

const admin = () => supabaseAdmin as unknown as SupabaseClient;

const CONTENT_TYPE = {
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
} as const;

export type StoredFont = UploadedFont & { url: string | null };

/**
 * Keep one font file for the workspace. The format is read from the bytes,
 * the person must have ticked that they may use it, and the file stays under
 * the workspace's own fonts folder. The look is saved by the caller (the
 * browser adds the returned entry to `typography.uploads`); every server read
 * re-checks the path.
 */
export async function storeFontUpload(args: {
  workspaceId: string;
  file: File;
  family?: string | null;
  licensed: boolean;
}): Promise<StoredFont> {
  if (!args.licensed)
    throw new HttpError(422, "Tick that your brand may use this font before uploading it.");
  if (args.file.size > FONT_UPLOAD_MAX_BYTES)
    throw new HttpError(413, "Font files must be 2 MB or smaller.");
  const bytes = new Uint8Array(await args.file.arrayBuffer());
  if (bytes.byteLength > FONT_UPLOAD_MAX_BYTES)
    throw new HttpError(413, "Font files must be 2 MB or smaller.");
  const format = sniffFontFormat(bytes);
  if (!format) throw new HttpError(422, "Upload a WOFF2, WOFF, TTF or OTF font file.");
  const family = cleanFontFamily(args.family || args.file.name);
  if (!family) throw new HttpError(422, "Give the font a name.");
  const id = randomUUID();
  let path: string;
  if (isR2StorageEnabled()) {
    path = r2AssetPath(args.workspaceId, id, `font.${format}`);
    await uploadAssetObject(path, bytes, CONTENT_TYPE[format]);
  } else {
    path = uploadedFontPath(args.workspaceId, id, format);
    const { error } = await admin()
      .storage.from(ASSET_BUCKET)
      .upload(path, bytes, { contentType: CONTENT_TYPE[format], upsert: false });
    if (error) throw new Error(`Font upload failed: ${error.message}`);
  }
  invalidateBrandFonts(args.workspaceId);
  const url = (await signStoragePaths(admin(), [path], 3600)).get(path) ?? null;
  return { id, family, path, format, url };
}

/** The brand's uploads (from the stored look, paths re-checked) with signed links. */
export async function listFontUploads(workspaceId: string): Promise<StoredFont[]> {
  const stored = await readBrandDna(admin(), workspaceId);
  const type = (
    stored?.dna as { look?: { visual?: { typography?: { uploads?: unknown } } } } | undefined
  )?.look?.visual?.typography;
  const uploads = uploadsOf(type?.uploads, workspaceId);
  if (!uploads.length) return [];
  const signed = await signStoragePaths(
    admin(),
    uploads.map((u) => u.path),
    3600,
  ).catch(() => new Map<string, string>());
  return uploads.map((u) => ({ ...u, url: signed.get(u.path) ?? null }));
}
