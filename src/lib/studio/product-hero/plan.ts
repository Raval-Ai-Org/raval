// What a product hero poster will be, decided before anything is drawn
// (ADR-0040). Pure: the occasion, the staging, the colour mood, light and
// set, the product's formula and ingredients, and the exact words. Every
// choice is kept off what the brand's latest posters used (variety.ts), so
// no two posters look alike.
import { benefitLines, ingredientsOf, supportLine, textureOf } from "./copy";
import type { ProductHeroCopy } from "./prompt";
import { CROP_SAFE, pickStaging, stagingById, stagingFits, type Staging } from "./stagings";
import {
  lightById,
  occasionOf,
  pickTopic,
  pickVariety,
  rotateBenefits,
  type HeroLook,
  type Occasion,
  type Topic,
} from "./variety";

export type HeroProduct = {
  name: string;
  category?: string | null;
  description?: string | null;
  benefits?: readonly string[];
};

export type ProductHeroPlan = {
  staging: Staging;
  texture: string | null;
  ingredients: string[];
  occasion: Occasion | null;
  topic: Topic;
  copy: ProductHeroCopy;
  allowText: boolean;
  /** What is stored on the post; the concept writer adds its idea and words. */
  look: HeroLook;
};

export function planProductHero(args: {
  seed: string;
  brief: string;
  product: HeroProduct;
  /** The piece's own on-image line (the copy writer's headline), if any. */
  headline?: string | null;
  /** The brand's look allows no words on pictures (`maxWords: 0`). */
  noWords?: boolean;
  /** Latest stagings, newest first (from `meta.art_direction`). */
  recent?: readonly string[];
  /** The brand's latest product posters, newest first (from `meta.hero_look`). */
  recentLooks?: readonly Partial<HeroLook>[];
  /** The campaign the piece belongs to, read for its occasion. */
  context?: string | null;
  lean?: { liked: string[]; avoided: string[] } | null;
  /** An edit keeps the staging it had. */
  keepStaging?: string | null;
  /** The product runs off its photo's edge: only crop-safe stagings. */
  cropped?: boolean;
  /**
   * The Creative Director's staging and light (ADR-0047). Used only when the
   * staging fits this product and photo; the brand's colours never change.
   */
  direction?: { staging?: string | null; light?: string | null } | null;
}): ProductHeroPlan {
  const texture = textureOf(args.product);
  const ingredients = ingredientsOf(args.product.description);
  const allBenefits = benefitLines(args.product.benefits ?? []);
  const headline = args.headline?.replace(/\s+/g, " ").trim() || null;
  const allowText = !args.noWords;
  const looks = args.recentLooks ?? [];
  const occasion = occasionOf([args.brief, args.context ?? ""].join(" "));
  const recent = [
    ...new Set([...(args.recent ?? []), ...looks.map((l) => l.staging).filter(Boolean)]),
  ] as string[];
  const topic = pickTopic({
    seed: args.seed,
    brief: args.brief,
    benefits: allowText ? allBenefits.length : 0,
    texture,
    ingredients,
    recent: looks,
  });
  const kept = stagingById(args.keepStaging);
  const directed = stagingById(args.direction?.staging);
  const directedFits =
    !!directed &&
    !recent.slice(0, 2).includes(directed.id) &&
    (!args.cropped || CROP_SAFE.includes(directed.id)) &&
    stagingFits(directed, {
      seed: args.seed,
      brief: args.brief,
      texture,
      benefits: allowText ? allBenefits.length : 0,
      ingredients,
      hasText: allowText && !!headline,
      cropped: args.cropped,
    });
  const staging =
    (kept && (!args.cropped || CROP_SAFE.includes(kept.id)) ? kept : null) ??
    (directedFits ? directed : null) ??
    pickStaging({
      seed: args.seed,
      brief: args.brief,
      texture,
      benefits: allowText ? allBenefits.length : 0,
      ingredients,
      hasText: allowText && !!headline,
      recent,
      lean: args.lean,
      preferred: occasion?.stagings ?? topic.stagings,
      cropped: args.cropped,
    });
  const benefits = rotateBenefits(allBenefits, looks, args.seed, 4);
  const picked = pickVariety({
    seed: args.seed,
    staging,
    brief: [args.brief, args.context ?? ""].join(" "),
    occasion,
    recent: looks,
  });
  // An occasion's light wins (it is part of the occasion); otherwise the
  // director's light, when it is one the poster knows. An edit keeps its own.
  const directedLight = lightById(args.direction?.light);
  const variety =
    directedLight && !occasion?.light && !kept ? { ...picked, light: directedLight.id } : picked;
  const support = supportLine(args.product.description);
  return {
    staging,
    texture,
    ingredients,
    occasion,
    topic,
    allowText,
    copy: { headline, support, benefits },
    look: {
      staging: staging.id,
      ...variety,
      occasion: occasion?.id ?? null,
      topic: topic.id,
      headline,
      support,
      benefits: staging.id === "benefit-column" ? benefits : [],
    },
  };
}
