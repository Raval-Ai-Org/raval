// Writes src/marketing/components/night-pages.css: the night colours of every inner website page, worked out from the
// pages' own stylesheets, so a change to a page's styles keeps its dark version in step.
// Run: node scripts/build-night-pages.mjs   (tests/unit/marketing-night-pages.test.ts fails when it is stale)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = "src/marketing/components";
export const OUTPUT = `${DIR}/night-pages.css`;

// in the order the pages load them
export const SOURCES = [
  "navbar",
  "pricing/pricing",
  "pricing/pricing-zen",
  "page/page",
  "about/about",
  "about/founders",
  "about/mission-vision",
  "about/founder-profile",
  "blog/blog",
  "changelog/changelog",
  "compare/compare",
  "contact/contact",
  "demo/demo",
  "docs/docs",
  "features/features",
  "features/all-features",
  "mellox2/mellox2",
  "integrations/hub",
  "security/security",
  "use-cases/use-cases",
  "legal/legal",
  "legal/not-found",
  "faq",
  "cta/cta-band",
  "clients",
  "testimonials",
  "global/global-map",
  "footer",
  "solutions/solutions",
  "features/visual-motion",
].map((n) => `${DIR}/${n}.css`);

// every inner page's wrapper (the home page has its own night in night.css and sky-dark.css)
// the home page wraps its footer in .night-scope so that it follows the dark theme too
const SCOPE = ".marketing-v2:is(html[data-sky] *) :is(.px.min-h-screen, .night-scope)";

/** Drawn by hand in night-pages.base.css (the sky), or things that stay as they are: brand logos keep their white tile. */
const SKIP =
  /\.fd-social a|\.ft-socials a|\.pz-sky|\.pz-clouds|\.ph-scene|\.ig-logo|\.wn-app|\.m2-logo|\.ft-icon img|\.ct-hello|\.ct-type/;

const PAGE = [5, 7, 6];
const CARD = [14, 19, 17];
const INK = [242, 245, 243];

function parse(token) {
  if (token === "white") return { rgb: [255, 255, 255], a: 1 };
  if (token[0] === "#") {
    let h = token.slice(1);
    if (h.length < 6) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { rgb: [n(0), n(2), n(4)], a: h.length === 8 ? n(6) / 255 : 1 };
  }
  const p = token
    .slice(token.indexOf("(") + 1, -1)
    .split(/[\s,/]+/)
    .filter(Boolean);
  if (p.length < 3 || p.some((x) => x.startsWith("var"))) return null;
  const num = (x, full) => (x.endsWith("%") ? (parseFloat(x) / 100) * full : parseFloat(x));
  return { rgb: [num(p[0], 255), num(p[1], 255), num(p[2], 255)], a: p[3] ? num(p[3], 1) : 1 };
}

function hsl([r, g, b]) {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z);
  const min = Math.min(x, y, z);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return { h: 0, s: 0, l, c: 0 };
  const h = max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l, c: d };
}

const out = ([r, g, b], a = 1) =>
  a >= 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${Number(a.toFixed(3))})`;
const tint = (h, s, l, a) =>
  `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%${a >= 1 ? "" : ` / ${Number(a.toFixed(3))}`})`;

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\((?:[^()]|\([^()]*\))*\)|\bwhite\b(?!-)/g;
const map = (value, fn) =>
  value.replace(COLOR, (token) => {
    const c = parse(token);
    return c ? (fn(c, hsl(c.rgb)) ?? token) : token;
  });

/** A light surface turns into a night one; a pale colour keeps its hue, deep. Strong and dark colours stay. */
const surface = (base) => (c, k) => {
  if (k.l < 0.78) return null;
  if (k.c > 0.035 && k.l < 0.975) return tint(k.h, Math.min(k.s, 0.45), 0.11, c.a);
  return out(base, c.a);
};
/** Dark ink turns light; a deep brand green turns into a bright one. */
const ink = (c, k) => {
  if (k.l >= 0.55) return null;
  if (k.c < 0.1) return out(INK, c.a);
  return k.l < 0.42 ? tint(k.h, Math.min(k.s, 0.7), 0.74, c.a) : null;
};
const line = (c, k) => {
  if (k.l < 0.3 && k.c < 0.1)
    return out([255, 255, 255], Math.min(c.a * 1.5, c.a < 1 ? 0.3 : 0.18));
  return surface(CARD)(c, k);
};
/** One shadow of a list: a hairline ring turns light, a drop shadow goes black, a white gloss goes faint. */
function shadow(part) {
  const lengths = part.replace(COLOR, "").match(/-?[\d.]+(px|em|rem)?(?=\s|$)/g) ?? [];
  const ring = lengths.length >= 4 && parseFloat(lengths[2]) === 0;
  return map(part, (c, k) => {
    if (k.l > 0.8) return out([255, 255, 255], Math.min(c.a * 0.12, 0.12));
    if (k.l < 0.3)
      return ring && c.a < 0.5
        ? out([255, 255, 255], Math.min(c.a * 1.6, 0.16))
        : out([0, 0, 0], Math.min(c.a * 1.4, 0.8));
    return null;
  });
}

// commas inside rgb() and gradients stay where they are
const splitList = (value) => postcss.list.comma(value);
const isBrightFill = (value) =>
  (value.match(COLOR) ?? []).some((t) => {
    const c = parse(t);
    if (!c || c.a < 0.6) return false;
    const k = hsl(c.rgb);
    return k.c > 0.3 && k.l > 0.35 && k.l < 0.85;
  });

function night(rule) {
  const decls = rule.nodes.filter((n) => n.type === "decl");
  const isCard = decls.some(
    (d) => d.prop === "border-radius" || (d.prop === "box-shadow" && d.value !== "none"),
  );
  // words on a lime or green fill keep their dark ink
  const bright = decls.some(
    (d) => d.prop.startsWith("background") && !/text/.test(d.value) && isBrightFill(d.value),
  );
  const result = [];
  // a white sheen drawn over a card stays a sheen, only faint
  const sheen = /::(before|after)/.test(rule.selector);
  const add = (prop, value, important) => result.push(postcss.decl({ prop, value, important }));
  for (const { prop, value, important } of decls) {
    const hasColor =
      new RegExp(COLOR.source).test(value) ||
      /gradient|var\(--|^(none|transparent|inherit|currentColor)$/i.test(value);
    if (!hasColor) continue;
    if (prop === "color" || prop === "-webkit-text-fill-color")
      add(prop, bright ? value : map(value, ink), important);
    else if (prop === "background" || prop === "background-color" || prop === "background-image") {
      const fill = surface(isCard ? CARD : PAGE);
      const next = map(value, (c, k) =>
        sheen && c.a < 1 && k.l > 0.96 ? out([255, 255, 255], c.a * 0.07) : fill(c, k),
      );
      if (prop !== "background") add(prop, next, important);
      else if (/url\(/.test(value)) add(prop, next, important);
      else {
        // longhands, so the override never resets a size or position set by another rule
        const layers = splitList(next);
        const last = postcss.list.space(layers[layers.length - 1]);
        const color = last.find(
          (t) => !t.includes("gradient(") && (t.match(COLOR) || t.startsWith("var(")),
        );
        if (color) layers[layers.length - 1] = last.filter((t) => t !== color).join(" ");
        const images = layers.filter((l) => l.includes("gradient("));
        if (images.length) add("background-image", images.join(", "), important);
        if (color) add("background-color", color, important);
        if (!images.length && !color) add(prop, next, important);
      }
    } else if (prop === "box-shadow") add(prop, splitList(value).map(shadow).join(","), important);
    else if (prop === "text-shadow")
      add(prop, /255 255 255|#fff|white/.test(value) ? "none" : value, important);
    else if (/^(border|outline)(-(top|right|bottom|left|block|inline))?(-color)?$/.test(prop))
      add(prop, map(value, line), important);
    else if (prop === "fill" || prop === "stroke") add(prop, map(value, ink), important);
    else if (prop.startsWith("--")) {
      const fn = /ink|mut|fg|text/.test(prop)
        ? ink
        : /bg|panel|surface|card/.test(prop)
          ? surface(CARD)
          : /line|border/.test(prop)
            ? line
            : null;
      if (fn) add(prop, map(value, fn), important);
    }
  }
  return result;
}

/** ".marketing-v2 .mx .a, .marketing-v2[data-theme] .b" → the same selectors under the night scope. */
function scoped(selector) {
  return postcss.list
    .comma(selector)
    .filter((s) => !SKIP.test(s))
    .map((s) => {
      const rest = s.replace(/^\.marketing-v2(\[[^\]]*\])*/, "").trim();
      // .px is the scope itself, and the other wrapper classes sit on that same element
      if (/^\.(mx|ft|fp|af)(?![\w-])/.test(rest)) return SCOPE + rest;
      if (/^\.px(?![\w-])/.test(rest)) return SCOPE + rest.slice(3);
      return rest ? `${SCOPE} ${rest}` : SCOPE;
    })
    .join(",\n");
}

function convert(node, into) {
  for (const child of node.nodes ?? []) {
    if (child.type === "rule") {
      const selector = scoped(child.selector);
      if (!selector) continue;
      const decls = night(child);
      if (decls.length) into.append(postcss.rule({ selector, nodes: decls }));
    } else if (
      child.type === "atrule" &&
      /^(media|supports|container|layer)$/.test(child.name) &&
      !/print/.test(child.params)
    ) {
      const wrap = postcss.atRule({ name: child.name, params: child.params });
      convert(child, wrap);
      if (wrap.nodes?.length) into.append(wrap);
    }
  }
}

export function build() {
  const root = postcss.root();
  for (const file of SOURCES)
    convert(postcss.parse(fs.readFileSync(path.join(ROOT, file), "utf8")), root);
  const base = fs.readFileSync(path.join(ROOT, DIR, "night-pages.base.css"), "utf8");
  return `/* GENERATED by scripts/build-night-pages.mjs. Do not edit: change the page's stylesheet or night-pages.base.css, then run it. */\n${root.toString()}\n${base}`.replace(
    /\r\n/g,
    "\n",
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(ROOT, OUTPUT), build());
  console.log(`wrote ${OUTPUT}`);
}
