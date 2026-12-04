// Shared primitives for generating post images.
// Used by:
//   • StudioCanvasModal (draft/review composer)
//   • GeneratePostImageButton (approval cards, recent posts, anywhere a
//     post body + brand DNA is available)
//
// Design goals:
//   • ONE image per (postId, size) — cached in sessionStorage so switching
//     platforms, opening the modal, or coming back to the rail never re-bills.
//   • Prompt is deeply personalized from Brand DNA + the post's hook line.
//   • Stable "style seed" per post keeps every aspect ratio visually consistent
//     so square / landscape / portrait feel like one campaign.

import { industryOf } from "@/lib/studio/knowledge/industries";
import { emitAppEvent } from "@/lib/app-events";
import type { PlatformId } from "@/lib/social-platforms";
import { PLATFORMS } from "@/lib/social-platforms";
import { describeFont } from "@/lib/brand-look/fonts";
import { deriveCreativeBrief, validateCreativeBrief } from "./creative-brief";
import { deriveCreativeStrategy, strategyPromptLines } from "./creative-strategy";
import {
  NOT_GENERIC_RULES,
  categoryPictureLines,
  memeLayout as memeLayoutById,
  type Category,
} from "./studio/categories";
import { hexToRgb, normalizeHex, pickTextOn, relLuminance } from "@/lib/color";
import {
  CRAFT_RULES,
  archetypeById,
  archetypePromptLines,
  heroSubject,
  pickArchetype,
  sellsPhysicalProduct,
  type ArchetypeId,
} from "@/lib/studio/art-direction";
import {
  TYPE_SYSTEM,
  deliverablePromptLines,
  detectDeliverable,
  qualityCheckLines,
  verbatimTextBlock,
  type DeliverableId,
} from "@/lib/studio/creative-knowledge";

export type ImgSize = "1024x1024" | "1792x1024" | "1024x1792";

export type ImageFormat = {
  size: ImgSize;
  label: string;
  ratio: string;
  use: string;
};

export const IMAGE_FORMATS: ImageFormat[] = [
  { size: "1024x1024", label: "Square", ratio: "1:1", use: "General social posts" },
  { size: "1792x1024", label: "Landscape", ratio: "16:9", use: "LinkedIn and wide layouts" },
  { size: "1024x1792", label: "Vertical", ratio: "9:16", use: "Stories and vertical content" },
];

export const imageFormatForSize = (size: ImgSize): ImageFormat =>
  IMAGE_FORMATS.find((format) => format.size === size) ?? IMAGE_FORMATS[0];

/** Instagram-first default. Every post image starts at 1:1 unless the user
 *  explicitly opts into a platform-optimal size via autoSize=true. */
export const DEFAULT_IMG_SIZE: ImgSize = "1024x1024";

export const SIZE_LABEL: Record<ImgSize, string> = {
  "1024x1024": "Square · 1:1",
  "1792x1024": "Landscape · 16:9",
  "1024x1792": "Vertical · 9:16",
};

export const OPTIMAL_SIZE_BY_PLATFORM: Record<PlatformId, ImgSize> = {
  linkedin: "1792x1024",
  twitter: "1792x1024",
  facebook: "1792x1024",
  instagram: "1024x1024",
  threads: "1024x1024",
  tiktok: "1024x1792",
  youtube: "1792x1024",
  pinterest: "1024x1792",
};

export const sizeForPlatform = (p?: PlatformId | null): ImgSize =>
  (p && OPTIMAL_SIZE_BY_PLATFORM[p]) || DEFAULT_IMG_SIZE;

export type BrandColorLite = { name?: string; hex: string };

export type BrandDnaLite = {
  brandName?: string;
  oneLiner?: string;
  about?: string;
  voice?: string;
  audience?: string;
  values?: string;
  products?: string;
  doRules?: string;
  dontRules?: string;
  websiteUrl?: string | null;
  industry?: string;
  businessModel?: string;
  mission?: string;
  vision?: string;
  positioning?: string;
  uniqueValueProp?: string;
  keywords?: string[];
  audienceTags?: string[];
  valueTags?: string[];
  colors?: BrandColorLite[];
  fonts?: string[];
  logoUrl?: string | null;
  faviconUrl?: string | null;
};

export function loadBrandDna(workspaceId?: string | null): BrandDnaLite | null {
  if (!workspaceId || typeof window === "undefined") return null;
  const keys = [
    `brand-dna:v3:${workspaceId}`,
    `brand-dna:v2:${workspaceId}`,
    `brand-dna:${workspaceId}`,
  ];
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) return JSON.parse(raw) as BrandDnaLite;
    } catch {}
  }
  return null;
}

/* ---------------- Shared visual system ---------------- */

export type VisualPalette = {
  id: string;
  label: string;
  promptDescription: string;
  bg: string; // background hex
  surface: string; // card surface hex
  fg: string; // primary text hex
  muted: string; // muted text hex
  accent: string; // brand accent hex
};

const PALETTES: VisualPalette[] = [
  {
    id: "cool-editorial",
    label: "Cool editorial",
    promptDescription: "cool editorial palette — deep slate, off-white, and one warm coral accent",
    bg: "#0F172A",
    surface: "#F8FAFC",
    fg: "#0B1220",
    muted: "#475569",
    accent: "#F97066",
  },
  {
    id: "warm-neutral",
    label: "Warm neutral",
    promptDescription: "warm neutral palette — sand, cream, espresso, with a single vivid accent",
    bg: "#F5EFE6",
    surface: "#FFFDF8",
    fg: "#2A1E12",
    muted: "#7A6A55",
    accent: "#C2410C",
  },
  {
    id: "mono-contrast",
    label: "Mono contrast",
    promptDescription:
      "high-contrast monochrome — near-black on bone-white with one saturated accent",
    bg: "#0A0A0A",
    surface: "#FAFAF7",
    fg: "#0A0A0A",
    muted: "#525252",
    accent: "#22C55E",
  },
  {
    id: "soft-gradient",
    label: "Soft modern",
    promptDescription: "soft modern gradient — pastel-to-neutral wash with crisp black type",
    bg: "#EEF2FF",
    surface: "#FFFFFF",
    fg: "#111827",
    muted: "#6B7280",
    accent: "#6366F1",
  },
  {
    id: "premium-dark",
    label: "Premium dark",
    promptDescription:
      "premium dark palette — midnight navy background with luminous highlights and a mint accent",
    bg: "#0B1220",
    surface: "#111827",
    fg: "#F8FAFC",
    muted: "#94A3B8",
    accent: "#5EEAD4",
  },
  {
    id: "brand-forward",
    label: "Brand-forward",
    promptDescription:
      "clean brand-forward palette — off-white base, charcoal type, one confident accent",
    bg: "#FAFAF9",
    surface: "#FFFFFF",
    fg: "#18181B",
    muted: "#71717A",
    accent: "#2563EB",
  },
];

const COMPOSITIONS = [
  "off-center subject, generous negative space, editorial poise",
  "centered hero subject, symmetric framing, magazine cover energy",
  "rule-of-thirds layout with layered depth and one focal element",
  "flat editorial grid, single strong focal point, deliberate whitespace",
  "asymmetric split — visual on one side, breathing room on the other",
];

const TYPOGRAPHIES = [
  {
    promptDescription: "modern grotesque sans-serif, tight tracking, confident hierarchy",
    fontFamily: `"Inter", "Helvetica Neue", system-ui, sans-serif`,
    weight: 700,
    tracking: "-0.02em",
  },
  {
    promptDescription: "clean geometric sans-serif, generous leading, editorial restraint",
    fontFamily: `"Space Grotesk", "Inter", system-ui, sans-serif`,
    weight: 600,
    tracking: "-0.01em",
  },
  {
    promptDescription: "premium serif display + minimal sans support, magazine feel",
    fontFamily: `"Fraunces", "Playfair Display", Georgia, serif`,
    weight: 600,
    tracking: "-0.015em",
  },
];

export type BrandVisualSystem = {
  palette: VisualPalette;
  composition: string;
  typography: (typeof TYPOGRAPHIES)[number];
};

/**
 * Deterministic 32-bit FNV-1a hash. Same input → same output, in any
 * runtime (Node, edge, browser). Used to pick a stable palette / composition
 * / typography per post so every regeneration and every aspect ratio for the
 * same post lands on the same visual identity.
 */
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h >>> 0;
}

/**
 * Short human-readable seed token derived from (brand, post). Included in
 * the prompt as an explicit "style anchor" so the model has a repeatable
 * handle across regenerations of the same post.
 */
export function getStyleSeed(
  brand: BrandDnaLite | null,
  seedKey: string,
  workspaceName?: string | null,
): string {
  const brandName = (brand?.brandName || workspaceName || "brand").trim().toLowerCase();
  // Intentionally exclude mutable brand fields (voice/industry/values) from
  // the seed basis — editing Brand DNA must never change a post's visual
  // identity once it exists. Only (brand identity + post id) drives it.
  const h = fnv1a(`${brandName}::${seedKey}`);
  return `sty-${h.toString(36).padStart(7, "0").slice(0, 7)}`;
}

/** Build a palette from the user's real brand colors when available.
 *  Falls back to the deterministic seeded palette otherwise. */
function paletteFromBrand(
  brand: BrandDnaLite | null,
  _fallback: VisualPalette,
): VisualPalette | null {
  const raw = (brand?.colors ?? [])
    .map((c) => ({ name: c?.name, hex: normalizeHex(c?.hex) }))
    .filter((c) => c.hex) as { name?: string; hex: string }[];
  if (raw.length === 0) return null;

  // Sort by luminance to identify surface / bg / accent slots.
  const sorted = [...raw].sort((a, b) => relLuminance(b.hex) - relLuminance(a.hex));
  const lightest = sorted[0].hex;
  const darkest = sorted[sorted.length - 1].hex;
  // Accent = the most saturated color (max range between channels).
  const accent = raw.reduce<{ hex: string; range: number }>(
    (best, c) => {
      const [r, g, b] = hexToRgb(c.hex);
      const range = Math.max(r, g, b) - Math.min(r, g, b);
      return range > best.range ? { hex: c.hex, range } : best;
    },
    { hex: raw[0].hex, range: -1 },
  ).hex;

  // Prefer light surface + dark ink; if brand is dark-first, invert.
  const brandIsDark = relLuminance(lightest) < 0.45;
  const bg = brandIsDark ? darkest : lightest;
  const surface = brandIsDark ? "#FFFFFF" : lightest;
  const fg = pickTextOn(surface);
  const muted = brandIsDark ? "#94A3B8" : "#525252";

  const named = raw
    .slice(0, 5)
    .map((c) => `${c.name ? c.name + " " : ""}${c.hex}`)
    .join(", ");

  return {
    id: "brand-real",
    label: "Brand palette",
    promptDescription: `EXACT brand palette (use these hex values verbatim, do not invent new colors): ${named}. Accent color: ${accent}.`,
    bg,
    surface,
    fg,
    muted,
    accent,
  };
}

function typographyFromBrand(
  brand: BrandDnaLite | null,
  _fallback: (typeof TYPOGRAPHIES)[number],
  describeType = false,
): (typeof TYPOGRAPHIES)[number] | null {
  const fonts = (brand?.fonts ?? []).map((f) => (f || "").trim()).filter(Boolean);
  if (fonts.length === 0) return null;
  const primary = fonts[0];
  const secondary = fonts[1];
  return {
    // Round 10 (type pack): the image model gets the type in words, never a
    // font name it can't draw. Off: the original line, byte for byte.
    promptDescription: describeType
      ? `Brand typography — headline set in ${describeFont(primary)}${secondary && secondary !== primary ? `, supporting words in ${describeFont(secondary)}` : ""}. Match the weight, tracking and rhythm of the brand's real type.`
      : `EXACT brand typography — headline set in "${primary}"${secondary ? `, body/support set in "${secondary}"` : ""}. Match the weight, tracking, and rhythm of the real brand type system.`,
    fontFamily: `"${primary}", ${secondary ? `"${secondary}", ` : ""}system-ui, sans-serif`,
    weight: 700,
    tracking: "-0.015em",
  };
}

export function getBrandVisualSystem(
  brand: BrandDnaLite | null,
  seedKey: string,
  workspaceName?: string | null,
  /** Round 10, type pack on: describe the brand's fonts in words (no names). */
  describeType = false,
): BrandVisualSystem & { paletteSource: "brand" | "seeded"; typographySource: "brand" | "seeded" } {
  const brandName = (brand?.brandName || workspaceName || "brand").trim().toLowerCase() || "brand";
  const h = fnv1a(`${brandName}::${seedKey || "default"}`);
  const paletteIdx = h % PALETTES.length;
  const compIdx = fnv1a(`c:${brandName}::${seedKey || "default"}`) % COMPOSITIONS.length;
  const typoIdx = fnv1a(`t:${brandName}::${seedKey || "default"}`) % TYPOGRAPHIES.length;
  const fallbackPalette = PALETTES[paletteIdx];
  const fallbackTypo = TYPOGRAPHIES[typoIdx];
  const brandPalette = paletteFromBrand(brand, fallbackPalette);
  const brandTypo = typographyFromBrand(brand, fallbackTypo, describeType);
  return {
    palette: brandPalette ?? fallbackPalette,
    composition: COMPOSITIONS[compIdx],
    typography: brandTypo ?? fallbackTypo,
    paletteSource: brandPalette ? "brand" : "seeded",
    typographySource: brandTypo ? "brand" : "seeded",
  };
}

/* ---------------- Voice → visual mood mapping ---------------- */

/** Derive an explicit visual mood + image-style hint from brand voice keywords.
 *  This turns fuzzy "brand voice" text into concrete art direction the model
 *  can actually execute on. */
export function deriveMoodFromVoice(
  voice?: string | null,
  values?: string | null,
  industry?: string | null,
): string {
  const text = `${voice ?? ""} ${values ?? ""} ${industry ?? ""}`.toLowerCase();
  const moods: string[] = [];
  const has = (...kw: string[]) => kw.some((k) => text.includes(k));

  if (has("playful", "fun", "friendly", "quirky", "bold"))
    moods.push("energetic, expressive, high-saturation accents, dynamic composition");
  if (has("premium", "luxury", "elegant", "sophisticated", "refined"))
    moods.push("understated luxury, editorial restraint, generous whitespace, museum-grade craft");
  if (has("technical", "engineer", "developer", "b2b", "enterprise", "saas"))
    moods.push("precise, systematic, grid-aligned, information-dense but clean");
  if (has("wellness", "calm", "mindful", "gentle", "warm", "human"))
    moods.push("soft, warm, humanist, natural light, organic shapes");
  if (has("modern", "minimal", "clean", "simple"))
    moods.push("modernist minimalism, high whitespace ratio, one hero element");
  if (has("creative", "artistic", "design", "studio"))
    moods.push("art-directed, editorial magazine cover energy, confident negative space");
  if (has("finance", "fintech", "trust", "secure", "reliable"))
    moods.push("confident, structured, restrained palette, precise geometry");
  // The category's own look (knowledge/industries.ts) beats a generic default:
  // a restaurant and a SaaS brand never get the same picture.
  const category = industryOf(industry, null);
  if (category) return [moods[0], category.look].filter(Boolean).join("; ");
  if (moods.length === 0) moods.push("modern editorial, premium, confident, feed-native");
  return moods.slice(0, 2).join("; ");
}

/** Map brand character to an image style hint (best-effort, string only —
 *  server passes it through verbatim; unrecognized values fall back cleanly). */
export function deriveImageStyle(
  voice?: string | null,
  industry?: string | null,
): "realistic_image" | "digital_illustration" | "vector_illustration" {
  const text = `${voice ?? ""} ${industry ?? ""}`.toLowerCase();
  if (/(photo|realistic|lifestyle|product shot|wellness|food|fashion|travel)/.test(text))
    return "realistic_image";
  if (/(tech|saas|b2b|fintech|enterprise|developer|api|platform)/.test(text))
    return "vector_illustration";
  return "digital_illustration";
}

/* ---------------- Prompt builder ---------------- */

export type PromptInspection = {
  brandName: string;
  seedKey: string;
  styleSeed: string;

  size: ImgSize;
  platform?: PlatformId | null;
  autoSize?: boolean;
  hook: string;
  snippet: string;
  brandFields: { key: string; label: string; value: string; used: boolean }[];
  visual: {
    palette: VisualPalette;
    composition: string;
    typographyDescription: string;
    typographyFamily: string;
  };
  aspectLine: string;
  platformLine: string;
  /** The campaign layout the picture is staged on, if one was used. */
  artDirection: { id: ArchetypeId; name: string } | null;
  /** The kind of asset the piece was briefed as (creative-knowledge.ts). */
  deliverable: { id: DeliverableId; name: string };
  prompt: string;
};

/** Corner that use-post-image will composite the logo into. Story format
 *  uses top-left to stay clear of the bottom Reels UI chrome; feed formats
 *  use bottom-right (least-attention zone, keeps the hero visible). */
export function logoCorner(size: ImgSize): "top-left" | "bottom-right" {
  return size === "1024x1792" ? "top-left" : "bottom-right";
}

/** The brand look applied to one image (see imageStyleInput in brand-look/prompt). */
export type ImageStyleInput = {
  name?: string | null;
  /** The visual style block (visualStyleBlock). */
  block: string;
  /** Resolved palette, most important first — overrides Brand DNA colours. */
  colors: string[];
  /** Resolved heading/body fonts — override Brand DNA fonts. */
  fonts: string[];
  maxWords?: number;
  logoCorner?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  useLogo?: boolean;
  /** The style's own layout and mood: they replace the seeded/derived ones. */
  composition?: string;
  mood?: string;
  /** Reference images attached to the request, and how closely to follow them. */
  references?: { count: number; strength: "world" | "close" | "exact" };
};

const SUPPORT_LABEL: Record<string, string> = {
  eyebrow: "Eyebrow label",
  body: "Supporting sentence",
  item: "List item",
  button: "Button",
};

const STYLE_NEVER =
  "• Absolutely NOT: off-palette colors, low-resolution textures, decorative clutter, or any look the brand style above does not use.";

function textRule(maxWords: number): string {
  return maxWords === 0
    ? "• NO text on the image at all. No letters, no words, no numbers."
    : `• If any text appears, it must be a short real phrase pulled directly from the post hook (max ${maxWords} words). No lorem ipsum, no gibberish, no repeated letters, no misspellings.`;
}

/**
 * The style, stated first and as the top priority. A style that sits at the
 * end of a long prompt loses to whatever came before it, so the look leads and
 * the brief below it only decides what the image says and shows.
 */
export function styleLead(style: ImageStyleInput): string[] {
  const refs = style.references;
  return [
    `BRAND STYLE${style.name ? ` "${style.name}"` : ""} — THE LOOK, highest priority. This is the brand's own design. Every colour, font, layout and finish choice comes from here; the brief further down only decides what the image says and shows.`,
    ...style.block
      .split("\n")
      .slice(1)
      .map((line) => `• ${line}`),
    ...(refs?.count
      ? [
          refs.strength === "exact"
            ? `REFERENCE IMAGES (${refs.count} attached): these are the brand's own posts. Make this image look like the next post in that exact series: same layout grid, type treatment, palette, background, lighting, graphic elements and finish. Change only the subject and message for this post. Never copy their text.`
            : refs.strength === "world"
              ? `REFERENCE IMAGES (the first ${refs.count} attached): the brand's own artwork. Paint this image in the same world: the same medium and rendering, palette, lighting, finish and type treatment, so it is unmistakably the same brand. Compose it freshly for this post's idea; never copy their subject, layout or text.`
              : `REFERENCE IMAGES (${refs.count} attached): the brand's own posts. A viewer should believe this image came from the same designer: match their layout, palette, background, lighting, type treatment and graphic elements. Create a NEW image for this post; never copy their subject or text.`,
        ]
      : []),
  ];
}

/** The layout line a style supplies, if any (its own words, else its examples). */
function styleComposition(style: ImageStyleInput | null | undefined): string | null {
  if (style?.composition) return style.composition;
  if (style?.references?.count && style.references.strength !== "world")
    return "follow the layout of the attached reference images";
  return null;
}

/**
 * Apply a Style to an image prompt that was built without one (the browser
 * builds post-image prompts before the server knows the style). Drops the
 * generic palette, font, layout and mood lines the style replaces, then leads
 * with the style. A prompt that didn't come from the builder just gets the lead.
 */
export function restyleImagePrompt(prompt: string, style: ImageStyleInput): string {
  const layout = styleComposition(style);
  const lines = prompt
    .split("\n")
    .filter((line) => {
      if (style.colors.length && /^• (EXACT brand palette|Palette \(seeded)/.test(line))
        return false;
      if (
        style.fonts.length &&
        /^• (EXACT brand fonts|Brand type, described|Typography \(seeded)/.test(line)
      )
        return false;
      if (layout && /^• Composition:/.test(line)) return false;
      if (style.mood && /^• Visual mood/.test(line)) return false;
      return true;
    })
    .map((line) => {
      if (/^• Absolutely NOT:/.test(line)) return STYLE_NEVER;
      if (style.maxWords != null && /^• If any text appears/.test(line))
        return textRule(style.maxWords);
      return line;
    });
  return [...styleLead(style), "", ...lines].join("\n");
}

export function buildImagePromptDetailed(args: {
  postBody: string;
  postTitle?: string | null;
  brand: BrandDnaLite | null;
  workspaceName?: string | null;
  platform?: PlatformId | null;
  size: ImgSize;
  seedKey: string;
  /** Changes the concept without changing the brand visual system for this asset. */
  variationKey?: string;
  autoSize?: boolean;
  style?: ImageStyleInput | null;
  /** The layout the concept writer chose; otherwise one is picked to fit. */
  artDirection?: ArchetypeId | null;
  /** Layouts the brand's latest pictures used; a picked layout avoids them. */
  avoidArtDirections?: ArchetypeId[];
  /** Words are added afterward, so the picture carries none. */
  noText?: boolean;
  /** The exact short line the brief chose for the picture, set verbatim. */
  onImageText?: string | null;
  /**
   * The scene the visual brief wrote for this picture (Studio). It is drawn as
   * written and leads the prompt; the post's copy stays the message.
   */
  scene?: string | null;
  /** The kind of post (studio/categories.ts): a native or a designed look. */
  category?: Category | null;
  /** Meme: the layout id and its exact lines, in order. */
  memeLayout?: string | null;
  onImageLines?: string[] | null;
  /** Round 10 (type pack on): fonts described in words, never named. */
  describeType?: boolean;
}): PromptInspection {
  const { postBody, postTitle, brand, workspaceName, platform, size, seedKey, autoSize, style } =
    args;
  const body = (postBody || "").trim();
  const firstLine =
    body
      .split(/\n+/)
      .find((l) => l.trim().length > 0)
      ?.trim() ??
    postTitle ??
    "";
  const hook = firstLine.slice(0, 180);
  const snippet = body.slice(0, 480);

  const brandName = brand?.brandName || workspaceName || "the brand";
  const industry = brand?.industry?.slice(0, 80);
  const oneLiner = brand?.oneLiner?.slice(0, 160);
  const about = brand?.about?.slice(0, 260);
  const offer = brand?.products?.slice(0, 160);
  const audience = brand?.audience?.slice(0, 160);
  const voice = brand?.voice?.slice(0, 160);
  const values = brand?.values?.slice(0, 160);
  const doRules = brand?.doRules?.slice(0, 200);
  const dontRules = brand?.dontRules?.slice(0, 200);
  const mission = brand?.mission?.slice(0, 200);
  const positioning = brand?.positioning?.slice(0, 200);
  const uvp = brand?.uniqueValueProp?.slice(0, 200);
  const model = brand?.businessModel?.slice(0, 120);
  const audienceTags = (brand?.audienceTags ?? []).filter(Boolean).slice(0, 6).join(", ");
  const valueTags = (brand?.valueTags ?? []).filter(Boolean).slice(0, 6).join(", ");
  const keywords = (brand?.keywords ?? []).filter(Boolean).slice(0, 8).join(", ");
  const brandColors = (
    style?.colors.length
      ? style.colors.map((hex) => normalizeHex(hex))
      : (brand?.colors ?? []).map((c) => normalizeHex(c?.hex))
  )
    .filter(Boolean)
    .slice(0, 6) as string[];
  const brandFonts = (style?.fonts.length ? style.fonts : (brand?.fonts ?? []))
    .filter(Boolean)
    .slice(0, 3);
  const hasLogo = style?.useLogo === true && !!brand?.logoUrl;
  const corner = style?.logoCorner ?? logoCorner(size);
  const maxWords = style?.maxWords ?? 6;

  const brandFields: PromptInspection["brandFields"] = [
    { key: "brandName", label: "Brand name", value: brandName, used: !!brandName },
    { key: "industry", label: "Industry", value: industry ?? "", used: !!industry },
    { key: "oneLiner", label: "Positioning", value: oneLiner ?? "", used: !!oneLiner },
    { key: "uvp", label: "UVP", value: uvp ?? "", used: !!uvp },
    { key: "mission", label: "Mission", value: mission ?? "", used: !!mission },
    { key: "products", label: "Offer", value: offer ?? "", used: !!offer },
    { key: "audience", label: "Audience", value: audience ?? "", used: !!audience },
    { key: "audienceTags", label: "Audience tags", value: audienceTags, used: !!audienceTags },
    { key: "voice", label: "Voice", value: voice ?? "", used: !!voice },
    { key: "values", label: "Values", value: values ?? "", used: !!values },
    { key: "valueTags", label: "Value tags", value: valueTags, used: !!valueTags },
    { key: "keywords", label: "Keywords", value: keywords, used: !!keywords },
    { key: "doRules", label: "Brand do's", value: doRules ?? "", used: !!doRules },
    { key: "dontRules", label: "Brand don'ts", value: dontRules ?? "", used: !!dontRules },
    {
      key: "colors",
      label: "Brand colors",
      value: brandColors.join(", "),
      used: brandColors.length > 0,
    },
    {
      key: "fonts",
      label: "Brand fonts",
      value: brandFonts.join(", "),
      used: brandFonts.length > 0,
    },
    { key: "logoUrl", label: "Logo", value: hasLogo ? "provided" : "", used: hasLogo },
  ];

  // A Style's palette and fonts drive the canvas defaults too, not only the
  // "exact palette" line, so nothing in the prompt still points at DNA colours.
  const visualBrand: BrandDnaLite | null = style
    ? {
        ...(brand ?? {}),
        ...(style.colors.length ? { colors: style.colors.map((hex) => ({ hex })) } : {}),
        ...(style.fonts.length ? { fonts: style.fonts } : {}),
      }
    : brand;
  const vis = getBrandVisualSystem(visualBrand, seedKey, workspaceName, args.describeType);
  const styleSeed = getStyleSeed(visualBrand, seedKey, workspaceName);
  const moodLine = deriveMoodFromVoice(voice, values, industry);
  const creativeBrief = deriveCreativeBrief({
    body,
    audience,
    platform,
    size,
  });
  const creativeStrategy = deriveCreativeStrategy({
    body,
    brief: creativeBrief,
    brand,
    platform,
    size,
    variation: fnv1a(args.variationKey ?? seedKey) % 3,
  });

  // A style with its own layout, or posts to match exactly, keeps that layout;
  // otherwise the picture is staged on one proven campaign layout.
  const brandSignals = [industry, oneLiner, about, offer, voice, values, keywords]
    .filter(Boolean)
    .join(" ");
  const physical = sellsPhysicalProduct(brandSignals);
  const allowPeople = !/\bno (people|faces|humans|models|person)\b/i.test(dontRules ?? "");
  const allowText = !args.noText && maxWords !== 0;
  const keepStyleLayout = !!style?.composition || style?.references?.strength === "exact";
  // A native category (a meme, a POV, a customer-style photo) is made like a
  // real person's post: no campaign layout, no studio polish.
  const category = args.category ?? null;
  const native = category?.register === "native";
  const scene = (args.scene ?? "").trim().slice(0, 1600);
  const meme = category?.id === "meme" ? memeLayoutById(args.memeLayout) : null;
  const deliverable = detectDeliverable({
    text: `${postTitle ?? ""}\n${body}`,
    objective: creativeStrategy.objective,
    physicalProduct: physical,
  });
  const archetype =
    keepStyleLayout || native
      ? null
      : (archetypeById(args.artDirection) ??
        pickArchetype({
          format: creativeStrategy.format,
          objective: creativeStrategy.objective,
          brandText: brandSignals,
          physicalProduct: physical,
          allowPeople,
          allowText,
          seed: `${brandName}::${args.variationKey ?? seedKey}`,
          prefer: deliverable.prefer,
          exclude: args.avoidArtDirections,
        }));
  const exactText = (args.onImageText ?? "").replace(/\s+/g, " ").trim();
  // A meme's lines are labelled by its layout (Top, Bottom, POV line…).
  const memeLines =
    meme && allowText
      ? (args.onImageLines ?? [])
          .map((text, i) => ({ label: meme.lines[i] ?? `Line ${i + 1}`, text }))
          .filter((l) => l.text.trim())
          .slice(0, meme.lines.length)
      : [];
  // A rich-text brand's supporting lines arrive as "role: words" (ADR-0048).
  const supporting =
    !meme && allowText
      ? (args.onImageLines ?? []).flatMap((line) => {
          const m = /^(eyebrow|body|item|button):\s*(.+)$/i.exec(line.trim());
          return m ? [{ label: SUPPORT_LABEL[m[1].toLowerCase()], text: m[2] }] : [];
        })
      : [];
  const headlineFits = !!exactText && exactText.split(" ").length <= Math.max(maxWords, 1);
  const verbatim = memeLines.length
    ? verbatimTextBlock({ lines: memeLines })
    : allowText && (headlineFits || supporting.length)
      ? verbatimTextBlock({
          lines: [
            ...supporting.filter((l) => l.label === "Eyebrow label"),
            ...(headlineFits ? [{ label: "Headline", text: exactText }] : []),
            ...supporting.filter((l) => l.label !== "Eyebrow label"),
          ],
        })
      : [];
  const artDirectionLines = archetype
    ? archetypePromptLines(archetype, {
        hero: heroSubject({ products: offer, physical }),
        allowPeople,
        allowText,
        deferToStyle: !!(style && (style.block || style.references?.count)),
      })
    : native
      ? [
          `MADE LIKE A REAL POST — ${category?.label ?? "native"}:`,
          ...(meme ? [`• Meme layout "${meme.name}": ${meme.layout}`] : []),
          ...categoryPictureLines(category).map((rule) => `• ${rule}`),
          ...NOT_GENERIC_RULES.map((rule) => `• ${rule}`),
        ]
      : [
          "CRAFT — what the world's best social creatives share:",
          ...CRAFT_RULES.map((rule) => `• ${rule}`),
        ];

  // Instagram-aware crop-safe zones. Instagram re-crops the same asset
  // across surfaces: feed shows 1:1 (or 4:5 portrait), Explore/Profile grid
  // shows 1:1 center-crop, Reels/Stories show 9:16 full-bleed with UI
  // chrome eating the top ~250px and bottom ~350px on 1080×1920. We keep
  // all critical elements (logo, headline, CTA) inside the intersection of
  // these crops so nothing important is ever clipped when the same image is
  // reused across placements.
  const aspectLine =
    size === "1024x1024"
      ? [
          "SQUARE 1:1 (Instagram feed + profile grid native).",
          "SAFE ZONE: keep all logos, headline text, faces, and CTAs inside the CENTER 82% (≈92px inset on every side of a 1024px canvas).",
          "GRID-CROP SAFE: Instagram profile grid center-crops slightly — nothing critical within 40px of any edge.",
          "STORY REUSE: if this same image were re-cropped to 9:16, only the CENTER VERTICAL BAND (≈576px wide, centered) would survive — put the anchor subject inside that band.",
        ].join(" ")
      : size === "1792x1024"
        ? [
            "LANDSCAPE 16:9 (LinkedIn / X / YouTube thumbnail).",
            "SAFE ZONE: keep logo, headline, faces, and CTAs inside the CENTER 88% horizontally (≈108px inset left/right) and CENTER 82% vertically (≈92px inset top/bottom).",
            "SQUARE-CROP SAFE: assume Instagram may center-crop this to 1:1 — put the anchor subject inside the CENTER SQUARE (1024×1024 crop of the 1792 canvas). Nothing critical in the outer left/right 384px bands.",
            "THUMBNAIL LEGIBILITY: headline must remain readable at 320px wide.",
          ].join(" ")
        : [
            "PORTRAIT 9:16 (Instagram Story / Reel / TikTok).",
            "TOP UI CHROME SAFE ZONE: top 14% of the canvas (≈250px on 1024×1792) is reserved for platform UI (profile pill, close button) — no text, logo, or face there.",
            "BOTTOM UI CHROME SAFE ZONE: bottom 20% (≈360px) is reserved for caption, reactions, and CTA sticker — no critical content there.",
            "CORE SAFE ZONE: keep logo, headline, and subject inside the MIDDLE 66% vertically (rows ~250–1430) and CENTER 86% horizontally (≈72px inset).",
            "FEED-CROP SAFE: if re-cropped to 1:1 for the feed, only the CENTER SQUARE (1024×1024, vertically centered) survives — anchor subject must sit inside that square.",
          ].join(" ");

  const platformLine =
    autoSize && platform
      ? `Optimized for ${PLATFORMS[platform]?.label ?? platform} feed context.`
      : "Instagram-first default sizing — works across every social surface.";

  const cropSafeRule =
    "CROP-SAFE COMPOSITION (non-negotiable): the same asset is reused across 1:1 feed, 9:16 Story, and 16:9 landscape placements. NEVER place logos, wordmarks, headline text, faces, or CTAs against any edge. Treat every edge as a potential crop line. When in doubt, pull critical elements inward toward the CENTER SQUARE of the canvas — that square is the only region guaranteed to survive every crop.";

  const brandDnaHasAny = !!(
    oneLiner ||
    uvp ||
    mission ||
    positioning ||
    about ||
    offer ||
    audience ||
    voice ||
    values ||
    audienceTags ||
    valueTags ||
    keywords ||
    doRules
  );

  const prompt = [
    native
      ? `Make ONE Instagram post picture for ${brandName}${industry ? ` (${industry})` : ""} that looks posted by a real person, not made as an ad.`
      : `Design ONE premium, on-brand social image for ${brandName}${industry ? ` (${industry})` : ""}.`,
    "",
    ...(scene
      ? [
          "SCENE — draw exactly this; it was written for this post and wins over any general guidance below:",
          scene,
          "",
        ]
      : []),
    ...(style && (style.block || style.references?.count) ? [...styleLead(style), ""] : []),
    brandDnaHasAny
      ? "BRAND DNA — the image must feel unmistakably from this brand. Treat these as authoritative source-of-truth:"
      : "BRAND DNA — no explicit brand profile yet, so infer a tasteful, timeless identity from the post message below. Keep it neutral, editorial, and platform-agnostic:",
    oneLiner && `• Positioning: ${oneLiner}`,
    uvp && `• Unique value prop: ${uvp}`,
    mission && `• Mission: ${mission}`,
    positioning && `• Market position: ${positioning}`,
    about && `• About: ${about}`,
    offer && `• Offer / product: ${offer}`,
    model && `• Business model: ${model}`,
    audience && `• Audience: ${audience}`,
    audienceTags && `• Audience tags: ${audienceTags}`,
    voice && `• Voice & tone: ${voice}`,
    values && `• Core values: ${values}`,
    valueTags && `• Value tags: ${valueTags}`,
    keywords && `• Brand keywords: ${keywords}`,
    doRules && `• Brand do's: ${doRules}`,
    "",
    scene
      ? "TOPIC — what the post is about (context only; the SCENE above is what to draw). The caption is posted under the picture: never write it, or any sentence from it, on the image:"
      : "POST MESSAGE — the visual must REINFORCE this message, not describe it literally. Never typeset this copy on the image:",
    scene ? hook && `• ${hook}` : hook && `• Hook: "${hook}"`,
    scene ? "" : `• Draft copy: ${snippet}`,
    "",
    // With a written scene the strategy is already decided; its generic lines only add noise.
    ...(scene ? [] : strategyPromptLines(creativeStrategy)),
    style && (style.block || style.references?.count)
      ? "• Keep the idea, but render it in the brand style above: its medium, layout and colours win over any format named here."
      : "",
    "",
    ...(native ? [] : deliverablePromptLines(deliverable)),
    "",
    ...(category && !native
      ? [
          `CATEGORY — ${category.label}:`,
          ...categoryPictureLines(category).map((rule) => `• ${rule}`),
          ...NOT_GENERIC_RULES.map((rule) => `• ${rule}`),
          "",
        ]
      : []),
    ...artDirectionLines,
    "",
    `VISUAL SYSTEM (style anchor: ${styleSeed}) — LOCK these across every size and every regeneration of this post:`,
    native && brandColors.length > 0
      ? `• Brand colours (${brandColors.join(", ")}) show up as real things in the photo; the photo otherwise keeps its natural colours.`
      : brandColors.length > 0
        ? `• EXACT brand palette (use ONLY these hex values, do NOT invent new colors): ${brandColors.join(", ")}.${style?.colors.length ? " Each colour's job is set in the brand style above." : ` Canvas defaults — bg ${vis.palette.bg}, surface ${vis.palette.surface}, text ${vis.palette.fg}, accent ${vis.palette.accent}.`}`
        : `• Palette (seeded fallback — no brand colors provided): ${vis.palette.promptDescription} Use bg ${vis.palette.bg}, surface ${vis.palette.surface}, text ${vis.palette.fg}, accent ${vis.palette.accent}.`,
    brandFonts.length > 0
      ? args.describeType
        ? `• Brand type, described (draw letters like this, never a named font): ${brandFonts
            .slice(0, 2)
            .map((f, i) => `${i ? "supporting words" : "headline"} in ${describeFont(f)}`)
            .join("; ")}. Match weight, tracking, and rhythm.`
        : `• EXACT brand fonts (or the closest visual equivalent): ${brandFonts.map((f) => `"${f}"`).join(", ")}. Match weight, tracking, and rhythm.`
      : archetype && allowText
        ? `• Typography (seeded fallback — no brand fonts provided): follow the treatment in ART DIRECTION above; for any support line, ${vis.typography.promptDescription}`
        : `• Typography (seeded fallback — no brand fonts provided): ${vis.typography.promptDescription}`,
    `• Composition: ${styleComposition(style) ?? (archetype ? `the "${archetype.name}" layout set out in ART DIRECTION above` : vis.composition)}`,
    style?.mood
      ? `• Visual mood: ${style.mood}.`
      : native
        ? "• Visual mood: everyday and real, the way the brand's customers post, never polished like an ad."
        : `• Visual mood (derived from brand voice): ${moodLine}.`,
    "• Feel: match the brand's stated style and the audience's context. Make the message immediately understandable at feed size.",
    native
      ? "• Rendering quality: a sharp, believable phone photo; real skin, real clutter, natural light. No distorted hands, faces or product details."
      : "• Rendering quality: clean edges, readable contrast, intentional lighting and composition. No fuzzy artifacts, distorted product details, or decorative clutter.",
    hasLogo
      ? `• LOGO OVERLAY: the real brand logo will be composited onto this image after generation in the ${corner} corner at ~12% width. LEAVE THAT CORNER CLEAN — no busy pattern, no text, no faces, no high-contrast detail in that ~18% square region. Do NOT draw any logo, wordmark, monogram, or letter mark yourself.`
      : `• No brand logo provided — do NOT invent a logo, wordmark, or monogram. Compose without any brand mark; keep the corner clean.`,
    native
      ? "• Brand colours appear naturally in the scene (clothes, the product, a wall, a cup), never as a designed frame or colour wash."
      : `• Consistency rule: any other image tagged with style anchor "${styleSeed}" must look like it came from the same art-directed set — same palette, same type system, same compositional grammar. Only reframe for the target aspect ratio.`,
    style?.block
      ? STYLE_NEVER
      : "• Absolutely NOT: stock-photo, clip-art, AI-generic collage, cliché 3D blobs, generic gradient mesh, purple-pink SaaS gradient, off-palette colors, low-resolution textures.",
    "",
    "TEXT ON IMAGE:",
    // A scene-led picture is a clean banner: its one headline, or no words.
    ...(verbatim.length ? verbatim : scene ? [textRule(0)] : [textRule(maxWords)]),
    ...(native
      ? [
          "• Set the words the way Instagram posts set them (see MADE LIKE A REAL POST above), not in the brand's display type. Large, plain, perfectly spelled, legible at thumbnail size.",
        ]
      : [
          "• Type must sit in the brand palette. Kerning tight, hierarchy clear. Legible at thumbnail size.",
          ...(allowText ? TYPE_SYSTEM.map((rule) => `• ${rule}`) : []),
        ]),
    "",
    "GUARDRAILS:",
    "• No watermarks. No logos of other companies. No third-party brand marks.",
    "• No real, famous or identifiable people: anyone shown is a fictional model. No celebrity likeness.",
    "• No unsafe, medical, financial-advice, or regulated-claim imagery.",
    dontRules && `• Brand don'ts: ${dontRules}`,
    "",
    // Studio makes each size on its own, so a scene-led picture isn't squeezed
    // into the centre for crops it will never get.
    scene ? "" : cropSafeRule,
    "QA CHECKLIST — reject or refine the concept if any rule fails:",
    ...validateCreativeBrief(creativeBrief).map((rule) => `• ${rule}`),
    aspectLine,
    platformLine,
    "",
    ...qualityCheckLines({ hasText: allowText, hasProduct: physical }),
  ]
    .filter(Boolean)
    .join("\n");

  return {
    brandName,
    seedKey,
    styleSeed,

    size,
    platform,
    autoSize,
    hook,
    snippet,
    brandFields,
    visual: {
      palette: vis.palette,
      composition: vis.composition,
      typographyDescription: vis.typography.promptDescription,
      typographyFamily: vis.typography.fontFamily,
    },
    aspectLine,
    platformLine,
    artDirection: archetype ? { id: archetype.id, name: archetype.name } : null,
    deliverable: { id: deliverable.id, name: deliverable.name },
    prompt,
  };
}

export function buildImagePrompt(args: Parameters<typeof buildImagePromptDetailed>[0]): string {
  return buildImagePromptDetailed(args).prompt;
}

/* ---------------- Session cache ---------------- */

const CACHE_KEY = "studio:image-cache:v1";
type Cache = Record<string, Partial<Record<ImgSize, string>>>;

function readCache(): Cache {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cache) : {};
  } catch {
    return {};
  }
}

function writeCache(next: Cache) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    // Quota — keep only the most recent 6 posts.
    const ids = Object.keys(next).slice(-6);
    const trimmed: Cache = {};
    for (const id of ids) trimmed[id] = next[id];
    try {
      window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
    } catch {}
  }
}

export function getCachedImage(postId: string | undefined | null, size: ImgSize): string | null {
  if (!postId) return null;
  return readCache()[postId]?.[size] ?? null;
}

export function setCachedImage(postId: string, size: ImgSize, dataUrl: string) {
  const c = readCache();
  c[postId] = { ...(c[postId] || {}), [size]: dataUrl };
  writeCache(c);
  try {
    emitAppEvent("post-image:cached", { postId, size });
  } catch {}
}

export function hasAnyCachedImage(postId: string | undefined | null): boolean {
  if (!postId) return false;
  const bucket = readCache()[postId];
  return !!bucket && Object.values(bucket).some(Boolean);
}

export function getAnyCachedImage(postId: string | undefined | null): string | null {
  if (!postId) return null;
  const bucket = readCache()[postId];
  if (!bucket) return null;
  // Prefer 1:1 (Instagram default), then landscape, then story.
  return bucket["1024x1024"] ?? bucket["1792x1024"] ?? bucket["1024x1792"] ?? null;
}

export type CachedImageEntry = {
  postId: string;
  size: ImgSize;
  dataUrl: string;
};

export function listAllCachedImages(): CachedImageEntry[] {
  const cache = readCache();
  const out: CachedImageEntry[] = [];
  for (const postId of Object.keys(cache)) {
    const bucket = cache[postId] || {};
    for (const size of Object.keys(bucket) as ImgSize[]) {
      const dataUrl = bucket[size];
      if (dataUrl) out.push({ postId, size, dataUrl });
    }
  }
  return out;
}

export function removeCachedImage(postId: string, size?: ImgSize) {
  const c = readCache();
  if (!c[postId]) return;
  if (size) {
    delete c[postId][size];
    if (Object.keys(c[postId]).length === 0) delete c[postId];
  } else {
    delete c[postId];
  }
  writeCache(c);
  try {
    emitAppEvent("post-image:cached", { postId, size, removed: true });
  } catch {}
}
