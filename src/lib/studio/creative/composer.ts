// What the Studio composer's Direction panel offers (ADR-0047). Pure and
// browser-safe: the same director the runner calls, over what the composer
// already knows. Nothing here costs anything or calls a model; the person's
// pick is stored as `controls.creativeCategory` / `controls.creativeDirection`
// and the runner checks it again against the piece it makes.
import type { StudioType } from "../formats";
import type { StudioControls } from "../jobs";
import { isAiVideo } from "../video/settle";
import { creativeCategory, isCreativeCategory, type CreativeSurface } from "./categories";
import { categoriesFor, directCreative, layoutLabel, type CreativePlan } from "./director";
import { recipeById } from "./recipes";
import { understandProduct, type ProductFacts } from "./product";

/**
 * Where the director plans for this piece, as the runner decides it
 * (`creativeSurface`), or null for a piece it doesn't direct (carousels,
 * Stories with pictures, articles, scripts, own clips, a photo kept as it is).
 */
export function composerSurface(
  type: StudioType,
  controls: Pick<
    StudioControls,
    "videoMode" | "storyMode" | "videoKind" | "referenceMode" | "referenceAssetIds"
  >,
): CreativeSurface | null {
  if (type === "ad") return "ad";
  if (isAiVideo(type, controls)) return controls.videoKind === "motion-post" ? null : "video";
  if (type !== "social" && type !== "image") return null;
  if (controls.referenceMode === "hero") return "hero";
  if (
    (controls.referenceMode === "preserve" || controls.referenceMode === "design") &&
    controls.referenceAssetIds?.length
  )
    return null;
  return "post";
}

export type ComposerDirection = {
  surface: CreativeSurface;
  categories: { id: string; label: string; tagline: string }[];
  plan: CreativePlan;
};

/** The categories and three directions the panel shows, or null when nothing is directed. */
export function composerDirection(args: {
  type: StudioType;
  controls: StudioControls;
  brief: string;
  product: ProductFacts | null;
  /** The brand sells something physical (its catalogue has products), as the server reads it. */
  sellsPhysical?: boolean;
  seed: string;
}): ComposerDirection | null {
  const surface = composerSurface(args.type, args.controls);
  if (!surface) return null;
  const product = understandProduct(args.product);
  const sellsPhysical = product ? product.physical : !!args.sellsPhysical;
  const input = {
    surface,
    brief: args.brief,
    product,
    sellsPhysical,
    hasProductPhoto: !!args.controls.productId,
    chosenCategory: args.controls.creativeCategory ?? null,
    seed: args.seed,
  };
  // The cards are worked out without the pick, so picking one never reorders
  // them; a picked direction that isn't among them (a brief edit since) leads.
  const offered = directCreative(input);
  const picked = directCreative({
    ...input,
    chosenDirection: args.controls.creativeDirection ?? null,
  });
  const plan = offered.directions.some((d) => d.id === picked.chosen.id)
    ? { ...picked, directions: offered.directions }
    : picked;
  return {
    surface,
    categories: categoriesFor(surface, product, sellsPhysical).map((c) => ({
      id: c.id,
      label: c.label,
      tagline: c.tagline,
    })),
    plan,
  };
}

/**
 * Plain words for the direction a finished piece was made with (the review's
 * checks list), from its stored id. Lenient on purpose: it only names what
 * the id says, so an id from an older library still reads, and an unknown
 * one reads as nothing.
 */
export function describeDirection(
  creative: { surface: CreativeSurface; category: string; direction: string } | null | undefined,
): { label: string; detail: string } | null {
  if (!creative || !isCreativeCategory(creative.category)) return null;
  const [, layout, light, , set] = creative.direction.split(".");
  // The label truncates in the checks list and the detail never shrinks, so
  // the detail stays one short name (the layout) and the rest joins the label.
  const label = [
    `Direction: ${creativeCategory(creative.category).label}`,
    recipeById("light", light)?.label,
    recipeById("set", set)?.label,
  ]
    .filter(Boolean)
    .join(" · ");
  const detail = (layout && layout !== "-" ? layoutLabel(creative.surface, layout) : null) ?? "";
  return { label, detail };
}
