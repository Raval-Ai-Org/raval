// Builds "Mellox Ai Brand kit/Web and Product Kit" from the files the website and product really use.
// Run again after any art or style change:  node scripts/brand-kit.mjs
// Everything inside that folder is replaced, so never keep hand-made files in it.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "Mellox Ai Brand kit", "Web and Product Kit");
const MEDIA = /\.(png|jpe?g|webp|avif|svg|ico|mp4|webm)$/i;

const abs = (p) => path.join(ROOT, p);
const walk = (dir) =>
  !fs.existsSync(dir)
    ? []
    : fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((e) =>
          e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
        );
const read = (p) => fs.readFileSync(abs(p), "utf8").replace(/\r\n/g, "\n");

/** [folder in the kit, title, sources]. A source is a file, or a folder (its own files; "dir/**" for all below). */
const SECTIONS = [
  [
    "01-logos",
    "Logos and app icons",
    [
      "public/brand/*",
      "public/assets/Dark-Logo.svg",
      "public/assets/Light-Logo-Green.svg",
      "public/assets/mellox-logo.svg",
      "src/assets/Favicon-updated.png",
      "public/marketing/icon-512.png",
      "public/marketing/icon.svg",
      "public/marketing/apple-icon.png",
    ],
  ],
  [
    "02-mox/renders",
    "Mox, the mascot",
    [
      "public/brand/mox/*",
      "public/mox/face.webp",
      "public/mox/stand.webp",
      "public/mox/wave.webp",
      "public/mox/cut/*",
      "public/Home/mox/*",
      "public/Home/app/visor.png",
      "docs/marketing/hero-video/mox-face.png",
      "docs/marketing/hero-video/mox-wave.png",
    ],
  ],
  [
    "02-mox/poses",
    "Mox poses and stickers",
    ["public/Home/mox-cut/*", "public/brand/mox/onboarding/*"],
  ],
  [
    "03-landscapes/day",
    "Mountains and meadows, light theme",
    [
      "public/Home/scene/hills.webp",
      "public/Home/scene/meadow.webp",
      "public/Home/scene/meadow.jpg",
      "public/Home/agency-hills.webp",
      "public/Home/brains-hills.webp",
      "public/Home/testi-meadow.webp",
      "public/Home/testi-meadow.jpg",
      "public/Home/footer-meadow.webp",
      "public/Home/path-meadow.webp",
      "public/Home/hills-cut.webp",
      "public/Home/hills-grass.webp",
      "public/Home/hills-sky-clean.webp",
      "public/Home/integrations-hills.webp",
      "public/Home/command-sunset.webp",
      "public/Home/dandelions.webp",
      "public/Home/about-meadow-poster.webp",
      "public/mox/meadow.webp",
      "public/Home/ending/mox-world.webp",
    ],
  ],
  [
    "03-landscapes/dusk",
    "Dusk",
    [
      "public/Home/scene/hills-dusk.webp",
      "public/Home/scene/meadow-dusk.webp",
      "public/mox/sunset.webp",
    ],
  ],
  [
    "03-landscapes/night",
    "Night, dark theme",
    [
      "public/Home/scene/hills-night.webp",
      "public/Home/scene/meadow-night.webp",
      "public/Home/night/*.webp",
    ],
  ],
  [
    "04-sky",
    "Clouds and sky",
    [
      "public/Home/scene/cloud-1.webp",
      "public/Home/scene/cloud-3.webp",
      "public/Home/scene/plane.webp",
    ],
  ],
  [
    "05-product-art",
    "Product art, icons and brain marks",
    ["public/Home/app/*", "public/Home/capsule/*", "public/brains/*", "public/Home/mox-tile/*"],
  ],
  [
    "06-motion",
    "Films and loops",
    [
      "public/Home/hero/*",
      "public/Home/ending/*",
      "public/Home/about-meadow.mp4",
      "public/brand/mox/checkout/*",
      "docs/marketing/checkout-mox/**",
      "docs/marketing/hero-video/*.mp4",
      "promo/*.mp4",
    ],
  ],
  [
    "07-sample-posts",
    "Sample posts shown on the website",
    ["public/Home/wall/*", "docs/marketing/showcase-originals/*"],
  ],
  [
    "08-social-covers",
    "Covers, banners and thumbnails",
    [
      "promo/linkedin/*",
      "promo/social-covers/*",
      "promo/thumbnails/*",
      "public/marketing/*-image.png",
    ],
  ],
];

function expand(source) {
  if (source.endsWith("/**")) return walk(abs(source.slice(0, -3)));
  const name = path.basename(source);
  if (!name.includes("*"))
    return fs.existsSync(abs(source)) ? [abs(source)] : (console.warn("missing:", source), []);
  const dir = abs(path.dirname(source));
  const re = new RegExp(`^${name.replace(/\./g, "\\.").replace(/\*/g, ".*")}$`);
  return fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isFile() && re.test(e.name))
        .map((e) => path.join(dir, e.name))
    : [];
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const write = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  fs.writeFileSync(path.join(OUT, file), text);
};

// ---- assets ----
const seen = new Set();
const sections = [];
let bytes = 0;
for (const [folder, title, sources] of SECTIONS) {
  const files = [];
  const names = new Set();
  for (const file of sources.flatMap(expand)) {
    if (!MEDIA.test(file)) continue;
    const data = fs.readFileSync(file);
    const hash = createHash("sha1").update(data).digest("hex");
    if (seen.has(hash)) continue; // the same picture kept under two names
    seen.add(hash);
    let name = path.basename(file);
    if (names.has(name.toLowerCase())) name = `${path.basename(path.dirname(file))}-${name}`;
    names.add(name.toLowerCase());
    write(`${folder}/${name}`, data);
    bytes += data.length;
    files.push({ path: `${folder}/${name}`, from: path.relative(ROOT, file).replace(/\\/g, "/") });
  }
  sections.push({ folder, title, files: files.sort((a, b) => a.path.localeCompare(b.path)) });
}

// ---- fonts ----
const FONTS = "mellox-intro-video/assets/fonts";
for (const file of [...walk(abs(FONTS)), ...walk(abs("public/fonts"))]) {
  if (/\.(ttf|txt|woff2)$/i.test(file))
    write(`09-fonts/${path.basename(file)}`, fs.readFileSync(file));
}

// ---- styles, read from the code so they never drift ----
const styles = read("src/styles.css");
const vars = (css, re) => [...css.matchAll(re)].map((m) => `  ${m[1]}: ${m[2].trim()};`);
const unique = (lines) => [...new Map(lines.map((l) => [l.split(":")[0], l])).values()];
const mox = unique(vars(styles, /^\s*(--mox-[a-z-]+):\s*([^;]+);/gm).reverse()).reverse();
const lightSite = vars(
  read("src/marketing/theme.css").split("}")[0],
  /^\s*(--mx-[a-z0-9-]+):\s*([^;]+);/gm,
);
const darkSite = vars(
  read("src/marketing/theme-base.css").split("}")[0],
  /^\s*(--mx-[a-z0-9-]+):\s*([^;]+);/gm,
);
const official = [
  ["Mellox lime", "#CBE960"],
  ["Slate", "#39444A"],
  ["White", "#FFFFFF"],
  ["Accent violet", "#B489D1"],
  ["Accent orange", "#FE7032"],
  ["Accent blue", "#0756E7"],
  ["Accent red", "#EE3445"],
];
const current = [
  ["Product green (light)", "#23FD36"],
  ["Button top", "#46DF8C"],
  ["Button middle", "#1BB95C"],
  ["Button bottom", "#0C8F40"],
  ["Ink", "#0D1114"],
  ["Night", "#050706"],
  ...mox
    .filter((l) => /#[0-9a-f]{6};$/i.test(l))
    .map((l) => [l.trim().split(":")[0].slice(2), l.match(/#[0-9a-f]{6}/i)[0]]),
];
write(
  "10-style/colors.css",
  `/* Official (Branding.pdf) */
:root {
${official.map(([n, v]) => `  --brand-${n.toLowerCase().replace(/[^a-z]+/g, "-")}: ${v};`).join("\n")}
}

/* Mox colours and gradients, from the product (src/styles.css) */
:root {
${mox.join("\n")}
}

/* Website, light */
.mellox-light {
${lightSite.join("\n")}
}

/* Website, dark */
.mellox-dark {
${darkSite.join("\n")}
}
`,
);
const buttonAt = styles.indexOf("The website's glossy green button");
const button = buttonAt < 0 ? "" : styles.slice(styles.lastIndexOf("/*", buttonAt));
if (!button) console.warn("missing: the main button styles");
write(
  "10-style/main-button.css",
  `/* The main button: <button class="mx-cta">Get started <span class="mx-chip">→</span></button> */\n${button}`,
);

const keyframes = new Map();
for (const file of [
  abs("src/styles.css"),
  ...walk(abs("src/marketing")).filter((f) => f.endsWith(".css")),
]) {
  const css = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < css.length && depth; i++) depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
    if (!keyframes.has(m[1]))
      keyframes.set(
        m[1],
        `/* ${path.relative(ROOT, file).replace(/\\/g, "/")} */\n${css.slice(m.index, i)}`,
      );
  }
}
write("10-style/motion-keyframes.css", `${[...keyframes.values()].join("\n\n")}\n`);

// ---- guide ----
const list = sections.map((s) => `| \`${s.folder}\` | ${s.title} | ${s.files.length} |`).join("\n");
write(
  "README.md",
  `# Mellox AI: web and product kit

The art, motion and styling the website (mellox.ai) and the product use today. Open **preview.html** to browse it.
The original brand book, logo exports, business cards, mockups and launch film are one folder up.

This folder is built by \`node scripts/brand-kit.mjs\`. Run it after any change; do not edit files in here by hand.

## What is inside

| Folder | What | Files |
| --- | --- | --- |
${list}
| \`09-fonts\` | Google Sans Flex, Michroma, Anton (with licences) | |
| \`10-style\` | Colours, the main button, every animation | |

## Name and logo
- Write **Mellox AI**; the product is **Mellox**; the mascot is **Mox**.
- The mark is lime on dark, green or slate on light, white on photos. Never stretch, recolour or outline it.

## Colour
Official (Branding.pdf): ${official.map(([n, v]) => `${n} \`${v}\``).join(", ")}.

The website and product add the Mox gradient (\`--mox-gradient\`, lime to teal) and the glossy green main button
(\`#46DF8C\` to \`#0C8F40\`). Use the gradient on headline words, washes and one main button, not on everything.

## Type
- **Google Sans Flex**: headlines and body on the website and product (bold, tight tracking about -0.03em).
- **Michroma**: the wordmark and small brand lines.
- **Micro 5**: pixel accents only (Google Fonts).
- **Anton**: meme and poster words only.

## Art direction
- Rounded 3D Mox with a lime tuft, green ear lights and a dark smile. Always friendly, never edited or redrawn by hand.
- Soft painted mountains and flower meadows under a wide sky. Light theme uses \`03-landscapes/day\`, dark uses \`night\`.
- Lots of white space, large rounded cards, glass pills, one green action.
- No emoji.

## Motion
- Calm and slow for scenery (clouds drift 14 to 24 s), quick for controls (0.5 to 0.7 s).
- The main button: a light sweep every 4 s; on hover the arrow disc hops across.
- Still picture for reduced-motion visitors.

## Social posts
Put one landscape behind, Mox or one product shot in front, a short Google Sans Flex headline, the mark in a corner.
Ready-made covers and thumbnails are in \`08-social-covers\`.

## Before you publish
- \`07-sample-posts\` are website examples that show other or made-up brands. Do not post them as customer work
  without that brand's permission.
- Client logos, other companies' app logos, stock faces and creator portraits are left out on purpose.
`,
);

// ---- preview ----
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const url = (p) => encodeURI(p).replace(/#/g, "%23");
const tile = (f) => {
  const name = esc(path.basename(f.path));
  const dark = /night|white|lime|dark/i.test(f.path) ? " dark" : "";
  const media = /\.(mp4|webm)$/i.test(f.path)
    ? `<video src="${url(f.path)}" muted loop playsinline controls preload="none"></video>`
    : `<img src="${url(f.path)}" alt="${name}" loading="lazy">`;
  return `<figure class="t${dark}"><a href="${url(f.path)}" target="_blank">${media}</a><figcaption title="from ${esc(f.from)}">${name}</figcaption></figure>`;
};
const swatches = (all) =>
  all
    .map(
      ([n, v]) =>
        `<div class="sw"><i style="background:${v}"></i><b>${esc(n)}</b><code>${v}</code></div>`,
    )
    .join("");
write(
  "preview.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mellox AI: web and product kit</title>
<style>
@font-face{font-family:GSF;src:url(09-fonts/google-sans-flex-400.ttf);font-weight:400}@font-face{font-family:GSF;src:url(09-fonts/google-sans-flex-700.ttf);font-weight:700}
body{margin:0;padding:32px clamp(16px,4vw,56px);font:15px/1.5 GSF,system-ui,sans-serif;color:#0d1114;background:#fff}
h1{font-size:40px;letter-spacing:-.03em;margin:0}h2{margin:48px 0 14px;letter-spacing:-.02em}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}nav a{border:1px solid #dde3df;border-radius:99px;padding:6px 14px;color:inherit;text-decoration:none}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.t{margin:0;border:1px solid #e6ebe8;border-radius:16px;overflow:hidden;background:#f3f6f4}.t.dark{background:#10171a}
.t a{display:block;height:170px}.t img,.t video{width:100%;height:100%;object-fit:contain}
figcaption{padding:8px 12px;font-size:12px;background:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sws{display:flex;flex-wrap:wrap;gap:12px}.sw{width:130px}.sw i{display:block;height:70px;border-radius:14px;border:1px solid #0001}.sw b{display:block;font-size:12px}.sw code{font-size:12px;color:#5a6485}
.grad{height:70px;border-radius:14px;margin-top:14px;background:linear-gradient(100deg,#d9f53a,#9cf03f 28%,#3fe46e 58%,#1fd6c4)}
</style>
<h1>Mellox AI: web and product kit</h1><p>Click any picture to open the full file. Hover its name to see where it lives in the code.</p>
<nav><a href="#colour">Colour</a>${sections.map((s) => `<a href="#${s.folder.replace("/", "-")}">${esc(s.title)}</a>`).join("")}</nav>
<h2 id="colour">Official colour</h2><div class="sws">${swatches(official)}</div>
<h2>Website and product colour</h2><div class="sws">${swatches(current)}</div><div class="grad"></div>
${sections.map((s) => `<h2 id="${s.folder.replace("/", "-")}">${esc(s.title)}</h2><div class="g">${s.files.map(tile).join("")}</div>`).join("\n")}
</html>`,
);

console.log(sections.map((s) => `${s.folder}: ${s.files.length}`).join("\n"));
console.log(
  `${(bytes / 1e6).toFixed(0)} MB, ${keyframes.size} animations -> ${path.relative(ROOT, OUT)}`,
);
