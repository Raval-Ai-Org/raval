// Draws both phones' icons and launch pictures from the Mellox mark, the same
// lime tile as the web app's icon (scripts/build-app-icon.mjs).
// Run: node icons.mjs (uses the main app's sharp). Never edit the results by hand.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const sharp = createRequire(new URL("../package.json", import.meta.url))("sharp");
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const mark = readFileSync(here("../public/brand/mark-lime.svg"), "utf8").match(/ d="([^"]+)"/)[1];

const INK = "#161D20";
const LIME = `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#D6F26E"/><stop offset="1" stop-color="#BFE04C"/></linearGradient>`;

/** `share`: how much of the picture's width the mark takes. */
function draw({ share, back = "" }) {
  const scale = ((512 * share) / 347).toFixed(4);
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${LIME}</defs>${back}<path transform="translate(256 256) scale(${scale}) translate(-326 -318)" d="${mark}" fill="${INK}"/></svg>`,
  );
}
const SQUARE = `<path d="M0 0H512V512H0Z" fill="url(#g)"/>`;
const ROUND = `<rect width="512" height="512" rx="116" fill="url(#g)"/>`;

async function save(svg, size, file, { solid = false } = {}) {
  let image = sharp(svg, { density: 300 }).resize(size, size);
  // The stores refuse an icon with transparency.
  if (solid) image = image.flatten({ background: "#CBE95D" }).removeAlpha();
  const path = here(file);
  mkdirSync(path.replace(/[\\/][^\\/]+$/, ""), { recursive: true });
  await image.png().toFile(path);
}

const res = "./android/app/src/main/res";
for (const [name, scale] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  // The adaptive layer is 108dp, of which launchers show about 72dp; the lime
  // behind it is ic_launcher_background.
  await save(
    draw({ share: 0.46 }),
    Math.round(108 * scale),
    `${res}/mipmap-${name}/ic_launcher_foreground.png`,
  );
  await save(
    draw({ share: 0.76, back: ROUND }),
    Math.round(48 * scale),
    `${res}/mipmap-${name}/ic_launcher.png`,
  );
}
writeFileSync(
  here(`${res}/values/ic_launcher_background.xml`),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#CBE95D</color>\n</resources>\n`,
);
// The Play Store listing icon.
await save(draw({ share: 0.7, back: SQUARE }), 512, "./store/icon-512.png", { solid: true });

const assets = "./ios/App/App/Assets.xcassets";
await save(
  draw({ share: 0.7, back: SQUARE }),
  1024,
  `${assets}/AppIcon.appiconset/AppIcon-512@2x.png`,
  { solid: true },
);
for (const n of [1, 2, 3])
  await save(
    draw({ share: 0.76, back: ROUND }),
    96 * n,
    `${assets}/Splash.imageset/splash@${n}x.png`,
  );
