// site-shots.server.ts — which brands' website pictures are worth showing.
//
// The public screenshot service answers for every site, also with a picture of
// "Access denied" or an empty page. A browser can't look inside another site's
// picture, so it is measured here once and the Projects page only shows the
// ones that really show a website. Free; any failure just leaves the brand's
// own colour and logo.
import "server-only";
import sharp from "sharp";
import { siteShotUrl } from "@/lib/workspace/brand-list";
import { safeFetch } from "@/server/safe-fetch";

type Verdict = "ready" | "blank";
export type SiteShots = {
  /** Domains whose picture shows a real page. */
  ready: string[];
  /** Domains still being photographed: worth asking again soon. */
  pending: string[];
};

const KEEP_MS = 24 * 3_600_000;
const CACHE_MAX = 2_000;
const AT_ONCE = 6;
const DEADLINE_MS = 12_000;
const cache = new Map<string, { verdict: Verdict; at: number }>();

/** Above this share of one flat tone, a page is empty or an error message. */
const FLAT = 0.9;

/** null: not a finished screenshot (the service sends a small stand-in first). */
export async function judgeShot(bytes: Uint8Array): Promise<Verdict | null> {
  const image = sharp(bytes);
  const { width = 0 } = await image.metadata();
  if (width < 600) return null;
  const grey = await image.resize(64, 48, { fit: "fill" }).greyscale().raw().toBuffer();
  const tones = new Array<number>(256).fill(0);
  for (const v of grey) tones[v] += 1;
  let most = 0;
  for (let t = 0; t < 256; t += 1) {
    let near = 0;
    for (let n = Math.max(0, t - 5); n <= Math.min(255, t + 5); n += 1) near += tones[n];
    most = Math.max(most, near);
  }
  return most / grey.length > FLAT ? "blank" : "ready";
}

async function look(domain: string): Promise<Verdict | null> {
  try {
    const res = await safeFetch(siteShotUrl(domain), {
      timeoutMs: 6_000,
      maxBytes: 2_000_000,
      onOverflow: "error",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; MelloxBot/1.0)" },
    });
    return res.ok ? await judgeShot(res.bytes) : null;
  } catch {
    return null;
  }
}

export async function readSiteShots(domains: readonly string[]): Promise<SiteShots> {
  const now = Date.now();
  const wanted = [...new Set(domains)];
  const verdicts = new Map<string, Verdict>();
  const queue = wanted.filter((d) => {
    const hit = cache.get(d);
    if (!hit || now - hit.at > KEEP_MS) return true;
    verdicts.set(d, hit.verdict);
    return false;
  });
  const worker = async () => {
    while (queue.length && Date.now() - now < DEADLINE_MS) {
      const domain = queue.shift()!;
      const verdict = await look(domain);
      if (!verdict) continue;
      verdicts.set(domain, verdict);
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
      cache.set(domain, { verdict, at: Date.now() });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return {
    ready: wanted.filter((d) => verdicts.get(d) === "ready"),
    pending: wanted.filter((d) => !verdicts.has(d)),
  };
}
