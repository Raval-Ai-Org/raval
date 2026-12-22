// Writes the small picture files the website's heavy sections use, so none of it is drawn by the browser from markup:
//  - public/marketing/flags.webp + src/marketing/components/global/flag-sprite.ts: every flag of the languages section
//  - public/marketing/world-dots.svg: its dotted world map (used as a CSS mask, so the colour follows day and night)
//  - public/Home/scene/*-m.*: phone-sized copies of the hero artwork
// Run: node scripts/build-marketing-art.mjs   (after changing SITE_LANGUAGES, global/world.ts or the hero art)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(
  process.env.MELLOX_MODULES ? pathToFileURL(process.env.MELLOX_MODULES) : import.meta.url,
);
const sharp = require("sharp");
const at = (p) => path.join(ROOT, p);
const kb = (p) => `${p} ${Math.round(fs.statSync(at(p)).size / 1024)} KB`;

// flags: one sprite, 8 across
const src = fs.readFileSync(at("src/marketing/lib/languages.ts"), "utf8");
const codes = [...new Set([...src.matchAll(/country:\s*"([A-Z]{2})"/g)].map((m) => m[1]))].sort();
const flagDir = path.join(path.dirname(require.resolve("country-flag-icons/package.json")), "1x1");
const CELL = 72;
const COLS = 8;
const rows = Math.ceil(codes.length / COLS);
const tiles = await Promise.all(
  codes.map(async (c, i) => ({
    input: await sharp(path.join(flagDir, `${c}.svg`), { density: 300 })
      .resize(CELL, CELL, { fit: "cover" })
      .png()
      .toBuffer(),
    left: (i % COLS) * CELL,
    top: Math.floor(i / COLS) * CELL,
  })),
);
await sharp({
  create: { width: COLS * CELL, height: rows * CELL, channels: 3, background: "#eef0f2" },
})
  .composite(tiles)
  .webp({ quality: 84, effort: 6 })
  .toFile(at("public/marketing/flags.webp"));
fs.writeFileSync(
  at("src/marketing/components/global/flag-sprite.ts"),
  `// Written by scripts/build-marketing-art.mjs: where each flag sits in public/marketing/flags.webp.
export const FLAG_COLS = ${COLS};
export const FLAG_ROWS = ${rows};
export const FLAG_CODES = ${JSON.stringify(codes)} as const;
`,
);

// the dotted world: lon -170..180, lat 80..-52
// Node 22.18+ reads the TypeScript file as it is
const { LAND, inPoly } = await import(
  pathToFileURL(at("src/marketing/components/global/world.ts")).href
);
let d = "";
for (let y = 3.5; y < 430; y += 7)
  for (let x = 3.5; x < 1000; x += 7)
    if (LAND.some((poly) => inPoly(-170 + (x / 1000) * 350, 80 - (y / 430) * 132, poly)))
      d += `M${x} ${y}h0`;
fs.writeFileSync(
  at("public/marketing/world-dots.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 430"><path d="${d}" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round"/></svg>`,
);

// phone-sized hero artwork
const S = "public/Home/scene/";
for (const t of ["", "-dusk", "-night"]) {
  await sharp(at(`${S}hills${t}.webp`))
    .resize({ width: 1240 })
    .avif({ quality: 46, effort: 6 })
    .toFile(at(`${S}hills${t}-m.avif`));
  const m = sharp(at(`${S}meadow${t}.webp`));
  const { width, height } = await m.metadata();
  const w = Math.round(height * 0.62);
  await m
    .extract({ left: Math.round((width - w) / 2), top: 0, width: w, height })
    .resize({ height: 1300 })
    .webp({ quality: 66, effort: 6 })
    .toFile(at(`${S}meadow${t}-m.webp`));
}
for (const n of ["cloud-1", "cloud-3"])
  await sharp(at(`${S}${n}.webp`))
    .resize({ width: 560 })
    .webp({ quality: 70, alphaQuality: 80, effort: 6 })
    .toFile(at(`${S}${n}-m.webp`));

console.log(
  [
    "public/marketing/flags.webp",
    "public/marketing/world-dots.svg",
    ...fs
      .readdirSync(at(S))
      .filter((f) => f.includes("-m."))
      .map((f) => S + f),
  ]
    .map(kb)
    .join("\n"),
);
