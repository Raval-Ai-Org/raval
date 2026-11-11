// The Creative Director (ADR-0047). Pure and browser-safe: the Studio
// composer runs it to show three directions before anything is made, and the
// runner runs it again with the brand's latest pieces to decide.
//
// The model never picks the direction. Code decides the category (what kind
// of advertising this is) from the person's choice, the brief, the
// deliverable, the ad objective and the product; then three directions that
// differ on at least three of layout, light, camera, set and grade, kept off
// the brand's last two. The writers and image prompts are given the chosen
// one to build on.
import { archetypeById } from "@/lib/studio/art-direction";
import { getAdFormat } from "@/lib/studio/ad-formats";
import { stagingById } from "@/lib/studio/product-hero/stagings";
import { isVideoKind, videoKind } from "@/lib/studio/video/kinds";
import {
  CREATIVE_CATEGORIES,
  categoryFits,
  creativeCategory,
  isCreativeCategory,
  type CreativeCategory,
  type CreativeCategoryId,
  type CreativeSurface,
} from "./categories";
import type { ProductUnderstanding } from "./product";
import {
  RECIPES,
  recipeById,
  recipeFits,
  type Mood,
  type Recipe,
  type RecipeAxis,
} from "./recipes";
import { LIBRARY_VERSION } from "./versions";

export type CreativeDirection = {
  /** `category.layout.light.camera.set.grade` ("-" for no layout). Stored; parse with `parseDirection`. */
  id: string;
  category: CreativeCategoryId;
  surface: CreativeSurface;
  layout: string | null;
  light: string;
  camera: string;
  set: string;
  grade: string;
  /** Video only: the main camera move. */
  move: string | null;
  /** Plain words for a card: "Golden hour · Stone slab". */
  label: string;
};

export type CreativePlan = {
  version: typeof LIBRARY_VERSION;
  surface: CreativeSurface;
  category: CreativeCategoryId;
  /** Why this category, in a few words (for logs and the review). */
  reason: string;
  directions: CreativeDirection[];
  chosen: CreativeDirection;
  /** Who draws the words on a picture: code (exact) or the image. */
  textMode: "code" | "art";
};

export type DirectorInput = {
  surface: CreativeSurface;
  brief: string;
  /** Brand DNA and look text; only read for mood words. */
  brandText?: string | null;
  deliverable?: string | null;
  objective?: string | null;
  /** The picked product, read by `understandProduct`. */
  product: ProductUnderstanding | null;
  /** The brand sells a physical thing even when no product is picked. */
  sellsPhysical?: boolean;
  /** A designed ad shows a picked product's photo unchanged (ADR-0035): no product layouts. */
  hasProductPhoto?: boolean;
  chosenCategory?: string | null;
  chosenDirection?: string | null;
  /** The brand's latest pieces, newest first. */
  recent?: readonly { category?: string | null; direction?: string | null }[];
  seed: string;
};

const AXES = ["layout", "light", "camera", "set", "grade"] as const;
type Axis = (typeof AXES)[number];

/** The fewest axes two directions on offer differ in. */
export const MIN_DIFFERENT_AXES = 3;

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const MOOD_WORDS: readonly [Mood, RegExp][] = [
  ["luxury", /\b(?:luxur\w*|opulent|prestige|couture|exclusive)\b/i],
  ["premium", /\b(?:premium|refined|elevated|sophisticated)\b/i],
  ["bold", /\b(?:bold|daring|loud|energetic|edgy)\b/i],
  ["playful", /\b(?:playful|fun|witty|cheerful|quirky)\b/i],
  ["calm", /\b(?:calm|serene|gentle|soothing|mindful)\b/i],
  ["natural", /\b(?:natural|organic|earthy|botanical|sustainable)\b/i],
  ["warm", /\b(?:warm|cosy|cozy|friendly|homely)\b/i],
  ["clean", /\b(?:clean|clinical|minimal|modern|crisp)\b/i],
  ["dramatic", /\b(?:dramatic|intense|dark|mysterious)\b/i],
  ["bright", /\b(?:bright|fresh|vibrant|sunny)\b/i],
];

export function brandMoods(text: string | null | undefined): Mood[] {
  if (!text) return [];
  return MOOD_WORDS.filter(([, re]) => re.test(text)).map(([mood]) => mood);
}

function productContext(
  input: DirectorInput,
): { type: ProductUnderstanding["type"]; physical: boolean; handHeld: boolean } | null {
  if (input.product) return input.product;
  if (input.sellsPhysical) return { type: "other", physical: true, handHeld: false };
  return null;
}

/* ───────────── layouts per surface ───────────── */

function layoutFits(surface: CreativeSurface, id: string, physical: boolean): boolean {
  if (surface === "post") {
    const a = archetypeById(id);
    return !!a && (physical || !a.physicalOnly) && (!physical || !a.screenOnly);
  }
  if (surface === "ad") {
    const f = getAdFormat(id);
    // A designed ad never redraws a picked product (ADR-0035), and a format
    // that needs a product is no use without one.
    return !!f && !f.needsProduct;
  }
  if (surface === "hero") return !!stagingById(id);
  return isVideoKind(id) && id !== "motion-post";
}

export function layoutLabel(surface: CreativeSurface, id: string | null): string | null {
  if (!id) return null;
  if (surface === "post") return archetypeById(id)?.name ?? null;
  if (surface === "ad") return getAdFormat(id)?.label ?? null;
  if (surface === "hero") return stagingById(id)?.name ?? null;
  return isVideoKind(id) ? videoKind(id).label : null;
}

/* ───────────── category ───────────── */

const BY_DELIVERABLE: Record<string, CreativeCategoryId> = {
  "promo-offer": "promo-offer",
  launch: "launch",
  teaser: "launch",
  comparison: "comparison",
  quote: "typographic",
  greeting: "seasonal",
  "product-hero": "premium-product",
};

/** Brief words are read in this order: the most specific asks first. */
const ASK_ORDER: readonly CreativeCategoryId[] = [
  "promo-offer",
  "comparison",
  "ecommerce-packshot",
  "product-in-hand",
  "launch",
  "seasonal",
  "luxury",
  "cinematic-campaign",
  "typographic",
  "minimalist",
  "editorial-lifestyle",
  "social-ad",
];

const BY_OBJECTIVE: Record<string, (physical: boolean) => CreativeCategoryId> = {
  sales: (physical) => (physical ? "premium-product" : "social-ad"),
  leads: () => "social-ad",
  traffic: () => "social-ad",
  retarget: () => "social-ad",
  app: () => "social-ad",
  awareness: () => "cinematic-campaign",
  local: () => "editorial-lifestyle",
  event: () => "typographic",
};

/** When nothing asks for anything: rotated so the feed doesn't repeat itself. */
const DEFAULTS_PHYSICAL: readonly CreativeCategoryId[] = [
  "premium-product",
  "editorial-lifestyle",
  "minimalist",
  "cinematic-campaign",
];
const DEFAULTS_OTHER: readonly CreativeCategoryId[] = [
  "editorial-lifestyle",
  "social-ad",
  "typographic",
  "cinematic-campaign",
];

export function pickCategory(input: DirectorInput): {
  id: CreativeCategoryId;
  reason: string;
  chosen: boolean;
} {
  const product = productContext(input);
  const fits = (id: CreativeCategoryId) =>
    categoryFits(creativeCategory(id), input.surface, product);
  if (isCreativeCategory(input.chosenCategory) && fits(input.chosenCategory))
    return { id: input.chosenCategory, reason: "chosen", chosen: true };
  const byDeliverable = input.deliverable ? BY_DELIVERABLE[input.deliverable] : undefined;
  if (byDeliverable && fits(byDeliverable))
    return { id: byDeliverable, reason: `deliverable:${input.deliverable}`, chosen: false };
  for (const id of ASK_ORDER) {
    if (creativeCategory(id).asks.test(input.brief) && fits(id))
      return { id, reason: "brief", chosen: false };
  }
  const byObjective = input.objective
    ? BY_OBJECTIVE[input.objective]?.(!!product?.physical)
    : undefined;
  if (byObjective && fits(byObjective))
    return { id: byObjective, reason: `objective:${input.objective}`, chosen: false };
  if (input.brandText && creativeCategory("luxury").asks.test(input.brandText) && fits("luxury"))
    return { id: "luxury", reason: "brand", chosen: false };
  const lastTwo = new Set((input.recent ?? []).slice(0, 2).map((r) => r.category));
  const defaults = [
    ...(input.surface === "ad" ? (["social-ad"] as const) : []),
    ...(product?.physical ? DEFAULTS_PHYSICAL : DEFAULTS_OTHER),
  ].filter(fits);
  const fresh = defaults.find((id) => !lastTwo.has(id));
  return { id: fresh ?? defaults[0] ?? "editorial-lifestyle", reason: "default", chosen: false };
}

/* ───────────── directions ───────────── */

function rotate<T>(list: readonly T[], by: number): T[] {
  if (!list.length) return [];
  const n = by % list.length;
  return [...list.slice(n), ...list.slice(0, n)];
}

/** A category's options for one axis: fitting, the brand's mood first, recent ones last. */
function axisPool(
  axis: Axis,
  category: CreativeCategory,
  input: DirectorInput,
  moods: readonly Mood[],
  recentValues: ReadonlySet<string>,
): (string | null)[] {
  const product = productContext(input);
  const physical = !!product?.physical;
  let ids: string[];
  if (axis === "layout") {
    ids = [...category.layouts[input.surface]].filter((id) =>
      layoutFits(input.surface, id, physical),
    );
    if (!ids.length) return [null];
  } else {
    const recipes = RECIPES[axis as RecipeAxis];
    ids = category[axis].filter((id) => {
      const r = recipes.find((x) => x.id === id);
      return !!r && recipeFits(r, product);
    });
    // A category whose own recipes don't fit this product falls back to any that do.
    if (!ids.length) ids = recipes.filter((r) => recipeFits(r, product)).map((r) => r.id);
  }
  const rotated = rotate(ids, fnv1a(`${input.seed}:${axis}`) % 3);
  const moodScore = (id: string) => {
    if (axis === "layout" || !moods.length) return 0;
    const r = recipeById(axis as RecipeAxis, id);
    return r ? r.moods.filter((m) => moods.includes(m)).length : 0;
  };
  return rotated
    .map((id, i) => ({
      id,
      i,
      score: moodScore(id) - (recentValues.has(`${axis}:${id}`) ? 10 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.id);
}

function differing(a: CreativeDirection, b: Record<Axis, string | null>): number {
  return AXES.filter((axis) => a[axis] !== b[axis]).length;
}

function directionId(category: CreativeCategoryId, v: Record<Axis, string | null>): string {
  return [category, v.layout ?? "-", v.light, v.camera, v.set, v.grade].join(".");
}

function label(v: Record<Axis, string | null>): string {
  const light = recipeById("light", v.light)?.label;
  const set = recipeById("set", v.set)?.label;
  return [light, set].filter(Boolean).join(" · ");
}

function build(
  category: CreativeCategoryId,
  surface: CreativeSurface,
  v: Record<Axis, string | null>,
  move: string | null,
): CreativeDirection {
  return {
    id: directionId(category, v),
    category,
    surface,
    layout: v.layout,
    light: v.light!,
    camera: v.camera!,
    set: v.set!,
    grade: v.grade!,
    move: surface === "video" ? move : null,
    label: label(v),
  };
}

/** A stored or chosen direction id, checked against today's library. */
export function parseDirection(
  id: unknown,
  surface: CreativeSurface,
  context?: {
    product: ProductUnderstanding | null;
    sellsPhysical?: boolean;
    hasProductPhoto?: boolean;
  },
): CreativeDirection | null {
  if (typeof id !== "string" || id.length > 200) return null;
  const parts = id.split(".");
  if (parts.length !== 6) return null;
  const [category, layout, light, camera, set, grade] = parts;
  if (!isCreativeCategory(category)) return null;
  const product =
    context?.product ??
    (context?.sellsPhysical ? { type: "other" as const, physical: true, handHeld: false } : null);
  if (!categoryFits(creativeCategory(category), surface, product)) return null;
  const values: Record<Axis, string | null> = {
    layout: layout === "-" ? null : layout,
    light,
    camera,
    set,
    grade,
  };
  if (values.layout && !layoutFits(surface, values.layout, !!product?.physical)) return null;
  for (const axis of ["light", "camera", "set", "grade"] as const) {
    const r = recipeById(axis, values[axis]);
    if (!r || !recipeFits(r, product)) return null;
  }
  const moves = creativeCategory(category).move;
  return build(category, surface, values, surface === "video" ? (moves[0] ?? null) : null);
}

export function directCreative(input: DirectorInput): CreativePlan {
  const picked = pickCategory(input);
  const category = creativeCategory(picked.id);
  const moods = brandMoods(input.brandText);
  const recent = input.recent ?? [];
  const recentIds = new Set(recent.map((r) => r.direction).filter(Boolean) as string[]);
  // Values the brand's last two pieces used, on every axis.
  const recentValues = new Set<string>();
  for (const r of recent.slice(0, 2)) {
    const parsed = parseDirection(r.direction, input.surface, input);
    if (!parsed) continue;
    for (const axis of AXES) if (parsed[axis]) recentValues.add(`${axis}:${parsed[axis]}`);
  }
  const pools = Object.fromEntries(
    AXES.map((axis) => [axis, axisPool(axis, category, input, moods, recentValues)]),
  ) as Record<Axis, (string | null)[]>;
  const movePool = category.move.filter((id) => {
    const r = recipeById("move", id);
    return !!r && recipeFits(r, productContext(input));
  });

  const directions: CreativeDirection[] = [];
  const total = AXES.reduce((n, axis) => n * pools[axis].length, 1);
  for (let k = 0; k < 3; k++) {
    let found: CreativeDirection | null = null;
    for (let need = MIN_DIFFERENT_AXES; need >= 1 && !found; need--) {
      for (let t = 0; t < Math.min(total, 4000) && !found; t++) {
        // Walk the combinations in mixed radix, each direction from its own offset.
        let rest = t;
        const v = {} as Record<Axis, string | null>;
        AXES.forEach((axis) => {
          const pool = pools[axis];
          // Direction k starts on the k-th option of every axis, so the first
          // candidates already differ everywhere a pool has room.
          v[axis] = pool[(rest + k) % pool.length];
          rest = Math.floor(rest / pool.length);
        });
        const id = directionId(category.id, v);
        if (recentIds.has(id) || directions.some((d) => d.id === id)) continue;
        if (directions.some((d) => differing(d, v) < need)) continue;
        found = build(
          category.id,
          input.surface,
          v,
          movePool[k % Math.max(movePool.length, 1)] ?? null,
        );
      }
    }
    if (found) directions.push(found);
  }

  const chosenDirection = parseDirection(input.chosenDirection, input.surface, input);
  const chosen =
    chosenDirection && (!picked.chosen || chosenDirection.category === picked.id)
      ? chosenDirection
      : directions[0];
  const offered = chosenDirection
    ? [chosen, ...directions.filter((d) => d.id !== chosen.id)].slice(0, 3)
    : directions;
  const planCategory = chosen.category;
  return {
    version: LIBRARY_VERSION,
    surface: input.surface,
    category: planCategory,
    reason: chosenDirection ? "chosen-direction" : picked.reason,
    directions: offered,
    chosen,
    textMode: textModeFor(creativeCategory(planCategory), chosen, input),
  };
}

/** Layouts whose words are part of the artwork itself (lettering made of material, a wall). */
const ART_TEXT_LAYOUTS = new Set(["name-on-the-wall", "material-lettering", "type-wall"]);
const CODE_DELIVERABLES = new Set(["promo-offer", "event", "launch", "comparison"]);
const CODE_OBJECTIVES = new Set(["sales", "leads", "event", "local", "app"]);

function textModeFor(
  category: CreativeCategory,
  chosen: CreativeDirection,
  input: DirectorInput,
): "code" | "art" {
  if (input.surface === "video") return "code";
  if (chosen.layout && ART_TEXT_LAYOUTS.has(chosen.layout)) return "art";
  if (category.textMode !== "either") return category.textMode;
  if (input.deliverable && CODE_DELIVERABLES.has(input.deliverable)) return "code";
  if (input.objective && CODE_OBJECTIVES.has(input.objective)) return "code";
  return "art";
}

/* ───────────── what the prompts get ───────────── */

function fragment(axis: RecipeAxis, id: string | null, video: boolean): string {
  const r: Recipe | null = recipeById(axis, id);
  if (!r) return "";
  return video ? (r.video ?? r.image) : r.image;
}

/** Lines an image prompt carries, after its layout block (post-image.ts, ads, heroes). */
export function directionLines(plan: CreativePlan, opts: { allowText?: boolean } = {}): string[] {
  const c = creativeCategory(plan.category);
  const d = plan.chosen;
  return [
    `CREATIVE DIRECTION — ${c.label}: ${c.composition}.`,
    `• Light: ${fragment("light", d.light, false)}.`,
    `• Camera: ${fragment("camera", d.camera, false)}.`,
    `• Set: ${fragment("set", d.set, false)}.`,
    `• Colour grade: ${fragment("grade", d.grade, false)}, always inside the brand palette.`,
    opts.allowText !== false ? `• Typography: ${c.typography}.` : "",
    `• Never: ${c.never.join("; ")}.`,
  ].filter(Boolean);
}

/** What a writer (concept, ad copy, storyboard) is told to build on. */
export function directionBrief(plan: CreativePlan): string {
  const c = creativeCategory(plan.category);
  const d = plan.chosen;
  const video = plan.surface === "video";
  const layout = layoutLabel(plan.surface, d.layout);
  return [
    `Category: ${c.label} — ${c.tagline}.`,
    `The picture's one job: ${c.composition}.`,
    layout ? `${video ? "Kind of video" : "Layout"}: ${layout}.` : "",
    `Light: ${fragment("light", d.light, video)}.`,
    `Camera: ${fragment("camera", d.camera, video)}.`,
    video && d.move
      ? `Main camera move: ${fragment("move", d.move, true)}; one move per shot.`
      : "",
    `Set: ${fragment("set", d.set, video)}.`,
    `Colour grade: ${fragment("grade", d.grade, video)}, inside the brand palette.`,
    `Never: ${c.never.join("; ")}.`,
    "Build the idea on this direction; the brand's look and the facts still win.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Categories a composer can offer for this piece (the Direction panel's chips). */
export function categoriesFor(
  surface: CreativeSurface,
  product: ProductUnderstanding | null,
  sellsPhysical = false,
): CreativeCategory[] {
  const ctx =
    product ?? (sellsPhysical ? { type: "other" as const, physical: true, handHeld: false } : null);
  return CREATIVE_CATEGORIES.filter((c) => categoryFits(c, surface, ctx));
}
