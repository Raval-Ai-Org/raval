#!/usr/bin/env node
// Copy the faces code drawing needs most into public/fonts/bundled/ (Round 10),
// so slides, overlays and video text never wait on Google at render time.
// src/server/fonts/font-data.server.ts reads this folder before its disk
// cache. Free: Google Fonts only (fixed hosts), no model call.
//
//   node scripts/fonts/bundle-fonts.mjs                 # the default set
//   node scripts/fonts/bundle-fonts.mjs "Fraunces" "Cairo"
//
// CJK faces are large (5-10 MB each): leave them out of the default set and
// let the server cache fetch them once.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "fonts", "bundled");
// Old Safari gets plain TrueType files (satori can't read woff2).
const TTF_UA =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";

const DEFAULT = [
  "Inter",
  "Montserrat",
  "Barlow",
  "Anton",
  "Archivo Black",
  "Fraunces",
  "Playfair Display",
  "DM Sans",
  "Vazirmatn",
  "Cairo",
  "Tajawal",
  "Heebo",
  "Rubik",
  "Mukta",
  "Hind",
  "Kanit",
  "Prompt",
];

const SINGLE = new Set(["Anton", "Archivo Black"]);

const slug = (family, weight) =>
  `${family
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${weight}.ttf`;

async function bundle(family) {
  const name = family.replace(/ /g, "+");
  const url = `https://fonts.googleapis.com/css2?family=${name}${SINGLE.has(family) ? "" : ":wght@400;700"}`;
  const css = await (await fetch(url, { headers: { "User-Agent": TTF_UA } })).text();
  const blocks = css.match(/@font-face\s*{[^}]*}/g) ?? [];
  const done = new Set();
  for (const block of blocks) {
    const file = block.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(?:ttf|otf))\)/)?.[1];
    if (!file) continue;
    const weight = Number(block.match(/font-weight:\s*(\d+)/)?.[1] ?? 400) >= 600 ? 700 : 400;
    if (done.has(weight)) continue;
    const bytes = Buffer.from(await (await fetch(file)).arrayBuffer());
    await writeFile(join(OUT, slug(family, weight)), bytes);
    done.add(weight);
    console.log(`${family} ${weight}: ${(bytes.length / 1024).toFixed(0)} KB`);
  }
  if (!done.size) console.warn(`${family}: no TrueType file found`);
}

await mkdir(OUT, { recursive: true });
for (const family of process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT) {
  await bundle(family).catch((error) => console.warn(`${family}: ${error.message}`));
}
