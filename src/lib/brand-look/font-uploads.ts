// Uploaded brand fonts (Round 10). Pure and browser-safe.
//
// A person may upload the brand's own font (woff2, woff, ttf or otf, up to
// FONT_UPLOAD_MAX_BYTES) after ticking that they may use it. The file is kept
// in the workspace's storage under `workspace/<id>/assets/fonts/`, and the
// look lists it on `dna.look.visual.typography.uploads`. That list is
// user-editable, so every server read checks the path again
// (`isUploadedFontPath`) before a byte is downloaded.
import { isWorkspaceStoragePath, workspaceStoragePrefix } from "@/lib/workspace/storage-path";

export const FONT_UPLOAD_MAX_BYTES = 2 * 1024 * 1024;
export const MAX_FONT_UPLOADS = 6;

export type FontFileFormat = "woff2" | "woff" | "ttf" | "otf";

export type UploadedFont = {
  id: string;
  family: string;
  path: string;
  format: FontFileFormat;
};

export const FONT_UPLOAD_ACCEPT = ".woff2,.woff,.ttf,.otf";

/** The font's format read from its first bytes (never from its name). */
export function sniffFontFormat(bytes: Uint8Array): FontFileFormat | null {
  if (bytes.length < 12) return null;
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (tag === "wOF2") return "woff2";
  if (tag === "wOFF") return "woff";
  if (tag === "OTTO") return "otf";
  if (tag === "true" || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0))
    return "ttf";
  return null;
}

/** Formats satori (code-drawn slides, overlays, video text) can read. */
export function drawableFormat(format: FontFileFormat): boolean {
  return format !== "woff2";
}

export function fontStoragePrefix(workspaceId: string): string {
  return `${workspaceStoragePrefix(workspaceId)}fonts/`;
}

/** The storage key for a new upload (id is a uuid made on the server). */
export function uploadedFontPath(workspaceId: string, id: string, format: FontFileFormat): string {
  return `${fontStoragePrefix(workspaceId)}${id}.${format}`;
}

/** Supabase: `fonts/<uuid>.<ext>`; R2: `r2/<uuid>/font.<ext>` (after the assets prefix). */
const PATH_RE =
  /^(?:fonts\/[0-9a-f-]{36}\.(?:woff2|woff|ttf|otf)|r2\/[0-9a-f-]{36}\/font\.(?:woff2|woff|ttf|otf))$/;

/** A stored upload path belongs to this workspace's fonts and is well formed. */
export function isUploadedFontPath(path: unknown, workspaceId: string | null | undefined) {
  if (!isWorkspaceStoragePath(path, workspaceId)) return false;
  const rest = (path as string).slice(workspaceStoragePrefix(workspaceId!).length);
  return PATH_RE.test(rest);
}

/**
 * A family name for an upload, from what the person typed or the file name:
 * letters, digits, spaces and dashes, at most 60 characters.
 */
export function cleanFontFamily(raw: string | null | undefined): string {
  return (raw ?? "")
    .replace(/\.(woff2?|ttf|otf)$/i, "")
    .replace(/[-_](regular|bold|medium|light|black|semibold|italic|book|heavy|thin)\b/gi, "")
    .replace(/[^\p{L}\p{N} -]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/** The well-formed uploads of a stored look (user-editable data, re-checked). */
export function uploadsOf(raw: unknown, workspaceId: string): UploadedFont[] {
  if (!Array.isArray(raw)) return [];
  const out: UploadedFont[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const u = item as Record<string, unknown>;
    const family = cleanFontFamily(typeof u.family === "string" ? u.family : "");
    const format = u.format as FontFileFormat;
    if (
      typeof u.id !== "string" ||
      !family ||
      !["woff2", "woff", "ttf", "otf"].includes(format) ||
      !isUploadedFontPath(u.path, workspaceId) ||
      !(u.path as string).endsWith(`.${format}`)
    )
      continue;
    out.push({ id: u.id, family, path: u.path as string, format });
    if (out.length >= MAX_FONT_UPLOADS) break;
  }
  return out;
}
