// Brand look — how a brand's content reads and looks. Stored on Brand DNA as
// `dna.look` (one per workspace); Brand DNA's own colours, fonts, voice, logo
// and rules fill whatever the look leaves empty (see resolve.ts).
//
// Pure and browser-safe. Every field is optional; `parseLook` never throws, it
// drops what doesn't fit and keeps the rest.
import { z } from "zod";

export const LOOK_VERSION = 1;

export const STYLE_FORMATS = [
  "social",
  "carousel",
  "story",
  "article",
  "script",
  "ad",
  "image",
  "video",
  "ugc",
] as const;
export type StyleFormat = (typeof STYLE_FORMATS)[number];

export const STYLE_FORMAT_LABELS: Record<StyleFormat, string> = {
  social: "Posts",
  carousel: "Carousels",
  story: "Stories",
  article: "Articles",
  script: "Scripts",
  ad: "Ads",
  image: "Images",
  video: "Videos",
  ugc: "UGC videos",
};

const hex = z
  .string()
  .trim()
  .regex(/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/)
  .transform(normalizeHex);
const short = (max: number) => z.string().trim().max(max);
const list = (max: number, len: number) => z.array(z.string().trim().min(1).max(len)).max(max);
const slider = z.number().min(0).max(100);

export function normalizeHex(value: string): string {
  let h = value.trim().replace(/^#/, "").toLowerCase();
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return `#${h}`;
}

export const WritingSchema = z.object({
  voice: short(600).optional(),
  tone: z
    .object({
      casual: slider.optional(), // 0 formal ↔ 100 casual
      playful: slider.optional(), // 0 serious ↔ 100 playful
      detailed: slider.optional(), // 0 concise ↔ 100 detailed
      bold: slider.optional(), // 0 understated ↔ 100 bold
    })
    .optional(),
  sentenceLength: z.enum(["short", "mixed", "long"]).optional(),
  readingLevel: z.enum(["simple", "general", "expert"]).optional(),
  casing: z.enum(["sentence", "title", "lower", "upper"]).optional(),
  person: z.enum(["we", "i", "you", "brand"]).optional(),
  emoji: z.enum(["none", "light", "heavy"]).optional(),
  favoriteEmoji: list(8, 16).optional(),
  hashtags: z
    .object({
      count: z.number().int().min(0).max(30).optional(),
      casing: z.enum(["lower", "camel", "any"]).optional(),
      always: list(6, 60).optional(),
    })
    .optional(),
  hooks: list(6, 200).optional(),
  cta: short(300).optional(),
  formatting: z
    .object({
      lineBreaks: z.enum(["dense", "airy"]).optional(),
      bullets: z.boolean().optional(),
      maxChars: z.number().int().min(40).max(10_000).optional(),
    })
    .optional(),
  signaturePhrases: list(8, 120).optional(),
  bannedWords: list(30, 60).optional(),
  examples: list(3, 800).optional(),
  language: short(40).optional(),
  perFormat: z
    .object({
      social: short(400).optional(),
      article: short(400).optional(),
      script: short(400).optional(),
      ad: short(400).optional(),
    })
    .optional(),
});
export type WritingStyle = z.infer<typeof WritingSchema>;

export const PaletteSchema = z.object({
  primary: hex.optional(),
  secondary: hex.optional(),
  accent: hex.optional(),
  background: hex.optional(),
  text: hex.optional(),
  extra: z.array(hex).max(6).optional(),
});
export type StylePalette = z.infer<typeof PaletteSchema>;

export const TypographySchema = z.object({
  heading: short(60).optional(),
  body: short(60).optional(),
  accent: short(60).optional(),
  headingWeight: z.number().int().min(100).max(900).optional(),
  casing: z.enum(["as-written", "upper", "title", "lower"]).optional(),
  tracking: z.enum(["tight", "normal", "wide"]).optional(),
  /**
   * Round 10: the second pair for a content language in another script
   * (Arabic, CJK, Devanagari…), FONT_SCRIPTS ids. Absent: the script's default.
   */
  script: short(24).optional(),
  scriptHeading: short(60).optional(),
  scriptBody: short(60).optional(),
  /**
   * The brand's uploaded font files (font-uploads.ts). User-editable: every
   * server read re-checks each path against the workspace (`uploadsOf`).
   */
  uploads: z
    .array(
      z.object({
        id: short(40),
        family: short(60),
        path: short(200),
        format: z.enum(["woff2", "woff", "ttf", "otf"]),
      }),
    )
    .max(6)
    .optional(),
});
export type StyleTypography = z.infer<typeof TypographySchema>;

export const VisualSchema = z.object({
  palette: PaletteSchema.optional(),
  typography: TypographySchema.optional(),
  medium: z
    .enum(["photo", "illustration", "3d", "flat", "collage", "typographic", "mixed"])
    .optional(),
  /**
   * Up to three picture styles (picture-styles.ts ids). Unknown ids are
   * dropped where they are read (`cleanStyleIds`), never refused here.
   */
  styles: z.array(z.string().max(40)).max(3).optional(),
  /** Mox picks the styles from what the brand sells (the default). */
  stylesAuto: z.boolean().optional(),
  mood: short(200).optional(),
  lighting: short(160).optional(),
  grading: short(160).optional(),
  texture: short(160).optional(),
  composition: short(300).optional(),
  /** What sits behind everything: solid colour, gradient, full photo, texture. */
  background: short(200).optional(),
  textPlacement: z.enum(["top", "center", "bottom", "left", "right", "none"]).optional(),
  whitespace: z.enum(["minimal", "balanced", "generous"]).optional(),
  elements: list(8, 120).optional(),
  textOnImage: z
    .object({
      maxWords: z.number().int().min(0).max(40).optional(),
      style: short(200).optional(),
    })
    .optional(),
  logo: z
    .object({
      use: z.boolean().optional(),
      corner: z.enum(["top-left", "top-right", "bottom-left", "bottom-right"]).optional(),
      size: z.enum(["small", "medium", "large"]).optional(),
    })
    .optional(),
  ratios: z
    .array(z.enum(["1:1", "4:5", "9:16", "16:9", "3:4"]))
    .max(5)
    .optional(),
  avoid: list(12, 120).optional(),
  notes: short(600).optional(),
  /**
   * How often the brand's own Inspo media (product shots, people, clips) are
   * put on a new piece by themselves (src/lib/inspo/media-rotation.ts). Absent
   * means "sometimes". A person's own pick in Studio always stands.
   */
  ownMedia: z.enum(["rarely", "sometimes", "often"]).optional(),
});
export type VisualStyle = z.infer<typeof VisualSchema>;

export const VideoSchema = z.object({
  pacing: z.enum(["slow", "steady", "fast"]).optional(),
  shots: short(300).optional(),
  transitions: short(200).optional(),
  hook: short(300).optional(),
  captions: z
    .object({
      show: z.boolean().optional(),
      font: short(60).optional(),
      color: hex.optional(),
      highlight: hex.optional(),
      position: z.enum(["top", "center", "bottom"]).optional(),
      style: short(160).optional(),
    })
    .optional(),
  intro: short(200).optional(),
  outro: short(200).optional(),
  music: short(160).optional(),
  notes: short(600).optional(),
  /** Video kinds the brand likes (src/lib/studio/video/kinds.ts ids), for Auto to lean on. */
  kinds: list(4, 40).optional(),
  /** Creator (UGC) formats the brand likes (src/lib/ugc/formats ids), shown first. */
  formats: list(6, 40).optional(),
  /** The brand's hook words on Creator videos: a preset id from src/lib/ugc/hook-text.ts. */
  hookText: z
    .object({
      on: z.boolean().optional(),
      preset: short(24).optional(),
    })
    .optional(),
  /** Spoken voiceover on made videos (absent: the kind decides). */
  voiceover: z.enum(["on", "off"]).optional(),
  /**
   * The brand's own creator for every Creator (UGC) video: a ready-made
   * creator id (src/lib/ugc/creators.ts) or one of the brand's people (an
   * Inspo "Person" asset). Not a style: it doesn't make the look "customized".
   */
  creator: z
    .object({
      id: short(40).optional(),
      personAssetId: z.string().uuid().optional(),
      name: short(60).optional(),
    })
    .optional(),
});
export type VideoStyle = z.infer<typeof VideoSchema>;

/**
 * Round 10: the brand's main market and its norms (a person's choice wins over
 * the country Mellox reads from the site; every field optional, country
 * defaults in src/lib/studio/markets.ts). Not a style: it never makes a look
 * `customized`.
 */
export const MarketSchema = z.object({
  country: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  modest: z.boolean().optional(),
  weekend: z.array(z.number().int().min(0).max(6)).max(3).optional(),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/)
    .optional(),
  numerals: z.enum(["western", "local"]).optional(),
});
export type MarketStyle = z.infer<typeof MarketSchema>;

export const LookSchema = z.object({
  v: z.number().int().optional(),
  writing: WritingSchema.optional(),
  visual: VisualSchema.optional(),
  video: VideoSchema.optional(),
  market: MarketSchema.optional(),
});
export type BrandLookSpec = z.infer<typeof LookSchema>;

export function emptyLook(): BrandLookSpec {
  return { v: LOOK_VERSION };
}

/**
 * Parse loosely: invalid sections are dropped section by section (and inside a
 * section, field by field) instead of failing the whole look.
 */
export function parseLook(raw: unknown): BrandLookSpec {
  const out: BrandLookSpec = emptyLook();
  if (!raw || typeof raw !== "object") return out;
  const obj = raw as Record<string, unknown>;
  const pick = <T extends z.ZodRawShape>(schema: z.ZodObject<T>, value: unknown) => {
    if (!value || typeof value !== "object") return undefined;
    const whole = schema.safeParse(value);
    if (whole.success) return whole.data;
    const kept: Record<string, unknown> = {};
    for (const [key, fieldSchema] of Object.entries(schema.shape)) {
      const v = (value as Record<string, unknown>)[key];
      if (v === undefined) continue;
      const r = (fieldSchema as z.ZodTypeAny).safeParse(v);
      if (r.success) kept[key] = r.data;
    }
    return kept as z.infer<z.ZodObject<T>>;
  };
  const writing = pick(WritingSchema, obj.writing);
  if (writing && Object.keys(writing).length) out.writing = writing;
  const visual = pick(VisualSchema, obj.visual);
  if (visual && Object.keys(visual).length) out.visual = visual;
  const video = pick(VideoSchema, obj.video);
  if (video && Object.keys(video).length) out.video = video;
  const market = pick(MarketSchema, obj.market);
  if (market && Object.keys(market).length) out.market = market;
  return out;
}

/** How "filled" a look is, 0..1 — drives the progress ring. */
export function lookCompleteness(look: BrandLookSpec): number {
  const checks = [
    !!look.writing?.tone,
    !!look.writing?.emoji,
    !!look.writing?.hashtags,
    !!look.visual?.medium,
    !!look.visual?.mood,
    !!look.visual?.whitespace,
    !!look.visual?.logo,
    !!look.video?.pacing,
  ];
  return checks.filter(Boolean).length / checks.length;
}
