// Runtime configuration of the video model registry: which provider runs
// renders, which models are enabled, what a render costs, and how much plan
// allowance it uses. Every number is an env override on top of
// src/lib/ugc/models.ts, so pricing and availability change without a deploy:
//
//   VIDEO_PROVIDER=kie|openrouter            primary provider (default kie)
//   VIDEO_PROVIDER_FALLBACK=openrouter|none  used when KIE definitively refuses
//   UGC_MODEL_<KEY>_ENABLED=false            hide a model (KEY: STANDARD, DRAFT, …)
//   UGC_PRICE_<KEY>_<RES>_USD=0.12           OpenRouter USD per video/second at a resolution
//   UGC_PRICE_<KEY>_<RES>_CREDITS=65         Kie credits per video/second (DEPRECATED with KIE)
//   UGC_VIDEO_UNITS_<KEY>=2                  monthly video quota units per render
//   KIE_USD_PER_CREDIT=0.005                 Kie credit → USD (DEPRECATED with KIE)
//   UGC_DEFAULT_MODEL=standard
//   UGC_MAX_CONCURRENT_RENDERS=3             live renders per workspace
//   VIDEO_MAX_USD_PER_JOB=5                  refuse a Studio video costing Mellox more
import "server-only";
import {
  DEFAULT_UGC_MODEL,
  durationsFor,
  isUgcModelKey,
  renderPrice,
  resolveUgcModel,
  specFor,
  UGC_MODEL_KEYS,
  type AnyUgcModelKey,
  type UgcModel,
  type UgcModelKey,
  type UgcPricing,
  type UgcResolution,
  type VideoProviderId,
} from "@/lib/ugc/models";
import type { ModelView } from "@/lib/ugc/schemas";
import { outputDurations, planVideoSegments } from "@/lib/ugc/duration";

const envKey = (id: string) => id.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

function envNumber(name: string): number | undefined {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function envBool(name: string): boolean | undefined {
  const raw = (process.env[name] ?? "").trim().toLowerCase();
  if (["true", "1", "yes"].includes(raw)) return true;
  if (["false", "0", "no"].includes(raw)) return false;
  return undefined;
}

/** The provider that runs new renders. */
export function videoProvider(): VideoProviderId {
  return (process.env.VIDEO_PROVIDER ?? "").trim().toLowerCase() === "openrouter"
    ? "openrouter"
    : "kie";
}

/** Catalog default per option; an explicit per-option override is operational. */
export function videoProviderForModel(key: UgcModelKey): VideoProviderId {
  const override = process.env[`VIDEO_PROVIDER_${envKey(key)}`]?.trim().toLowerCase();
  if (override === "kie" || override === "openrouter") return override;
  // Every option runs on KIE first (cost review 2026-11-03: Gemini Omni, Wan 3.0
  // and, since 2026-12-27, Muse Video 2 are cheaper there than anything OpenRouter offers for
  // the same job); OpenRouter takes a render only when KIE refuses it outright.
  return "kie";
}

/** Where a render goes when the primary refuses it outright (null: nowhere). */
export function videoFallbackProvider(primary = videoProvider()): VideoProviderId | null {
  const raw = (process.env.VIDEO_PROVIDER_FALLBACK ?? "openrouter").trim().toLowerCase();
  if (["", "none", "off", "false"].includes(raw)) return null;
  const fallback: VideoProviderId = raw === "kie" ? "kie" : "openrouter";
  return fallback === primary ? null : fallback;
}

export function kieUsdPerCredit(): number {
  return envNumber("KIE_USD_PER_CREDIT") ?? 0.005;
}

/** The model as the configured primary provider runs it (falls back to any provider it has). */
export function activeModel(
  key: AnyUgcModelKey,
  provider = videoProviderForModel(key as UgcModelKey),
): UgcModel {
  const model = resolveUgcModel(key, provider);
  return specFor(model, provider) ?? model;
}

/**
 * The most one Studio video may cost Mellox before it is made. A guard against
 * a mispriced provider or a new model, not a price: every option at its
 * longest length stays under it today.
 */
export function videoMaxUsdPerJob(): number {
  return envNumber("VIDEO_MAX_USD_PER_JOB") ?? 5;
}

/**
 * Whether a Studio video render stays under `VIDEO_MAX_USD_PER_JOB`, checked
 * again right before the provider is called (the quote checks it before any
 * price is shown; this catches a job whose length, model or price changed
 * after the quote). Returns the estimate, or null when it is over the cap.
 * A resolution with no price is not refused here (the provider decides).
 */
export function withinVideoCap(
  model: UgcModel,
  resolution: UgcResolution,
  durationSec: number,
  imageCount = 0,
): { usd: number } | null {
  let usd: number;
  try {
    usd = estimateRender(model, resolution, durationSec, imageCount).usd;
  } catch {
    return { usd: 0 };
  }
  return usd > videoMaxUsdPerJob() ? null : { usd };
}

export function maxConcurrentRenders(): number {
  return Math.max(1, Math.round(envNumber("UGC_MAX_CONCURRENT_RENDERS") ?? 3));
}

export function isModelEnabled(key: UgcModelKey): boolean {
  return envBool(`UGC_MODEL_${envKey(key)}_ENABLED`) ?? resolveUgcModel(key).enabledByDefault;
}

/** Creator (UGC) models offered for new renders, viewed for their primary provider. */
export function enabledModels(): UgcModel[] {
  return UGC_MODEL_KEYS.filter(isModelEnabled)
    .map((k) => activeModel(k))
    .filter((m) => !m.studioOnly);
}

export function defaultModelKey(): UgcModelKey {
  const configured = process.env.UGC_DEFAULT_MODEL?.trim();
  if (isUgcModelKey(configured) && isModelEnabled(configured)) return configured;
  if (isModelEnabled(DEFAULT_UGC_MODEL)) return DEFAULT_UGC_MODEL;
  return (enabledModels()[0]?.key as UgcModelKey | undefined) ?? DEFAULT_UGC_MODEL;
}

/** The price table with env overrides applied, in the table's own currency. */
export function effectivePricing(model: UgcModel): UgcPricing {
  const amounts: Partial<Record<UgcResolution, number>> = {};
  const suffix = model.pricing.currency === "credits" ? "CREDITS" : "USD";
  for (const res of model.resolutions) {
    const override = envNumber(`UGC_PRICE_${envKey(String(model.key))}_${envKey(res)}_${suffix}`);
    const value = override ?? model.pricing.amounts[res];
    if (value != null) amounts[res] = value;
  }
  return { ...model.pricing, amounts } as UgcPricing;
}

function toUsd(pricing: UgcPricing, amount: number): number {
  const usd = pricing.currency === "credits" ? amount * kieUsdPerCredit() : amount;
  return Math.round(usd * 1_000_000) / 1_000_000;
}

export function videoUnits(model: UgcModel): number {
  return Math.max(1, Math.round(envNumber(`UGC_VIDEO_UNITS_${envKey(String(model.key))}`) ?? 1));
}

export type RenderEstimate = { credits: number | null; usd: number; units: number };

/** Server-authoritative cost of a render. Throws when the resolution has no price. */
export function estimateRender(
  model: UgcModel,
  resolution: UgcResolution,
  durationSec: number,
  imageCount = 0,
): RenderEstimate {
  const pricing = effectivePricing(model);
  const segments = planVideoSegments(durationSec, durationsFor(model, imageCount > 0));
  const prices = segments.map((clip) => renderPrice(pricing, resolution, clip.renderSeconds));
  const amount = prices.some((price) => price == null)
    ? null
    : prices.reduce<number>((sum, price) => sum + (price ?? 0), 0);
  if (amount == null) throw new Error(`No price configured for ${model.key} at ${resolution}`);
  return {
    credits: pricing.currency === "credits" ? amount : null,
    usd: toUsd(pricing, amount),
    units: videoUnits(model) * segments.length,
  };
}

export function toModelView(model: UgcModel): ModelView {
  return {
    key: String(model.key),
    displayName: model.displayName,
    tier: model.tier,
    description: model.description,
    durations: outputDurations(model.durations),
    imageDurations: model.images ? outputDurations(durationsFor(model, true)) : null,
    nativeDurations: model.durations,
    nativeImageDurations: model.images ? durationsFor(model, true) : null,
    aspectRatios: model.aspectRatios,
    resolutions: model.resolutions,
    defaultResolution: model.defaultResolution,
    nativeAudio: model.nativeAudio,
    images: model.images ? { mode: model.images.mode, max: model.images.max } : null,
    videoUnits: videoUnits(model),
  };
}
