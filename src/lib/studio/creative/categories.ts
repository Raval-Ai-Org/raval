// Creative categories (ADR-0047): what kind of advertising picture or film
// this is, and the art direction that suits it. Pure and browser-safe.
//
// A category only points at things that already exist: art-direction
// layouts (art-direction.ts), designed ad formats (ad-formats.ts), product
// hero stagings (product-hero/stagings.ts), recipes (recipes.ts) and video
// kinds (video/kinds.ts). Ids are stored: add, never rename. A test checks
// every id it names exists.
import type { ArchetypeId } from "@/lib/studio/art-direction";
import type { StagingId } from "@/lib/studio/product-hero/stagings";
import type { VideoKindId } from "@/lib/studio/video/kinds";

export const CREATIVE_CATEGORY_IDS = [
  "premium-product",
  "luxury",
  "ecommerce-packshot",
  "cinematic-campaign",
  "launch",
  "promo-offer",
  "social-ad",
  "editorial-lifestyle",
  "product-in-hand",
  "comparison",
  "minimalist",
  "typographic",
  "seasonal",
] as const;

export type CreativeCategoryId = (typeof CREATIVE_CATEGORY_IDS)[number];

/** Where a direction is used: a post picture, a designed ad, a product hero poster, a video. */
export type CreativeSurface = "post" | "ad" | "hero" | "video";

/** Who draws the words: code (exact, ADR-0047 Phase 3) or the image itself. */
export type TextMode = "code" | "art" | "either";

export type CreativeCategory = {
  id: CreativeCategoryId;
  label: string;
  /** One plain sentence for the Direction panel. */
  tagline: string;
  /** Needs something physical to photograph. */
  physicalOnly?: boolean;
  /** A hand holds the product: only for products a hand can hold. */
  handHeld?: boolean;
  surfaces: readonly CreativeSurface[];
  /** The composition's one job, in a sentence. */
  composition: string;
  typography: string;
  textMode: TextMode;
  /** What this kind of creative must never do. */
  never: readonly string[];
  /** Words in a brief that ask for it. */
  asks: RegExp;
  layouts: {
    post: readonly ArchetypeId[];
    ad: readonly string[];
    hero: readonly StagingId[];
    video: readonly VideoKindId[];
  };
  light: readonly string[];
  camera: readonly string[];
  set: readonly string[];
  grade: readonly string[];
  move: readonly string[];
};

const ALL: readonly CreativeSurface[] = ["post", "ad", "hero", "video"];

export const CREATIVE_CATEGORIES: readonly CreativeCategory[] = [
  {
    id: "premium-product",
    label: "Premium product",
    tagline: "The product as the hero of a lit studio scene",
    physicalOnly: true,
    surfaces: ALL,
    composition:
      "one product, one idea: the product owns 40-60% of the frame, sharp and perfectly lit, with generous calm space around it",
    typography:
      "one short line in the brand's heading font, small and confident, never over the product",
    textMode: "either",
    never: [
      "clutter or props competing with the product",
      "clip-art or floating decorations",
      "badges or claims nobody wrote",
    ],
    asks: /\b(?:premium|flagship|hero product|signature|bestseller|best-seller)\b/i,
    layouts: {
      post: [
        "hero-world",
        "glossy-macro",
        "sculpted-backdrop",
        "monument-object",
        "spotlight-noir",
        "exploded-view",
      ],
      ad: ["bold-type", "big-number", "problem-question", "note-card"],
      hero: ["glow-sweep", "podium-stack", "floating", "wet-glass", "macro-crop", "shadow-play"],
      video: ["product-reveal", "product-motion", "product-showcase"],
    },
    light: ["rim-kicker", "high-key", "spotlight", "soft-daylight", "caustics", "backlit"],
    camera: ["three-quarter-50", "hero-low-35", "macro-100", "tele-135"],
    set: [
      "sculpted-plinth",
      "seamless-paper",
      "stone-slab",
      "water-surface",
      "mirror-acrylic",
      "colour-block",
    ],
    grade: ["clean-neutral", "cool-crisp", "rich-deep", "warm-film"],
    move: ["push-in", "orbit", "macro-glide", "light-sweep", "pull-back-reveal"],
  },
  {
    id: "luxury",
    label: "Luxury",
    tagline: "Quiet, dark, precious: less in the frame, more presence",
    surfaces: ALL,
    composition:
      "restraint: one subject in deep space, most of the frame in shadow or calm tone, one precise highlight that says craft",
    typography: "a fine serif or thin sans, very small and widely spaced, with lots of air",
    textMode: "either",
    never: [
      "discount badges or exclamation marks",
      "bright saturated colours",
      "busy props",
      "anything that looks cheap or mass-produced",
    ],
    asks: /\b(?:luxur\w*|exclusive|haute|couture|opulent|prestige|high[- ]end|bespoke|atelier)\b/i,
    layouts: {
      post: [
        "spotlight-noir",
        "quiet-editorial",
        "sculpted-backdrop",
        "glossy-macro",
        "carved-relief",
        "mirror-kaleidoscope",
      ],
      ad: ["bold-type", "note-card", "testimonial"],
      hero: ["shadow-play", "glow-sweep", "macro-crop", "podium-stack"],
      video: ["product-reveal", "product-showcase", "mood-broll", "product-motion"],
    },
    light: ["low-key-noir", "rim-kicker", "spotlight", "window-shadows", "backlit"],
    camera: ["tele-135", "macro-100", "hero-low-35", "eye-85"],
    set: ["velvet-drape", "stone-slab", "mirror-acrylic", "sculpted-plinth", "concrete"],
    grade: ["rich-deep", "muted-matte", "warm-film"],
    move: ["orbit", "light-sweep", "macro-glide", "push-in", "rack-focus"],
  },
  {
    id: "ecommerce-packshot",
    label: "Shop image",
    tagline: "Clean, true-to-life product shots for a store or listing",
    physicalOnly: true,
    surfaces: ALL,
    composition:
      "the whole product, upright and fully sharp, true colour, centred with even margins so it reads at thumbnail size",
    typography: "plain legible sans: the product name and one benefit, nothing more",
    textMode: "code",
    never: [
      "props hiding any part of the product",
      "dramatic shadows hiding detail",
      "colour casts that change the product's colour",
    ],
    asks: /\b(?:packshot|white background|catalog(?:ue)?|listing|amazon|shopify|marketplace|product page|e-?commerce|store image|pdp)\b/i,
    layouts: {
      post: ["clean-split", "benefit-list", "flat-lay-story", "annotated-giant"],
      ad: ["big-number", "three-steps", "bold-type"],
      hero: ["podium-stack", "floating", "benefit-column", "colour-split"],
      video: ["turntable", "product-motion", "product-showcase"],
    },
    light: ["high-key", "soft-daylight"],
    camera: ["straight-on-90", "three-quarter-50", "top-down-50"],
    set: ["seamless-paper", "colour-block", "sculpted-plinth"],
    grade: ["clean-neutral", "cool-crisp"],
    move: ["turntable", "push-in", "locked-off"],
  },
  {
    id: "cinematic-campaign",
    label: "Cinematic campaign",
    tagline: "A film still from the brand's own world",
    surfaces: ALL,
    composition:
      "a frame from a film: the subject placed with intent in a real, atmospheric world, depth from foreground to background, light that tells the time of day",
    typography: "a short campaign line, large, with wide cinematic title spacing",
    textMode: "art",
    never: ["flat even light", "stock-photo smiles", "passport-style centred framing"],
    asks: /\b(?:cinematic|film|epic|blockbuster|movie|trailer|campaign film)\b/i,
    layouts: {
      post: [
        "hero-world",
        "peak-action",
        "double-exposure",
        "portal-pop-out",
        "what-if-render",
        "touchpoint-world",
      ],
      ad: ["bold-type", "problem-question", "testimonial"],
      hero: ["shadow-play", "glow-sweep", "ingredient-world", "wet-glass"],
      video: ["product-reveal", "brand-story", "mood-broll", "product-showcase"],
    },
    light: ["backlit", "golden-hour", "practical-night", "low-key-noir", "gel-accent"],
    camera: ["wide-24", "hero-low-35", "tele-135"],
    set: ["city-night", "sand-dune", "water-surface", "concrete", "botanical"],
    grade: ["teal-amber", "warm-film", "rich-deep"],
    move: ["crane-down", "parallax-slide", "pull-back-reveal", "push-in", "orbit"],
  },
  {
    id: "launch",
    label: "Launch",
    tagline: "A reveal: something new, announced with drama",
    surfaces: ALL,
    composition:
      "a reveal: the new thing emerging from darkness or light, the only lit object, with one clear place for the launch line",
    typography:
      "the launch line large (NEW, the product's name or the date), the detail small beneath",
    textMode: "code",
    never: ["anything that looks old or used", "a date or price nobody gave"],
    asks: /\b(?:launch\w*|brand[- ]new|all[- ]new|introducing|meet the|just dropped|coming soon|unveil\w*|debut|now available)\b/i,
    layouts: {
      post: [
        "spotlight-noir",
        "monument-object",
        "portal-pop-out",
        "exploded-view",
        "name-on-the-wall",
      ],
      ad: ["bold-type", "big-number", "problem-question"],
      hero: ["glow-sweep", "shadow-play", "floating", "texture-burst"],
      video: ["launch-teaser", "product-reveal", "product-showcase", "offer-teaser"],
    },
    light: ["spotlight", "low-key-noir", "gel-accent", "backlit", "rim-kicker"],
    camera: ["hero-low-35", "three-quarter-50", "macro-100"],
    set: ["mirror-acrylic", "colour-block", "concrete", "seamless-paper"],
    grade: ["rich-deep", "vivid-pop", "cool-crisp"],
    move: ["pull-back-reveal", "light-sweep", "push-in", "crane-down"],
  },
  {
    id: "promo-offer",
    label: "Offer",
    tagline: "The deal, impossible to miss and honest",
    surfaces: ALL,
    composition:
      "the offer is the hero: the number or deal reads first, the product or reason second, the terms last and small",
    typography: "the number huge in the brand's heading font, the terms small, plain and honest",
    textMode: "code",
    never: [
      "urgency nobody set (fake countdowns, 'last chance')",
      "invented prices or struck-through prices",
      "more than one offer",
    ],
    asks: /(?:\bsale\b|%\s?off\b|\bdiscount\w*|\bdeals?\b|special offer|limited offer|promo code|discount code|\bcoupon|\bbogo\b|free shipping|black friday|cyber monday|clearance)/i,
    layouts: {
      post: ["number-monument", "callout-board", "sticker-journey", "pop-collage", "clean-split"],
      ad: ["big-number", "bold-type", "note-card", "problem-question"],
      hero: ["colour-split", "type-wall", "podium-stack", "texture-burst"],
      video: ["offer-teaser", "motion-graphics"],
    },
    light: ["high-key", "gel-accent", "soft-daylight"],
    camera: ["three-quarter-50", "top-down-50", "straight-on-90"],
    set: ["colour-block", "seamless-paper"],
    grade: ["vivid-pop", "clean-neutral"],
    move: ["push-in", "turntable", "locked-off"],
  },
  {
    id: "social-ad",
    label: "Scroll-stopper",
    tagline: "A bold feed ad built to stop the thumb",
    surfaces: ALL,
    composition:
      "one surprising image read in under two seconds: a single strong focal point, bold contrast, the hook line in the top third",
    typography: "one bold hook line of 3-7 words in the top third, thumb-stopping",
    textMode: "code",
    never: ["tiny text", "more than two messages", "stock-photo smiles"],
    asks: /\b(?:scroll|reels?|tiktok|thumb|hook|viral|feed ad|meta ad|instagram ad)\b/i,
    layouts: {
      post: [
        "literal-metaphor",
        "pop-collage",
        "peak-action",
        "what-if-render",
        "mixed-media-breakout",
        "sticker-journey",
      ],
      ad: ["problem-question", "testimonial", "note-card", "bold-type", "three-steps"],
      hero: ["texture-burst", "colour-split", "floating", "ingredient-world"],
      video: ["broll-hook", "product-demo", "before-after"],
    },
    light: ["high-key", "gel-accent", "soft-daylight", "golden-hour"],
    camera: ["phone-26", "eye-85", "hero-low-35", "top-down-50"],
    set: ["colour-block", "home-counter", "seamless-paper", "botanical"],
    grade: ["vivid-pop", "warm-film", "clean-neutral"],
    move: ["handheld-follow", "push-in", "top-down-drift"],
  },
  {
    id: "editorial-lifestyle",
    label: "Editorial lifestyle",
    tagline: "A real moment, shot like a magazine story",
    surfaces: ALL,
    composition:
      "a real moment in a real place, the product or service part of life rather than posed, natural light and honest detail",
    typography: "a small editorial headline set like a magazine cover line",
    textMode: "either",
    never: ["posed stock-photo smiles", "sterile perfect sets", "over-retouched skin"],
    asks: /\b(?:lifestyle|editorial|real life|magazine|day in the life)\b/i,
    layouts: {
      post: [
        "quiet-editorial",
        "portrait-backdrop",
        "flat-lay-story",
        "touchpoint-world",
        "double-exposure",
      ],
      ad: ["testimonial", "note-card", "bold-type"],
      hero: ["shadow-play", "ingredient-world", "macro-crop"],
      video: ["brand-story", "mood-broll", "how-it-works"],
    },
    light: ["window-shadows", "soft-daylight", "golden-hour", "overcast-soft"],
    camera: ["eye-85", "wide-24", "top-down-50", "tele-135"],
    set: ["home-counter", "linen-fold", "wood-grain", "botanical", "workspace"],
    grade: ["warm-film", "muted-matte", "pastel-soft"],
    move: ["parallax-slide", "handheld-follow", "rack-focus", "push-in"],
  },
  {
    id: "product-in-hand",
    label: "In hand",
    tagline: "The product held and used, at real scale",
    physicalOnly: true,
    handHeld: true,
    // A hero poster forbids hands (ADR-0040), so this is a post, ad or video.
    surfaces: ["post", "ad", "video"],
    composition:
      "one natural hand holding or using the product at real scale, the label facing the camera and never covered by fingers",
    typography: "a short line beside the hand, never over the product",
    textMode: "either",
    never: [
      "extra, merged or oversized fingers",
      "the hand covering the label",
      "a real or famous person",
    ],
    asks: /\b(?:in (?:my |your |the )?hands?|holding|hand-?held|in use|hands? on)\b/i,
    layouts: {
      post: ["touchpoint-world", "portrait-backdrop", "peak-action", "quiet-editorial"],
      ad: ["testimonial", "problem-question", "note-card"],
      hero: [],
      video: ["product-demo", "product-showcase"],
    },
    light: ["soft-daylight", "golden-hour", "window-shadows"],
    camera: ["eye-85", "phone-26", "macro-100"],
    set: ["home-counter", "botanical", "linen-fold", "city-night"],
    grade: ["warm-film", "clean-neutral"],
    move: ["handheld-follow", "push-in", "rack-focus"],
  },
  {
    id: "comparison",
    label: "Comparison",
    tagline: "Side by side, so the difference is obvious",
    surfaces: ["post", "ad", "video"],
    composition:
      "two clear halves or columns with the same framing, so only the difference changes; the brand's side is lit and in colour",
    typography: "short parallel labels for each side, one verdict line",
    textMode: "code",
    never: [
      "naming or showing a competitor's brand or pack",
      "invented figures",
      "misleading scales",
    ],
    asks: /(?:\bvs\.?\b|versus|compar\w*|before.{0,12}after|instead of|switch(?:ing)? from|better than)/i,
    layouts: {
      post: ["clean-split", "callout-board", "benefit-list", "annotated-giant"],
      ad: ["us-vs-them", "before-after", "three-steps"],
      hero: ["colour-split", "benefit-column"],
      video: ["before-after", "how-it-works", "motion-graphics"],
    },
    light: ["high-key", "soft-daylight"],
    camera: ["straight-on-90", "three-quarter-50", "top-down-50"],
    set: ["colour-block", "seamless-paper"],
    grade: ["clean-neutral", "cool-crisp"],
    move: ["locked-off", "parallax-slide"],
  },
  {
    id: "minimalist",
    label: "Minimal",
    tagline: "One thing, lots of space, nothing extra",
    surfaces: ALL,
    composition:
      "one subject and empty space: at least half the frame is calm, a single tone or texture, perfectly balanced",
    typography: "one small line with generous margins, nothing else",
    textMode: "either",
    never: ["more than one prop", "gradients or busy texture", "extra icons or shapes"],
    asks: /\b(?:minimal\w*|less is more|understated|clean and simple)\b/i,
    layouts: {
      post: ["quiet-editorial", "sculpted-backdrop", "clean-split", "carved-relief"],
      ad: ["bold-type", "note-card"],
      hero: ["floating", "shadow-play", "podium-stack"],
      video: ["product-motion", "mood-broll"],
    },
    light: ["soft-daylight", "window-shadows", "overcast-soft", "high-key"],
    camera: ["tele-135", "three-quarter-50", "straight-on-90"],
    set: ["seamless-paper", "linen-fold", "concrete", "sculpted-plinth"],
    grade: ["muted-matte", "clean-neutral", "pastel-soft"],
    move: ["locked-off", "push-in", "rack-focus"],
  },
  {
    id: "typographic",
    label: "Type-led",
    tagline: "The words are the picture",
    surfaces: ["post", "ad", "hero", "video"],
    composition:
      "type is the image: one huge word or line fills the frame, the product or a single object small against it or partly behind it",
    typography: "one huge word or line in the brand's font, tight leading, at most 12 words in all",
    textMode: "code",
    never: ["more than 12 words", "decorative fonts that hurt reading", "words over faces"],
    asks: /\b(?:typograph\w*|quote|statement|manifesto|big text|words only|announcement)\b/i,
    layouts: {
      post: ["name-on-the-wall", "material-lettering", "number-monument", "mixed-media-breakout"],
      ad: ["bold-type", "big-number", "note-card"],
      hero: ["type-wall"],
      video: ["motion-graphics", "broll-hook"],
    },
    light: ["high-key", "gel-accent", "soft-daylight"],
    camera: ["straight-on-90", "three-quarter-50", "top-down-50"],
    set: ["colour-block", "seamless-paper", "concrete"],
    grade: ["vivid-pop", "clean-neutral", "cool-crisp"],
    move: ["locked-off", "push-in"],
  },
  {
    id: "seasonal",
    label: "Seasonal",
    tagline: "The brand dressed for a season or occasion",
    surfaces: ALL,
    composition:
      "the brand's everyday look with the occasion's few allowed touches (its light, one symbolic prop, its colours as accents), never a costume",
    typography: "the occasion's greeting or line, warm and short",
    textMode: "either",
    never: [
      "religious symbols used as decoration",
      "cultural clichés",
      "another brand's seasonal mascot",
    ],
    asks: /\b(?:eid|ramadan|diwali|christmas|holidays?|new year|valentine'?s?|mother'?s day|father'?s day|summer|winter|spring|autumn|back to school|halloween|seasonal|festive|gifting|gift guide)\b/i,
    layouts: {
      post: ["occasion-symbol", "hero-world", "flat-lay-story", "miniature-diorama", "pop-collage"],
      ad: ["bold-type", "note-card", "big-number"],
      hero: ["ingredient-world", "texture-burst", "glow-sweep", "floating"],
      video: ["mood-broll", "offer-teaser", "product-showcase"],
    },
    light: ["golden-hour", "practical-night", "backlit", "soft-daylight"],
    camera: ["three-quarter-50", "top-down-50", "eye-85"],
    set: ["botanical", "wood-grain", "velvet-drape", "sand-dune", "linen-fold"],
    grade: ["warm-film", "rich-deep", "pastel-soft"],
    move: ["crane-down", "push-in", "parallax-slide"],
  },
];

export function isCreativeCategory(value: unknown): value is CreativeCategoryId {
  return typeof value === "string" && (CREATIVE_CATEGORY_IDS as readonly string[]).includes(value);
}

export function creativeCategory(id: CreativeCategoryId): CreativeCategory {
  return CREATIVE_CATEGORIES.find((c) => c.id === id)!;
}

/** Whether a category can be made for this product on this surface. */
export function categoryFits(
  category: CreativeCategory,
  surface: CreativeSurface,
  product: { physical: boolean; handHeld: boolean } | null,
): boolean {
  if (!category.surfaces.includes(surface)) return false;
  if (category.physicalOnly && !product?.physical) return false;
  if (category.handHeld && !product?.handHeld) return false;
  return true;
}
