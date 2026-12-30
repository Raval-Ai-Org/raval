// image-funds.server.ts — is there money to draw a picture right now?
//
// OpenRouter holds each picture's worst-case cost before drawing it, so a low
// account balance refuses every picture with a 402 in about a second (the
// 2026-11-19 failures: $1.21 left, every Studio image refused twice, then
// failed with "not available"). Each of those jobs had already paid for its
// writer step and kept the person waiting ~40 s for nothing.
//
// Two signals, both kept in the shared cache so every server agrees:
//   - a real 402 from the image API pauses new pictures for PAUSE_SECONDS;
//   - the live balance (free, provider-funds.server.ts), read at most once a
//     minute, below the floor. KIE's balance counts too: a KIE key with no
//     money behind it can't take over (26 November to 22 December 2026).
// Every check fails open: a cache or balance-read failure never blocks a
// picture, it only loses the early warning.
import "server-only";
import { cache } from "@/server/cache/store";
import { log } from "@/server/observability/logger";
import { imageProvider } from "@/lib/kie-image.server";
import { videoFallbackProvider, videoProvider } from "@/server/ugc/models.server";
import { balanceUsd, forgetBalance, isShort } from "./provider-funds.server";

const PAUSE_KEY = "openrouter:image-funds:paused";
const KIE_PAUSE_KEY = "kie:image-funds:paused";
const PAUSE_SECONDS = 5 * 60;
/** Below this, a high-quality picture's hold is refused (seen at $1.21). */
const DEFAULT_MIN_BALANCE_USD = 1.5;
/** Under this KIE can't pay for a picture, or for a short clip. */
const KIE_MIN_PICTURE_USD = 0.1;
/** One picture with its review, rounded up; a set also needs money for one redo. */
const PICTURE_USD = 0.04;
const KIE_MIN_VIDEO_USD = 0.25;

// Never promise a time here: a person has to top up, and nobody knows when.
export const PICTURES_PAUSED =
  "We can't make pictures right now because of a problem on our side. Nothing was charged. We don't have a time yet, so please try again later.";
export const VIDEOS_PAUSED =
  "We can't make videos right now because of a problem on our side. Nothing was charged. We don't have a time yet, so please try again later.";
export const WRITING_PAUSED =
  "We can't write anything new right now because of a problem on our side. Nothing was charged. We don't have a time yet, so please try again later.";

function minBalance(): number {
  const raw = Number(process.env.OPENROUTER_IMAGE_MIN_BALANCE_USD);
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_MIN_BALANCE_USD;
}

/** Remember a 402 from the image API so the next pictures aren't sent into it. */
export async function markImageFundsOut(): Promise<void> {
  try {
    const already = await cache.get(PAUSE_KEY);
    await cache.set(PAUSE_KEY, { at: new Date().toISOString() }, PAUSE_SECONDS);
    // Drop the cached balance so the next check reads the real one.
    await forgetBalance("openrouter");
    if (!already)
      log.error("openrouter.image.funds_out", {
        message:
          "OpenRouter refused a picture for credits. Top up at openrouter.ai/settings/credits.",
        pausedMinutes: PAUSE_SECONDS / 60,
      });
  } catch {
    /* an optimisation only */
  }
}

/** Remember that KIE refused a picture for credits, whatever its balance page said. */
export async function markKieImageFundsOut(): Promise<void> {
  try {
    await cache.set(KIE_PAUSE_KEY, { at: new Date().toISOString() }, PAUSE_SECONDS);
    await forgetBalance("kie");
    log.error("kie.image.funds_out", { message: "KIE refused a picture for credits." });
  } catch {
    /* an optimisation only */
  }
}

/** What a set of pictures needs before any of it is written: never a half-made carousel. */
const setFloor = (pictures: number, minimum: number) =>
  Math.max(minimum, (Math.max(1, pictures) + 1) * PICTURE_USD);

/** True when KIE can't pay for this many pictures. Never throws. */
export async function kieImagesPaused(pictures = 1): Promise<boolean> {
  const floor = setFloor(pictures, KIE_MIN_PICTURE_USD);
  try {
    if (await cache.get(KIE_PAUSE_KEY)) {
      const usd = await balanceUsd("kie");
      if (usd === null || usd < floor) return true;
      await cache.del(KIE_PAUSE_KEY).catch(() => {});
      return false;
    }
  } catch {
    /* read the balance instead */
  }
  return isShort("kie", floor);
}

/** True when OpenRouter can draw a picture KIE can't pay for. */
export async function openRouterImagesReady(): Promise<boolean> {
  if (!process.env.OPENROUTER_API_KEY?.trim()) return false;
  if (process.env.IMAGE_PROVIDER_FALLBACK?.trim().toLowerCase() === "none") return false;
  return !(await openRouterImagesPaused());
}

/** Tests and a top-up: lift the pause. */
export async function clearImageFundsPause(): Promise<void> {
  await Promise.all([PAUSE_KEY, KIE_PAUSE_KEY].map((key) => cache.del(key).catch(() => {})));
  await Promise.all([forgetBalance("openrouter"), forgetBalance("kie")]);
}

/**
 * Whether KIE can draw a picture OpenRouter can't pay for (the 2026-11-19
 * outage: $1.19 left on OpenRouter, 292 credits on KIE, and every picture
 * refused by this file's own floor before any provider was asked). On by
 * default when KIE_API_KEY is set; IMAGE_PROVIDER_FALLBACK=none turns it off.
 */
export function kieImagesReady(): boolean {
  if (!process.env.KIE_API_KEY?.trim()) return false;
  return process.env.IMAGE_PROVIDER_FALLBACK?.trim().toLowerCase() !== "none";
}

/**
 * True when a new picture can't be drawn anywhere: the provider that draws is
 * short of money and nothing with money can take over. Studio refuses the job
 * up front only then. `pictures` is the size of the whole set.
 */
export async function imageFundsPaused(pictures = 1): Promise<boolean> {
  if (imageProvider() === "kie")
    return (await kieImagesPaused(pictures)) && !(await openRouterImagesReady());
  if (imageProvider() === "vercel") {
    if (!(await isShort("vercel", setFloor(pictures, PICTURE_USD)))) return false;
  } else if (!(await openRouterImagesPaused(pictures))) return false;
  return !kieImagesReady() || kieImagesPaused(pictures);
}

/** True when neither the video provider nor its fallback can pay for a render. */
export async function videoFundsPaused(): Promise<boolean> {
  const short = (provider: "kie" | "openrouter") =>
    provider === "kie" ? isShort("kie", KIE_MIN_VIDEO_USD) : isShort("openrouter", minBalance());
  const primary = videoProvider();
  if (!(await short(primary))) return false;
  const fallback = videoFallbackProvider(primary);
  return !fallback || short(fallback);
}

/**
 * True when OpenRouter would certainly refuse a picture for credits: a 402 in
 * the last few minutes, or a live balance under the floor. Never throws.
 */
export async function openRouterImagesPaused(pictures = 1): Promise<boolean> {
  const floor = setFloor(pictures, minBalance());
  try {
    if (await cache.get(PAUSE_KEY)) {
      // A top-up lifts the pause at once instead of after five minutes.
      const usd = await balanceUsd("openrouter");
      if (usd !== null && usd >= floor) {
        await cache.del(PAUSE_KEY).catch(() => {});
        return false;
      }
      return true;
    }
    const usd = await balanceUsd("openrouter");
    if (usd !== null && usd < floor) {
      log.warn("openrouter.image.funds_low", { balanceUsd: Math.round(usd * 100) / 100 });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
