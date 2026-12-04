// Font detection from a site's own markup and CSS (Round 10). Pure: fetching
// linked stylesheets and Typekit kits is src/server/fonts/detect.server.ts
// (through safeFetch). The browser-measured fonts of Inspo's site capture
// count most when they exist.
//
// Every signal adds a score to a family; the most-used face wins. A model may
// only break ties between families found here (`pickDetectedFonts`), never
// add one.
import { absoluteUrl } from "./html";

export type FontRole = "heading" | "body" | "button" | "other";

export type FontSignal = {
  family: string;
  score: number;
  role: FontRole;
  source:
    "measured" | "css-selector" | "css-variable" | "font-face" | "google" | "typekit" | "inline";
  /** A self-hosted file name (woff/woff2/ttf/otf) when the signal is a @font-face. */
  file?: string;
};

export type RankedFont = {
  family: string;
  score: number;
  roles: FontRole[];
  sources: FontSignal["source"][];
  files: string[];
};

const GENERIC =
  /^(inherit|initial|unset|revert|default|sans-serif|serif|monospace|cursive|fantasy|system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded|-apple-system|blinkmacsystemfont|emoji|math|fangsong|segoe ui|segoe ui emoji|segoe ui symbol|apple color emoji|noto color emoji|helvetica neue|helvetica|arial|roboto fallback|times new roman|times|georgia|courier new|courier|verdana|tahoma|trebuchet ms)$/i;

/** Icon and widget faces that are never the brand's type. */
const ICON_FONT =
  /(awesome|icomoon|icon|glyph|material symbols|material icons|dashicons|eicons|slick|swiper|fontello|ionicons|feather|elementor|revicons|themify|linearicons|simple-line|wp-?font|star|social)/i;

/** First real family of a font-family value, or null. */
export function firstFamily(value: string, vars: Map<string, string> = new Map()): string | null {
  let v = value.replace(/!important/gi, "").trim();
  // var(--font-heading, "Fallback") → the variable's value, else its fallback.
  const varRef = v.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/);
  if (varRef) v = vars.get(varRef[1]) ?? varRef[2] ?? "";
  for (const part of v.split(",")) {
    const name = part.replace(/["']/g, "").replace(/\s+/g, " ").trim();
    if (!name || name.startsWith("var(") || name.length > 60) continue;
    if (GENERIC.test(name)) continue;
    // Build-tool names: "__Inter_a1b2c3", "Inter_Fallback_d2f3".
    const clean = name
      .replace(/^__/, "")
      .replace(/_(fallback_)?[0-9a-f]{5,}$/i, "")
      .replace(/_/g, " ")
      .trim();
    if (!clean || /fallback/i.test(clean) || ICON_FONT.test(clean)) return null;
    return clean;
  }
  return null;
}

/** Linked stylesheets (absolute), Google Fonts excluded (read from the link itself). */
export function stylesheetLinks(html: string, base: URL): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/rel=["']?[^"'>]*stylesheet/i.test(tag)) continue;
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    const abs = absoluteUrl(href, base);
    if (!abs || !/^https?:/i.test(abs) || /fonts\.googleapis\.com|use\.typekit\.net/i.test(abs))
      continue;
    out.add(abs);
  }
  for (const m of html.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/gi)) {
    const abs = absoluteUrl(m[1], base);
    if (abs && /^https?:/i.test(abs) && !/fonts\.googleapis\.com/i.test(abs)) out.add(abs);
  }
  return [...out];
}

/** @import targets inside a stylesheet (absolute against the sheet's own URL). */
export function cssImports(css: string, base: URL): string[] {
  const out: string[] = [];
  for (const m of css.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/gi)) {
    const abs = absoluteUrl(m[1], base);
    if (abs && /^https?:/i.test(abs) && !/fonts\.googleapis\.com/i.test(abs)) out.push(abs);
  }
  return out;
}

/** Adobe Fonts (Typekit) kit ids the page loads. */
export function typekitKits(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/use\.typekit\.net\/([a-z0-9]{5,12})\.(?:css|js)/gi))
    out.add(m[1].toLowerCase());
  for (const m of html.matchAll(/Typekit\.load\([^)]*kitId["']?\s*:\s*["']([a-z0-9]{5,12})/gi))
    out.add(m[1].toLowerCase());
  return [...out].slice(0, 3);
}

/** Families named in Google Fonts links (css and css2). */
export function googleFamilies(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'>\s]+)/gi)) {
    const query = m[1].replace(/&amp;/g, "&");
    for (const part of query.split("&")) {
      if (!part.startsWith("family=")) continue;
      // css (v1) packs several families with "|".
      for (const fam of decodeURIComponent(part.slice(7)).split("|")) {
        const name = fam.split(":")[0].replace(/\+/g, " ").trim();
        if (name) out.add(name);
      }
    }
  }
  return [...out];
}

function roleOf(selector: string): { role: FontRole; weight: number } | null {
  const s = selector.toLowerCase();
  if (/(^|[\s,>+~])h1\b|\.h1\b|hero[-_]?title|display/.test(s))
    return { role: "heading", weight: 5 };
  if (/(^|[\s,>+~])h[2]\b|\.h2\b|heading|headline|title/.test(s))
    return { role: "heading", weight: 4 };
  if (/(^|[\s,>+~])h[3-6]\b/.test(s)) return { role: "heading", weight: 2 };
  if (/(^|[\s,])(body|html|:root)\b/.test(s)) return { role: "body", weight: 4 };
  if (/(^|[\s,>+~])(p|li)\b/.test(s)) return { role: "body", weight: 2 };
  if (/button|\.btn|\bcta\b|input\[type=.?submit/.test(s)) return { role: "button", weight: 2 };
  return null;
}

function varRole(name: string): FontRole {
  if (/head|display|title|brand|accent/i.test(name)) return "heading";
  if (/body|text|base|sans|copy|primary|main/i.test(name)) return "body";
  return "other";
}

/**
 * Signals from one stylesheet (or an inline <style> block): @font-face
 * families with their self-hosted files, font-family on heading, body and
 * button selectors, and font custom properties.
 */
export function parseFontCss(css: string, source: "css" | "typekit" = "css"): FontSignal[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, " ").slice(0, 600_000);
  const out: FontSignal[] = [];
  const vars = new Map<string, string>();
  for (const m of text.matchAll(/(--[\w-]*font[\w-]*)\s*:\s*([^;}]+)/gi)) {
    vars.set(m[1], m[2]);
    const fam = firstFamily(m[2]);
    if (fam) out.push({ family: fam, score: 3, role: varRole(m[1]), source: "css-variable" });
  }
  for (const m of text.matchAll(/@font-face\s*{([^}]*)}/gi)) {
    const block = m[1];
    const fam = block.match(/font-family\s*:\s*([^;]+)/i)?.[1];
    const family = fam ? firstFamily(fam) : null;
    if (!family) continue;
    const file = block
      .match(/url\(\s*["']?([^"')]+\.(?:woff2?|ttf|otf))/i)?.[1]
      ?.split("/")
      .pop()
      ?.slice(0, 80);
    out.push({
      family,
      score: source === "typekit" ? 3 : 2,
      role: "other",
      source: source === "typekit" ? "typekit" : "font-face",
      ...(file ? { file } : {}),
    });
  }
  // Rules: "selector { ... font-family: X ... }" (also inside @media).
  const noFaces = text.replace(/@font-face\s*{[^}]*}/gi, " ");
  for (const m of noFaces.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    const decl = m[2].match(/(?:^|;|\s)font(?:-family)?\s*:\s*([^;]+)/i);
    if (!decl) continue;
    const role = roleOf(m[1]);
    if (!role) continue;
    // The `font:` shorthand ends with the family list.
    const value = /font-family/i.test(decl[0])
      ? decl[1]
      : (decl[1].match(/(?:\d+(?:\.\d+)?(?:px|rem|em|%|pt)(?:\/\S+)?\s+)(.+)$/)?.[1] ?? "");
    const family = value ? firstFamily(value, vars) : null;
    if (family) out.push({ family, score: role.weight, role: role.role, source: "css-selector" });
  }
  return out;
}

/** Inline <style> blocks and style="" attributes of a page. */
export function inlineFontSignals(html: string): FontSignal[] {
  const out: FontSignal[] = [];
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi))
    out.push(...parseFontCss(m[1]));
  for (const m of html.matchAll(/style=(["'])(.*?)\1/gi)) {
    const decl = m[2].replace(/&quot;/g, '"').match(/font-family\s*:\s*([^;]+)/i);
    const family = decl ? firstFamily(decl[1]) : null;
    if (family) out.push({ family, score: 1, role: "other", source: "inline" });
  }
  for (const family of googleFamilies(html))
    out.push({ family, score: 3, role: "other", source: "google" });
  return out;
}

/** Fonts the browser measured on the rendered page (Inspo's capture tokens). */
export type MeasuredFonts = {
  headings?: Array<{ family?: string; size?: string }>;
  buttons?: Array<{ font?: string }>;
  body?: string | null;
  /** `document.fonts` entries: "Family normal 400". */
  fonts?: string[];
};

export function measuredFontSignals(measured: MeasuredFonts | null | undefined): FontSignal[] {
  if (!measured) return [];
  const out: FontSignal[] = [];
  (measured.headings ?? []).slice(0, 12).forEach((h, i) => {
    const family = h.family ? firstFamily(h.family) : null;
    if (family) out.push({ family, score: i < 3 ? 12 : 4, role: "heading", source: "measured" });
  });
  if (measured.body) {
    const family = firstFamily(measured.body);
    if (family) out.push({ family, score: 12, role: "body", source: "measured" });
  }
  for (const b of (measured.buttons ?? []).slice(0, 4)) {
    const family = b.font ? firstFamily(b.font) : null;
    if (family) out.push({ family, score: 3, role: "button", source: "measured" });
  }
  for (const entry of (measured.fonts ?? []).slice(0, 16)) {
    const family = firstFamily(entry.replace(/\s+(normal|italic|oblique)\s+\d+.*$/i, ""));
    if (family) out.push({ family, score: 2, role: "other", source: "measured" });
  }
  return out;
}

const norm = (family: string) => family.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Add up the signals per family, strongest first. Ties keep first-seen order. */
export function rankFonts(signals: FontSignal[]): RankedFont[] {
  const by = new Map<string, RankedFont & { first: number }>();
  signals.forEach((s, i) => {
    const key = norm(s.family);
    if (!key) return;
    const hit = by.get(key) ?? {
      family: s.family,
      score: 0,
      roles: [],
      sources: [],
      files: [],
      first: i,
    };
    hit.score += s.score;
    if (!hit.roles.includes(s.role)) hit.roles.push(s.role);
    if (!hit.sources.includes(s.source)) hit.sources.push(s.source);
    if (s.file && !hit.files.includes(s.file) && hit.files.length < 4) hit.files.push(s.file);
    by.set(key, hit);
  });
  return [...by.values()]
    .sort((a, b) => b.score - a.score || a.first - b.first)
    .map(({ first: _first, ...rest }) => rest);
}

/**
 * The brand's fonts, headline first: the measured ranking decides; the
 * model's pick only orders families with equal scores, and a family the model
 * names that wasn't detected is ignored. At most `max`.
 */
export function pickDetectedFonts(
  ranked: RankedFont[],
  modelPick: readonly string[] = [],
  max = 3,
): string[] {
  const pickIndex = (family: string) => {
    const i = modelPick.findIndex((p) => norm(p) === norm(family));
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const order = ranked.map((r, i) => ({ r, i }));
  order.sort(
    (a, b) => b.r.score - a.r.score || pickIndex(a.r.family) - pickIndex(b.r.family) || a.i - b.i,
  );
  // The headline face leads: a heading-role family outranks a body-only one
  // with the same or a slightly lower score (within a third).
  const top = order[0]?.r;
  const heading = order.find((o) => o.r.roles.includes("heading"))?.r;
  const list = order.map((o) => o.r);
  if (
    top &&
    heading &&
    heading !== top &&
    !top.roles.includes("heading") &&
    heading.score * 1.5 >= top.score
  ) {
    list.splice(list.indexOf(heading), 1);
    list.unshift(heading);
  }
  return list.slice(0, max).map((r) => r.family);
}
