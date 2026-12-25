// Carousel design system: the choices that make every slide of one carousel
// look like one piece, every carousel from one brand look like the same
// profile, and no two carousels in a row look identical.
//
//   look      layout grammar. Fixed per brand (and Style), so the grid stays
//             consistent.
//   colorway  which palette colour is the canvas. Changes between carousels.
//   motif     the shape that runs across slide edges, so slide 2 visibly
//             continues slide 1. Changes between carousels.
//
// Pure and browser-safe: the preview and the server renderer both read it.
import { contrastRatio, hexToRgb, normalizeHex, relLuminance } from "@/lib/color";
import { catalogFont, nearestCatalogFont } from "@/lib/brand-look/fonts";
import { applyLean } from "@/lib/taste/bias";
import type { Lean } from "@/lib/taste/contracts";
import type { CarouselSpecOutput } from "../jobs";
import type { SlideRole } from "./story";

export const CAROUSEL_LOOKS = ["editorial", "bold", "soft", "frame", "swiss"] as const;
/**
 * The looks a brand is given by its profile key. "swiss" (white, heavy caps
 * top-left, one accent word) is chosen by the structure, never by the brand,
 * so adding it changed no brand's look.
 */
const BRAND_LOOKS = ["editorial", "bold", "soft", "frame"] as const;
export const CAROUSEL_COLORWAYS = ["light", "dark", "brand"] as const;
export const CAROUSEL_MOTIFS = ["orbit", "wave", "blocks", "glow"] as const;

export type CarouselLook = (typeof CAROUSEL_LOOKS)[number];
export type CarouselColorway = (typeof CAROUSEL_COLORWAYS)[number];
export type CarouselMotif = (typeof CAROUSEL_MOTIFS)[number];

export type CarouselDesign = {
  v: 1;
  look: CarouselLook;
  colorway: CarouselColorway;
  motif: CarouselMotif;
  /**
   * "seamless": the slides are one long picture cut at the slide edges, and
   * the last slide's right edge meets the first slide's left edge, so the
   * carousel also reads as a loop. Absent for an ordinary carousel.
   */
  flow?: "seamless" | "composed";
};

export function isSeamless(design: { flow?: string } | null | undefined): boolean {
  return design?.flow === "seamless";
}

export type CarouselTheme = CarouselSpecOutput["theme"];

export type CarouselPalette = {
  primary?: string | null;
  secondary?: string | null;
  accent?: string | null;
  background?: string | null;
  text?: string | null;
  extra?: (string | null | undefined)[] | null;
};

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Blend `a` toward `b` by `t` (0 = a, 1 = b). */
export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const ch = (x: number, y: number) =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${ch(ar, br)}${ch(ag, bg)}${ch(ab, bb)}`;
}

/** Near-black or near-white, whichever reads better on `bg`. */
function pickTextOn(bg: string): string {
  return contrastRatio("#0a0a0a", bg) >= contrastRatio("#fafaf7", bg) ? "#0a0a0a" : "#fafaf7";
}

const INK = "#0b0b0c";
const PAPER = "#ffffff";
const DEFAULT_PRIMARY = "#1f2937";

function hexes(palette: CarouselPalette | null | undefined): string[] {
  const p = palette ?? {};
  return [p.primary, p.secondary, p.accent, ...(p.extra ?? [])]
    .map((c) => normalizeHex(c ?? null))
    .filter((c): c is string => !!c);
}

/** A colour from the palette that reads on `bg`, else `base` pushed until it does. */
function readable(candidates: string[], bg: string, min: number, base: string): string {
  const hit = candidates.find((c) => contrastRatio(c, bg) >= min);
  if (hit) return hit;
  const toward = relLuminance(bg) > 0.5 ? INK : PAPER;
  for (let t = 0.2; t <= 1; t += 0.2) {
    const shade = mixHex(base, toward, t);
    if (contrastRatio(shade, bg) >= min) return shade;
  }
  return toward;
}

/** Whether the brand colour can be a full-bleed canvas of its own. */
function brandCanvas(primary: string): boolean {
  const lum = relLuminance(primary);
  return lum > 0.04 && lum < 0.85;
}

export function availableColorways(
  palette: CarouselPalette | null | undefined,
): CarouselColorway[] {
  const primary = hexes(palette)[0];
  return primary && brandCanvas(primary) ? ["light", "dark", "brand"] : ["light", "dark"];
}

/** A real catalogue family for a font name, so the preview and the render agree. */
export function carouselFont(name: string | null | undefined, fallback: string): string {
  if (!name || !name.trim()) return fallback;
  return (catalogFont(name) ?? nearestCatalogFont(name)).family;
}

export function carouselTheme(args: {
  palette?: CarouselPalette | null;
  fonts?: { heading?: string | null; body?: string | null } | null;
  colorway: CarouselColorway;
}): CarouselTheme {
  const list = hexes(args.palette);
  const primary = list[0] ?? DEFAULT_PRIMARY;
  const background = normalizeHex(args.palette?.background ?? null);
  const text = normalizeHex(args.palette?.text ?? null);

  let bg: string;
  let ink: string;
  let accent: string;
  if (args.colorway === "brand" && brandCanvas(primary)) {
    bg = primary;
    ink = pickTextOn(primary);
    accent = readable(
      [...list.slice(1), ...(background ? [background] : [])],
      primary,
      2.6,
      relLuminance(primary) > 0.5 ? INK : PAPER,
    );
  } else if (args.colorway === "dark") {
    const darkest = [...list, ...(text ? [text] : [])].sort(
      (a, b) => relLuminance(a) - relLuminance(b),
    )[0];
    bg = darkest && relLuminance(darkest) < 0.06 ? darkest : mixHex(INK, primary, 0.16);
    ink = "#f7f6f2";
    accent = readable(list, bg, 4, primary);
  } else {
    bg = background && relLuminance(background) > 0.8 ? background : mixHex(PAPER, primary, 0.05);
    ink = text && contrastRatio(text, bg) >= 7 ? text : mixHex(INK, primary, 0.14);
    accent = readable(list, bg, 3, primary);
  }

  const heading = carouselFont(args.fonts?.heading, "Inter");
  return {
    bg,
    ink,
    accent,
    accentInk: pickTextOn(accent),
    muted: mixHex(ink, bg, 0.36),
    surface: mixHex(bg, ink, 0.07),
    line: mixHex(bg, ink, 0.16),
    headingFont: heading,
    bodyFont: carouselFont(args.fonts?.body, heading),
  };
}

const HEX = /^#[0-9a-f]{6}$/;

/** A stored theme is user-editable meta: only well-formed values are drawn. */
export function safeTheme(raw: unknown): CarouselTheme | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  const colour = (key: string) => {
    const hex = normalizeHex(typeof t[key] === "string" ? (t[key] as string) : null);
    return hex && HEX.test(hex) ? hex : null;
  };
  const bg = colour("bg");
  const ink = colour("ink");
  const accent = colour("accent");
  if (!bg || !ink || !accent) return null;
  const heading = carouselFont(typeof t.headingFont === "string" ? t.headingFont : null, "Inter");
  return {
    bg,
    ink,
    accent,
    accentInk: colour("accentInk") ?? pickTextOn(accent),
    muted: colour("muted") ?? mixHex(ink, bg, 0.36),
    surface: colour("surface") ?? mixHex(bg, ink, 0.07),
    line: colour("line") ?? mixHex(bg, ink, 0.16),
    headingFont: heading,
    bodyFont: carouselFont(typeof t.bodyFont === "string" ? t.bodyFont : null, heading),
  };
}

export function safeDesign(raw: unknown): CarouselDesign | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const look = CAROUSEL_LOOKS.find((x) => x === d.look);
  const colorway = CAROUSEL_COLORWAYS.find((x) => x === d.colorway);
  const motif = CAROUSEL_MOTIFS.find((x) => x === d.motif);
  if (!look || !colorway || !motif) return null;
  // Key order is part of the stored hash: `flow` always comes last.
  return {
    v: 1,
    look,
    colorway,
    motif,
    ...(d.flow === "seamless"
      ? { flow: "seamless" as const }
      : d.flow === "composed"
        ? { flow: "composed" as const }
        : {}),
  };
}

/**
 * The design for a new carousel. The look is tied to the brand (and its
 * Style) so a profile reads as one hand; the colourway and motif move with
 * each carousel and never repeat the one before.
 */
export function pickCarouselDesign(args: {
  /** Stable per brand: workspace id plus the Style id, if any. */
  profileKey: string;
  /** Changes per carousel (and per regenerate). */
  seed: string;
  /** Recent carousels' designs, newest first. */
  previous?: ({ colorway?: string; motif?: string } | null | undefined)[];
  palette?: CarouselPalette | null;
  /** The story structure (story.ts): some are drawn in their own way. */
  structure?: string | null;
  /** The brand's taste for backgrounds and motifs (ADR-0038). */
  lean?: { colorway?: Lean | null; motif?: Lean | null } | null;
}): CarouselDesign {
  const look: CarouselLook =
    args.structure === "reveal" || args.structure === "intro"
      ? "swiss"
      : BRAND_LOOKS[hash(`look:${args.profileKey}`) % BRAND_LOOKS.length];
  if (args.structure === "running-joke") {
    // A joke is one template on a glowing brand field, the glow moving each slide.
    const colorway: CarouselColorway = availableColorways(args.palette).includes("brand")
      ? "brand"
      : "dark";
    return { v: 1, look, colorway, motif: "glow" };
  }
  const last = args.previous?.[0];
  const before = args.previous?.[1];
  const combos = availableColorways(args.palette).flatMap((colorway) =>
    CAROUSEL_MOTIFS.map((motif) => ({ colorway, motif })),
  );
  const fresh = combos.filter(
    (c) =>
      c.colorway !== last?.colorway &&
      c.motif !== last?.motif &&
      !(c.colorway === before?.colorway && c.motif === before?.motif),
  );
  // Never-repeat first, then the team's taste within what's left.
  const pool = applyLean(
    applyLean(fresh.length ? fresh : combos, args.lean?.colorway, args.seed, (c) => c.colorway),
    args.lean?.motif,
    args.seed,
    (c) => c.motif,
  );
  const pick = pool[hash(`combo:${args.seed}`) % pool.length];
  // Swiss is white paper with black type; the accent is its only colour.
  return { v: 1, look, ...pick, ...(look === "swiss" ? { colorway: "light" as const } : {}) };
}

/**
 * A seamless carousel's ribbon: how high its top edge is above the bottom of
 * the picture, `x` slides from the start, on a 1080-wide canvas.
 *
 * Every wave fits a whole number of times into the carousel, so the value at
 * the end of the last slide equals the value at the start of the first: the
 * picture joins at every slide edge and also closes into a loop.
 */
export function ribbonLift(
  x: number,
  count: number,
  layer: 0 | 1,
  motif: CarouselMotif = "wave",
): number {
  const n = Math.max(1, count);
  const turns = Math.max(1, Math.round(n / 2)) + layer;
  const shift = CAROUSEL_MOTIFS.indexOf(motif) * 1.3 + layer * 2.4;
  const at = (2 * Math.PI * x) / n;
  const [base, tall, small] = layer === 0 ? [190, 40, 16] : [104, 26, 12];
  return (
    base + tall * Math.sin(turns * at + shift) + small * Math.sin((turns + 1) * at + shift * 2)
  );
}

/** The shape the background picture of a seamless carousel is generated in. */
export const BACKDROP_RATIO = "16:9";

/**
 * How one background picture covers a whole seamless carousel. It is laid out
 * as an even number of copies, every second one mirrored, so each copy meets
 * its neighbour on the same pixels and the last copy meets the first.
 */
export function backdropTiles(count: number, w: number, h: number): { width: number; n: number } {
  const total = Math.max(1, count) * w;
  const pairs = Math.max(1, Math.round(total / (2 * h * (16 / 9))));
  return { width: total / (pairs * 2), n: pairs * 2 };
}

/** The colours one slide draws with. The closing slide flips to the accent. */
export function slideColors(theme: CarouselTheme, role: SlideRole | undefined) {
  if (role !== "cta") {
    return {
      bg: theme.bg,
      ink: theme.ink,
      muted: theme.muted,
      accent: theme.accent,
      accentInk: theme.accentInk,
      surface: theme.surface,
      line: theme.line,
    };
  }
  const ink = theme.accentInk;
  return {
    bg: theme.accent,
    ink,
    muted: mixHex(ink, theme.accent, 0.3),
    accent: ink,
    accentInk: theme.accent,
    surface: mixHex(theme.accent, ink, 0.1),
    line: mixHex(theme.accent, ink, 0.22),
  };
}

/** Canvas size in pixels for a carousel ratio. */
export function carouselCanvas(ratio: string | null | undefined): {
  width: number;
  height: number;
} {
  return ratio === "1:1" ? { width: 1080, height: 1080 } : { width: 1080, height: 1350 };
}

/** Type sizes at a 1080px-wide canvas, chosen by how much there is to say. */
export function headingSize(role: SlideRole | undefined, chars: number, square: boolean): number {
  const big = role === "cover" || role === "cta";
  const steps = big ? [118, 100, 86, 72] : [84, 74, 64, 56];
  const size = chars <= 26 ? steps[0] : chars <= 44 ? steps[1] : chars <= 64 ? steps[2] : steps[3];
  return Math.round(size * (square ? 0.86 : 1));
}

export function bodySize(chars: number, square: boolean): number {
  const size = chars <= 90 ? 44 : chars <= 170 ? 40 : 35;
  return Math.round(size * (square ? 0.9 : 1));
}

/** How many lines a text takes, wrapped by words; `em` is a letter's average width. */
function wrappedLines(text: string, size: number, width: number, em: number): number {
  let lines = 1;
  let x = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const wide = word.length * size * em;
    if (x > 0 && x + wide > width) {
      lines += 1;
      x = 0;
    }
    x += wide + size * 0.26;
  }
  return lines;
}

/**
 * Room for a framed picture above a slide's words, in pixels. The picture keeps
 * its usual height (`cap`) while the words fit under it; longer words make it
 * smaller, and only when it would get too small does the text step down too.
 * An estimate from letter widths, so the preview and the renderer agree.
 */
export function fitFramedSlide(args: {
  /** The box holding the picture and the words. */
  width: number;
  height: number;
  /** The picture's height when there is room. */
  cap: number;
  heading: string;
  headingSize: number;
  body: string;
  bodySize: number;
  /** Everything else in the box: kicker and gaps. */
  fixed: number;
}): { photoH: number; textScale: number } {
  const { width, height, cap } = args;
  const rtl = isRtlText(args.heading + args.body);
  const left = (scale: number) => {
    const h = args.headingSize * scale;
    const b = args.bodySize * scale;
    return (
      height -
      args.fixed -
      wrappedLines(args.heading, h, width, 0.58) * h * (rtl ? 1.4 : 1.08) -
      (args.body ? wrappedLines(args.body, b, width, 0.53) * b * (rtl ? 1.5 : 1.36) : 0)
    );
  };
  const wanted = Math.min(cap, height * 0.36);
  let textScale = 1;
  while (textScale > 0.76 && left(textScale) < wanted) {
    textScale = Math.round((textScale - 0.08) * 100) / 100;
  }
  return { photoH: Math.max(height * 0.18, Math.min(cap, left(textScale))), textScale };
}

/**
 * Scripts the slide fonts can draw. Slides in other scripts (Arabic, Devanagari,
 * CJK…) still preview in the browser, but are not turned into images.
 */
/** Code point ranges the slide fonts cover: Latin, Greek, Cyrillic, punctuation, symbols. */
const DRAWABLE: ReadonlyArray<readonly [number, number]> = [
  [0x0000, 0x024f],
  [0x0370, 0x03ff],
  [0x0400, 0x04ff],
  [0x1e00, 0x1eff],
  [0x2000, 0x206f],
  [0x20a0, 0x20bf],
  [0x2100, 0x214f],
  [0x2190, 0x21ff],
  [0x2200, 0x22ff],
];

/** Arabic-script ranges (Arabic, Urdu, Persian), drawn with Vazirmatn right to left (Tajawal breaks Urdu letters) (Round 9, flag `scripts`). */
const ARABIC: ReadonlyArray<readonly [number, number]> = [
  [0x0600, 0x06ff],
  [0x0750, 0x077f],
  [0x200c, 0x200f],
  [0xfb50, 0xfdff],
  [0xfe70, 0xfeff],
];

/** True when the text is written in an Arabic script (drawn right to left). */
export function isRtlText(text: string): boolean {
  return /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/.test(text);
}

/** The one font that draws Arabic script correctly in the slide renderer (render-tested). */
export const RTL_FONT = "Vazirmatn";

export function canRenderText(text: string, opts: { arabic?: boolean } = {}): boolean {
  const ranges = opts.arabic ? [...DRAWABLE, ...ARABIC] : DRAWABLE;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (!ranges.some(([from, to]) => code >= from && code <= to)) return false;
  }
  return true;
}
