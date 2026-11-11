// Exact words drawn by code on a single picture (ADR-0047). Pure and
// browser-safe: which layout, where every word sits, how big, and on what.
// The image model makes only the scene and leaves the space this names;
// next/og draws the words (src/server/studio/creative/type-compose.server.tsx),
// so a price, offer or button is never misspelt or invented.
//
// Ids are stored on jobs: add, never rename.
import { contrastRatio, isHex, readableOn } from "@/lib/brand-look/color";

export const TYPE_LAYOUT_IDS = [
  "top-band",
  "bottom-stack",
  "side-column",
  "corner-badge",
  "centre-monument",
] as const;
export type TypeLayoutId = (typeof TYPE_LAYOUT_IDS)[number];

export function isTypeLayoutId(value: unknown): value is TypeLayoutId {
  return typeof value === "string" && (TYPE_LAYOUT_IDS as readonly string[]).includes(value);
}

export type TypeWords = {
  headline: string;
  support?: string | null;
  cta?: string | null;
  /** A price or offer, drawn in a round badge. */
  badge?: string | null;
  brandName?: string | null;
};

export type Box = { x: number; y: number; w: number; h: number };

export type TypeColours = {
  /** Behind the words on a solid panel; also the scrim's colour. */
  panel: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
};

export type TypeText = { text: string; box: Box; size: number; lines: number };

export type TypePlan = {
  layout: TypeLayoutId;
  width: number;
  height: number;
  /** Where the generated scene is drawn (cover-fitted). */
  art: Box;
  /** A solid panel (opacity 1) or a scrim over the scene. */
  panel: (Box & { opacity: number; gradient: "none" | "up" | "down" }) | null;
  /** Everything with words stays inside this. */
  safe: Box;
  headline: TypeText;
  support: TypeText | null;
  cta: TypeText | null;
  badge: (TypeText & { diameter: number }) | null;
  brand: TypeText | null;
  colours: TypeColours;
  align: "left" | "center";
  /** The headline fits at a readable size; a layout that doesn't is never picked. */
  fits: boolean;
  /** Optional words left off to make room (they stay in the caption). */
  dropped: ("support" | "brandName")[];
};

/** Canvas size per ratio, the same as the composed artwork. */
export function canvasFor(ratio: string): { width: number; height: number } {
  const width = 1080;
  const height = ratio === "9:16" ? 1920 : ratio === "16:9" ? 608 : ratio === "4:5" ? 1350 : 1080;
  return { width, height };
}

/** Words on screen above a 4.5:1 contrast (TYPE_SYSTEM). */
export const MIN_CONTRAST = 4.5;
/** A scrim never hides more of the picture than this. */
const MAX_SCRIM = 0.86;
/** Average glyph width as a share of the font size, for fitting. */
const GLYPH = 0.56;
const LINE = 1.12;

/**
 * The layout for a piece: the words it has, its category and its shape. Null
 * when no layout holds the headline at a readable size (the words then stay
 * with the image model and its word check).
 */
export function pickTypeLayout(args: {
  words: TypeWords;
  ratio: string;
  category?: string | null;
  /** The two most recent layouts, so the next piece looks different. */
  recent?: readonly (string | null | undefined)[];
}): TypeLayoutId | null {
  const { words, ratio } = args;
  const has = (s?: string | null) => !!s?.trim();
  const order: TypeLayoutId[] = [];
  if (has(words.badge)) order.push("corner-badge");
  if (
    (args.category === "typographic" || args.category === "minimalist") &&
    words.headline.length <= 48
  )
    order.push("centre-monument");
  if (ratio === "16:9" || args.category === "comparison") order.push("side-column");
  if (args.category === "luxury" || args.category === "editorial-lifestyle") order.push("top-band");
  order.push("bottom-stack", "top-band", "side-column", "centre-monument");
  let fits = order.filter((id) => layoutFits(id, words, ratio, true));
  if (!fits.length) fits = order.filter((id) => layoutFits(id, words, ratio, false));
  const recent = (args.recent ?? []).slice(0, 2);
  return fits.find((id) => !recent.includes(id)) ?? fits[0] ?? null;
}

function layoutAllowed(id: TypeLayoutId, words: TypeWords, ratio: string): boolean {
  if (id === "corner-badge") return !!words.badge?.trim() && words.badge.trim().length <= 14;
  if (id === "side-column") return ratio !== "9:16";
  if (id === "centre-monument") return words.headline.length <= 60;
  return true;
}

/** The layout holds the headline and its support line (the brand name may go). */
function layoutFits(id: TypeLayoutId, words: TypeWords, ratio: string, keepSupport: boolean) {
  if (!layoutAllowed(id, words, ratio)) return false;
  const plan = planTypeLayout({ layout: id, ratio, words, colours: typeColours({}) });
  return plan.fits && (!keepSupport || !plan.dropped.includes("support"));
}

/** What the image model is told to leave free for the words. */
export function negativeSpaceNote(layout: TypeLayoutId, ratio: string): string {
  const side = ratio === "16:9" ? "left 42%" : "left 44%";
  const note: Record<TypeLayoutId, string> = {
    "top-band":
      "Compose the subject within the frame's centre so it survives a crop to the top two thirds; nothing important in the bottom third.",
    "bottom-stack":
      "Keep the subject in the upper 55% of the frame; the lower 40% is a calm, low-detail continuation of the set (floor, wall, sky or soft shadow) with no objects.",
    "side-column": `Place the subject in the right half; the ${side} is empty, calm background of the same set.`,
    "corner-badge":
      "Keep the subject centred slightly low; the top-right corner and the bottom 30% stay calm and empty.",
    "centre-monument":
      "A calm, atmospheric scene with the subject small or soft-focused at the edges; the centre stays open and low in detail.",
  };
  return `LEAVE SPACE FOR TYPE (added afterwards by code): ${note[layout]} Absolutely no words, letters, numbers, logos or text panels anywhere in the frame.`;
}

/** Worst-case contrast of `ink` on a scrim of `colour` at `opacity`, over any picture. */
export function scrimContrast(ink: string, colour: string, opacity: number): number {
  return Math.min(
    contrastRatio(ink, mix(colour, "#ffffff", opacity)),
    contrastRatio(ink, mix(colour, "#000000", opacity)),
  );
}

/** Colours for the words: the brand's own when they read, black or white when not. */
export function typeColours(theme: {
  bg?: string | null;
  ink?: string | null;
  muted?: string | null;
  accent?: string | null;
  accentInk?: string | null;
}): TypeColours {
  const panel = isHex(theme.bg) ? theme.bg : "#111111";
  const inkWanted = isHex(theme.ink) ? theme.ink : readableOn(panel);
  const ink = contrastRatio(inkWanted, panel) >= MIN_CONTRAST ? inkWanted : readableOn(panel);
  const mutedWanted = isHex(theme.muted) ? theme.muted : ink;
  const muted = contrastRatio(mutedWanted, panel) >= MIN_CONTRAST ? mutedWanted : ink;
  const accent = isHex(theme.accent) ? theme.accent : ink;
  const accentInkWanted = isHex(theme.accentInk) ? theme.accentInk : readableOn(accent);
  const accentInk =
    contrastRatio(accentInkWanted, accent) >= MIN_CONTRAST ? accentInkWanted : readableOn(accent);
  return { panel, ink, muted, accent, accentInk };
}

/** Where every word sits. Sizes follow TYPE_SYSTEM; every box is inside the safe area. */
export function planTypeLayout(args: {
  layout: TypeLayoutId;
  ratio: string;
  words: TypeWords;
  colours: TypeColours;
}): TypePlan {
  const { width, height } = canvasFor(args.ratio);
  const margin = Math.round(width * 0.07);
  // Clear of the bottom strip where app buttons sit on Stories and Reels.
  const bottom = args.ratio === "9:16" ? Math.round(height * 0.14) : margin;
  const safe: Box = { x: margin, y: margin, w: width - margin * 2, h: height - margin - bottom };
  const colours = args.colours;
  const words = cleanWords(args.words);
  const full: Box = { x: 0, y: 0, w: width, h: height };
  const headMax = Math.round(width * (args.layout === "centre-monument" ? 0.11 : 0.085));
  const headMin = Math.round(width * 0.04);
  const supportSize = Math.round(width * 0.026);
  const ctaSize = Math.round(width * 0.026);
  const brandSize = Math.round(width * 0.019);
  const gap = Math.round(width * 0.022);

  const dropped: TypePlan["dropped"] = [];
  let fits = true;
  const stack = (area: Box, align: "left" | "center", headCap = headMax) => {
    // Optional words go first when the headline can't fit at a readable size.
    const tries = [[], ["brandName"], ["brandName", "support"]] as const;
    let parts = stackWith(area, align, headCap, tries[0]);
    for (const drop of tries) {
      parts = stackWith(area, align, headCap, drop);
      if (parts.fits) {
        dropped.push(...drop.filter((d) => (d === "support" ? words.support : words.brandName)));
        return parts;
      }
    }
    fits = false;
    return parts;
  };
  const stackWith = (
    area: Box,
    align: "left" | "center",
    headCap: number,
    drop: readonly ("brandName" | "support")[],
  ) => {
    // Bottom-up: CTA, then support, then the headline takes what is left.
    let y = area.y + area.h;
    const brandName = drop.includes("brandName") ? null : words.brandName;
    const supportText = drop.includes("support") ? null : words.support;
    const brand = brandName ? text(brandName, area, brandSize, align, 1) : null;
    const cta = words.cta
      ? pill(words.cta, ctaSize, align === "center" ? area.x + area.w / 2 : area.x, y, align)
      : null;
    if (cta) y = cta.box.y - gap;
    const support = supportText
      ? fit(supportText, { ...area, h: y - area.y }, supportSize, supportSize * 0.8, 3, align)
      : null;
    if (support) {
      support.box = { ...support.box, y: y - support.box.h };
      y = support.box.y - gap;
    }
    const top = brand ? area.y + brand.box.h + gap : area.y;
    const room = y - top;
    const head = fit(words.headline, { ...area, y: top, h: room }, headCap, headMin, 4, align);
    const ok =
      head.box.h <= room &&
      head.lines <= 4 &&
      (!support || (support.lines <= 3 && support.box.y >= area.y)) &&
      (!cta || cta.box.w <= area.w);
    head.box = { ...head.box, y: Math.max(top, y - head.box.h) };
    if (brand) brand.box = { ...brand.box, y: head.box.y - gap - brand.box.h };
    return { head, support, cta, brand, fits: ok };
  };

  if (args.layout === "top-band") {
    const artH = Math.round(height * 0.64);
    const band: Box = { x: 0, y: artH, w: width, h: height - artH };
    const area = inset(band, margin, Math.round(margin * 0.6), safe);
    const parts = stack(area, "left", Math.round(width * 0.062));
    return plan(
      { art: { x: 0, y: 0, w: width, h: artH }, panel: { ...band, opacity: 1, gradient: "none" } },
      parts,
      "left",
      null,
    );
  }
  if (args.layout === "side-column") {
    const colW = Math.round(width * (args.ratio === "16:9" ? 0.42 : 0.46));
    const col: Box = { x: 0, y: 0, w: colW, h: height };
    const area = inset(col, margin, margin, safe);
    const parts = stack({ ...area, w: colW - margin * 1.5 }, "left", Math.round(width * 0.06));
    return plan(
      {
        art: { x: colW, y: 0, w: width - colW, h: height },
        panel: { ...col, opacity: 1, gradient: "none" },
      },
      parts,
      "left",
      null,
    );
  }
  if (args.layout === "centre-monument") {
    const area: Box = { ...safe, y: safe.y + safe.h * 0.18, h: safe.h * 0.64 };
    const parts = stack(area, "center");
    // Centre the stack vertically.
    const topY = Math.min(parts.brand?.box.y ?? Infinity, parts.head.box.y);
    const bottomY = (parts.cta ?? parts.support ?? parts.head).box;
    const shift = Math.round(area.y + area.h / 2 - (topY + (bottomY.y + bottomY.h - topY) / 2));
    for (const t of [parts.head, parts.support, parts.cta, parts.brand])
      if (t) t.box = { ...t.box, y: t.box.y + shift };
    const scrim = scrimFor(colours, 0.5);
    return plan(
      { art: full, panel: { ...full, opacity: scrim.opacity, gradient: "none" } },
      parts,
      "center",
      null,
      scrim.colours,
    );
  }
  // bottom-stack and corner-badge: full-bleed scene, scrim under the words.
  const zoneH = Math.round(height * (args.layout === "corner-badge" ? 0.36 : 0.44));
  const zone: Box = { x: 0, y: height - zoneH, w: width, h: zoneH };
  const area: Box = {
    x: safe.x,
    y: Math.max(safe.y, zone.y + margin * 0.6),
    w: safe.w,
    h: safe.y + safe.h - Math.max(safe.y, zone.y + margin * 0.6),
  };
  const parts = stack(area, "left");
  let badge: TypePlan["badge"] = null;
  if (args.layout === "corner-badge" && words.badge) {
    const diameter = Math.round(width * 0.26);
    const size = Math.round(
      Math.min(width * 0.07, (diameter * 0.78) / Math.max(3, words.badge.length * GLYPH)),
    );
    badge = {
      text: words.badge,
      size,
      lines: 1,
      diameter,
      box: { x: safe.x + safe.w - diameter, y: safe.y, w: diameter, h: diameter },
    };
  }
  const scrim = scrimFor(colours, 0.68);
  return plan(
    { art: full, panel: { ...zone, opacity: scrim.opacity, gradient: "up" } },
    parts,
    "left",
    badge,
    scrim.colours,
  );

  function plan(
    frame: { art: Box; panel: TypePlan["panel"] },
    parts: {
      head: TypeText;
      support: TypeText | null;
      cta: TypeText | null;
      brand: TypeText | null;
    },
    align: "left" | "center",
    badge: TypePlan["badge"],
    paint: TypeColours = colours,
  ): TypePlan {
    return {
      layout: args.layout,
      width,
      height,
      art: frame.art,
      panel: frame.panel,
      safe,
      headline: parts.head,
      support: parts.support,
      cta: parts.cta,
      badge,
      brand: parts.brand,
      colours: paint,
      align,
      fits,
      dropped,
    };
  }
}

/** Problems with a plan, for tests and a last check before drawing. Empty means good. */
export function typePlanIssues(plan: TypePlan): string[] {
  const issues: string[] = [];
  const inside = (b: Box) =>
    b.x >= plan.safe.x - 1 &&
    b.y >= plan.safe.y - 1 &&
    b.x + b.w <= plan.safe.x + plan.safe.w + 1 &&
    b.y + b.h <= plan.safe.y + plan.safe.h + 1;
  for (const [name, t] of [
    ["headline", plan.headline],
    ["support", plan.support],
    ["cta", plan.cta],
    ["badge", plan.badge],
    ["brand", plan.brand],
  ] as const) {
    if (!t) continue;
    if (!inside(t.box)) issues.push(`${name} leaves the safe area`);
    if (t.size < 12) issues.push(`${name} is too small to read`);
  }
  const back = plan.panel
    ? plan.panel.opacity >= 1
      ? contrastRatio(plan.colours.ink, plan.colours.panel)
      : scrimContrast(plan.colours.ink, plan.colours.panel, plan.panel.opacity)
    : 0;
  if (back < MIN_CONTRAST)
    issues.push(`headline contrast ${back.toFixed(2)} is under ${MIN_CONTRAST}`);
  if (plan.support && plan.panel) {
    const support =
      plan.panel.opacity >= 1
        ? contrastRatio(plan.colours.muted, plan.colours.panel)
        : scrimContrast(plan.colours.muted, plan.colours.panel, plan.panel.opacity);
    if (support < MIN_CONTRAST) issues.push("support line contrast is under 4.5");
  }
  if (plan.cta && contrastRatio(plan.colours.accentInk, plan.colours.accent) < MIN_CONTRAST)
    issues.push("button contrast is under 4.5");
  const boxes = [plan.headline, plan.support, plan.cta, plan.brand].filter(Boolean) as TypeText[];
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++)
      if (overlap(boxes[i].box, boxes[j].box)) issues.push("words overlap");
  if (plan.badge && boxes.some((t) => overlap(t.box, plan.badge!.box)))
    issues.push("badge covers words");
  return issues;
}

/** Every word the layout draws, in reading order (for the review's word check). */
export function typeWordsOf(plan: TypePlan): string[] {
  return [plan.badge, plan.brand, plan.headline, plan.support, plan.cta]
    .filter(Boolean)
    .map((t) => t!.text);
}

/** Type colours from a brand palette: the darkest colour holds the words, the liveliest is the button. */
export function typeColoursFromPalette(
  palette: readonly (string | null | undefined)[],
): TypeColours {
  const hexes = palette.filter((h): h is string => isHex(h));
  if (!hexes.length) return typeColours({});
  const lum = (h: string) => contrastRatio(h, "#000000");
  const sat = (h: string) => {
    const [r, g, b] = rgb(h).map((v) => v / 255);
    const max = Math.max(r, g, b);
    return max ? (max - Math.min(r, g, b)) / max : 0;
  };
  const bg = [...hexes].sort((a, b) => lum(a) - lum(b))[0];
  const accent = [...hexes].filter((h) => h !== bg).sort((a, b) => sat(b) - sat(a))[0] ?? bg;
  const light = [...hexes].sort((a, b) => lum(b) - lum(a))[0];
  return typeColours({ bg, ink: light !== bg ? light : null, accent });
}

/* ───────────── helpers ───────────── */

function rgb(hex: string): number[] {
  const n = hex.replace("#", "");
  const full =
    n.length === 3
      ? n
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : n;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

function cleanWords(words: TypeWords): TypeWords {
  const c = (s?: string | null) => s?.replace(/\s+/g, " ").trim() || null;
  return {
    headline: c(words.headline) ?? "",
    support: c(words.support),
    cta: c(words.cta),
    badge: c(words.badge),
    brandName: c(words.brandName),
  };
}

/**
 * A scrim only as strong as it needs to be for its words to read over any
 * picture. On a scrim the support line uses the headline's ink.
 */
function scrimFor(c: TypeColours, min: number): { colours: TypeColours; opacity: number } {
  for (const colours of [c, { ...c, panel: "#0d0d0d", ink: "#ffffff" }]) {
    for (let o = min; o <= MAX_SCRIM + 1e-9; o += 0.02)
      if (scrimContrast(colours.ink, colours.panel, o) >= MIN_CONTRAST)
        return { colours: { ...colours, muted: colours.ink }, opacity: Math.round(o * 100) / 100 };
  }
  return {
    colours: { ...c, panel: "#000000", ink: "#ffffff", muted: "#ffffff" },
    opacity: MAX_SCRIM,
  };
}

function linesFor(text: string, size: number, width: number): number {
  const perLine = Math.max(1, Math.floor(width / (size * GLYPH)));
  let lines = 1;
  let used = 0;
  for (const word of text.split(" ")) {
    const len = word.length;
    if (used && used + 1 + len > perLine) {
      lines++;
      used = len;
    } else used += (used ? 1 : 0) + len;
  }
  return lines;
}

function fit(
  value: string,
  area: Box,
  max: number,
  min: number,
  maxLines: number,
  align: "left" | "center",
): TypeText {
  let size = Math.round(max);
  while (size > min) {
    const lines = linesFor(value, size, area.w);
    if (lines <= maxLines && lines * size * LINE <= area.h) break;
    size -= 2;
  }
  size = Math.max(Math.round(min), size);
  return text(value, area, size, align, linesFor(value, size, area.w));
}

function text(
  value: string,
  area: Box,
  size: number,
  _align: "left" | "center",
  lines: number,
): TypeText {
  const h = Math.ceil(lines * size * LINE);
  return { text: value, size, lines, box: { x: area.x, y: area.y, w: area.w, h } };
}

function pill(
  value: string,
  size: number,
  anchorX: number,
  bottomY: number,
  align: "left" | "center",
): TypeText {
  const w = Math.round(value.length * size * GLYPH + size * 2.4);
  const h = Math.round(size * 2.4);
  const x = align === "center" ? Math.round(anchorX - w / 2) : anchorX;
  return { text: value, size, lines: 1, box: { x, y: bottomY - h, w, h } };
}

function inset(box: Box, padX: number, padY: number, safe: Box): Box {
  const x = Math.max(safe.x, box.x + padX);
  const y = Math.max(safe.y, box.y + padY);
  const right = Math.min(safe.x + safe.w, box.x + box.w - padX);
  const bottom = Math.min(safe.y + safe.h, box.y + box.h - padY);
  return { x, y, w: right - x, h: bottom - y };
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
}

function mix(a: string, b: string, weightA: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v * weightA + y[i] * (1 - weightA))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
