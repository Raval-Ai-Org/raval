import "server-only";
// font-data.server.ts — the one place code-drawn text gets its font files
// (carousel slides, the headline overlay, Story frames, captions and video
// text). Round 10.
//
// Order, per family and weight:
//   1. the brand's uploaded file, when the workspace's heading or body font is
//      an upload (path re-checked against the workspace, `uploadsOf`);
//   2. memory (per process);
//   3. a bundled copy in `public/fonts/bundled/` (scripts/fonts/bundle-fonts.mjs);
//   4. the disk cache under the OS temp dir (`FONT_CACHE_DIR` overrides);
//   5. Google Fonts once, through safeFetch, then written to the disk cache.
// So drawing never waits on fonts.googleapis after the first time, and a
// Google outage leaves cached faces working. A family that can't be loaded
// gives no faces: the caller keeps its fallback (never a crash).
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  SCRIPT_PAIRS,
  catalogFont,
  fontKey,
  fontSupports,
  isSingleWeight,
  nearestCatalogFont,
  type FontScript,
} from "@/lib/brand-look/fonts";
import { drawableFormat, uploadsOf, type UploadedFont } from "@/lib/brand-look/font-uploads";
import { safeFetch } from "@/server/safe-fetch";
import { getRequestScope } from "@/server/request-context";

export type FontFace = { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" };

// An old Safari gets plain TrueType files; satori can't read woff2.
const TTF_UA =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";
const FONT_MAX_BYTES = 4 * 1024 * 1024;
/** CJK faces are large whole files. */
const CJK_MAX_BYTES = 16 * 1024 * 1024;
const CJK: readonly FontScript[] = [
  "japanese",
  "korean",
  "chinese-simplified",
  "chinese-traditional",
];

/** Disk cache folder, or null when off (tests stay offline and repeatable). */
export function fontCacheDir(): string | null {
  const set = process.env.FONT_CACHE_DIR?.trim();
  if (set) return set === "off" ? null : set;
  if (process.env.VITEST) return null;
  return join(tmpdir(), "mellox-fonts");
}

function bundledDir(): string | null {
  if (process.env.VITEST && !process.env.FONT_CACHE_DIR) return null;
  return join(process.cwd(), "public", "fonts", "bundled");
}

/** File name for one family and weight: `noto-sans-jp-700.ttf`. Pure. */
export function fontFileName(family: string, weight: 400 | 700): string {
  const slug = family
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${weight}.ttf`;
}

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

async function readLocal(family: string, weight: 400 | 700): Promise<ArrayBuffer | null> {
  for (const dir of [bundledDir(), fontCacheDir()]) {
    if (!dir) continue;
    try {
      const bytes = await readFile(join(dir, fontFileName(family, weight)));
      if (bytes.byteLength > 0) return toArrayBuffer(bytes);
    } catch {
      // not there
    }
  }
  return null;
}

async function writeCache(family: string, weight: 400 | 700, data: ArrayBuffer) {
  const dir = fontCacheDir();
  if (!dir) return;
  try {
    await mkdir(dir, { recursive: true });
    const file = join(dir, fontFileName(family, weight));
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, Buffer.from(data));
    await rename(tmp, file);
  } catch (error) {
    console.warn("[fonts] cache write skipped", error instanceof Error ? error.message : error);
  }
}

/** Google's TrueType files for a catalogue family, by weight (network). */
async function fetchGoogle(family: string): Promise<Map<400 | 700, ArrayBuffer>> {
  const known = catalogFont(family)!;
  const single =
    known.category === "display" ||
    known.category === "handwriting" ||
    isSingleWeight(known.family);
  const name = known.family.replace(/ /g, "+");
  const css = await safeFetch(
    `https://fonts.googleapis.com/css2?family=${name}${single ? "" : ":wght@400;700"}`,
    { headers: { "User-Agent": TTF_UA }, timeoutMs: 8_000, maxBytes: 200_000 },
  );
  const out = new Map<400 | 700, ArrayBuffer>();
  if (!css.ok) return out;
  const maxBytes = known.scripts.some((s) => CJK.includes(s)) ? CJK_MAX_BYTES : FONT_MAX_BYTES;
  const blocks = css.text().match(/@font-face\s*{[^}]*}/g) ?? [];
  for (const block of blocks) {
    const url = block.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(?:ttf|otf))\)/)?.[1];
    if (!url) continue;
    const weight = Number(block.match(/font-weight:\s*(\d+)/)?.[1] ?? 400) >= 600 ? 700 : 400;
    if (out.has(weight)) continue;
    const file = await safeFetch(url, { timeoutMs: 15_000, maxBytes, onOverflow: "error" });
    if (!file.ok || !file.bytes.byteLength) continue;
    out.set(weight, toArrayBuffer(file.bytes));
  }
  return out;
}

/** Both weights of a catalogue family (local first, then Google once). */
async function catalogueFaces(family: string): Promise<FontFace[]> {
  const known = catalogFont(family);
  if (!known) return [];
  const weights: Array<400 | 700> = [400, 700];
  const local = await Promise.all(weights.map((w) => readLocal(known.family, w)));
  const faces: FontFace[] = [];
  weights.forEach((weight, i) => {
    const data = local[i];
    if (data) faces.push({ name: known.family, data, weight, style: "normal" });
  });
  // A single-weight face is cached as one file; the other weight reuses it.
  if (!faces.length) {
    const fetched = await fetchGoogle(known.family);
    for (const [weight, data] of fetched) {
      faces.push({ name: known.family, data, weight, style: "normal" });
      await writeCache(known.family, weight, data);
    }
  }
  if (faces.length === 1) faces.push({ ...faces[0], weight: faces[0].weight === 400 ? 700 : 400 });
  return faces;
}

const memory = new Map<string, Promise<FontFace[]>>();

function cachedFaces(key: string, load: () => Promise<FontFace[]>): Promise<FontFace[]> {
  let hit = memory.get(key);
  if (!hit) {
    hit = load().catch((error) => {
      console.warn("[fonts] unavailable", key, error instanceof Error ? error.message : error);
      return [] as FontFace[];
    });
    memory.set(key, hit);
    // A failed load is tried again next time, not remembered forever.
    void hit.then((faces) => {
      if (!faces.length) memory.delete(key);
    });
  }
  return hit;
}

/* ── Uploaded brand fonts ────────────────────────────────────────────────── */

type BrandUploads = { uploads: UploadedFont[]; roles: string[] };
const uploadsCache = new Map<string, { at: number; value: Promise<BrandUploads> }>();
const UPLOADS_TTL_MS = 60_000;

/** Forget a workspace's uploads (after an upload or a look save). */
export function invalidateBrandFonts(workspaceId: string) {
  uploadsCache.delete(workspaceId);
}

async function readBrandUploads(workspaceId: string): Promise<BrandUploads> {
  const [{ supabaseAdmin }, { readBrandDna }] = await Promise.all([
    import("@/integrations/supabase/client.server"),
    import("@/server/workspaces/brand-dna.server"),
  ]);
  const stored = await readBrandDna(supabaseAdmin as never, workspaceId);
  const dna = (stored?.dna ?? {}) as {
    fonts?: unknown;
    look?: { visual?: { typography?: Record<string, unknown> } };
  };
  const type = dna.look?.visual?.typography ?? {};
  const uploads = uploadsOf(type.uploads, workspaceId);
  const roles = [
    type.heading,
    type.body,
    type.scriptHeading,
    type.scriptBody,
    ...(Array.isArray(dna.fonts) ? dna.fonts.slice(0, 3) : []),
  ].filter((f): f is string => typeof f === "string" && !!f.trim());
  return { uploads, roles };
}

function brandUploads(workspaceId: string): Promise<BrandUploads> {
  const hit = uploadsCache.get(workspaceId);
  if (hit && Date.now() - hit.at < UPLOADS_TTL_MS) return hit.value;
  const value = readBrandUploads(workspaceId).catch(() => ({ uploads: [], roles: [] }));
  uploadsCache.set(workspaceId, { at: Date.now(), value });
  return value;
}

/**
 * The upload that stands for `family` in this brand: the upload itself, or
 * the catalogue face its name was mapped to for the browser preview
 * (`carouselFont` → `nearestCatalogFont`) when that upload is one of the
 * brand's chosen fonts. Pure.
 */
export function uploadFor(family: string, brand: BrandUploads): UploadedFont | null {
  const key = fontKey(family);
  const usable = brand.uploads.filter((u) => drawableFormat(u.format));
  const direct = usable.find((u) => fontKey(u.family) === key);
  if (direct) return direct;
  const chosen = new Set(brand.roles.map(fontKey));
  return (
    usable.find(
      (u) => chosen.has(fontKey(u.family)) && fontKey(nearestCatalogFont(u.family).family) === key,
    ) ?? null
  );
}

async function uploadFaces(workspaceId: string, upload: UploadedFont): Promise<FontFace[]> {
  const [{ supabaseAdmin }, { downloadAssetObject }] = await Promise.all([
    import("@/integrations/supabase/client.server"),
    import("@/server/assets/storage.server"),
  ]);
  const file = await downloadAssetObject(supabaseAdmin as never, upload.path);
  if (file.error || !file.data) return [];
  const data = await file.data.arrayBuffer();
  if (!data.byteLength) return [];
  return [400, 700].map((weight) => ({
    name: upload.family,
    data,
    weight: weight as 400 | 700,
    style: "normal" as const,
  }));
}

/* ── Public API ──────────────────────────────────────────────────────────── */

/**
 * Faces for these families, ready for satori (`ImageResponse({ fonts })`).
 * With a workspace (passed, or the verified one in the request scope), a
 * family that is the brand's upload is drawn from the uploaded file under the
 * name asked for, so the caller's `fontFamily` keeps working.
 */
export async function loadFontFaces(
  families: Array<string | null | undefined>,
  opts: { workspaceId?: string | null } = {},
): Promise<FontFace[]> {
  const list = [...new Set(families.filter((f): f is string => !!f && !!f.trim()))];
  const workspaceId = opts.workspaceId ?? getRequestScope().workspaceId ?? null;
  const brand = workspaceId ? await brandUploads(workspaceId) : null;
  const faces = await Promise.all(
    list.map(async (family) => {
      const upload = brand && workspaceId ? uploadFor(family, brand) : null;
      if (upload && workspaceId) {
        const own = await cachedFaces(`upload:${upload.path}`, () =>
          uploadFaces(workspaceId, upload),
        );
        if (own.length) return own.map((f) => ({ ...f, name: family }));
      }
      return cachedFaces(`google:${fontKey(family)}`, () => catalogueFaces(family));
    }),
  );
  return faces.flat();
}

/**
 * One face's bytes, for callers that draw text themselves (video hook text,
 * captions). With a script the face must set it; otherwise the script's own
 * default face is used (`SCRIPT_PAIRS`: the headline face for 600+, the text
 * face below). Null when nothing can be loaded.
 */
export async function fontDataFor(
  family: string | null | undefined,
  weight = 700,
  script?: FontScript | null,
  opts: { workspaceId?: string | null } = {},
): Promise<{ name: string; data: ArrayBuffer; weight: 400 | 700 } | null> {
  const want: 400 | 700 = weight >= 600 ? 700 : 400;
  let pick = family?.trim() || "";
  if (script && script !== "latin" && (!pick || !fontSupports(pick, script))) {
    const pair = SCRIPT_PAIRS[script];
    pick = want === 700 ? pair.heading : pair.body;
  }
  if (!pick) pick = "Inter";
  const faces = await loadFontFaces([pick], opts);
  const face = faces.find((f) => f.weight === want) ?? faces[0];
  return face ? { name: face.name, data: face.data, weight: face.weight } : null;
}
