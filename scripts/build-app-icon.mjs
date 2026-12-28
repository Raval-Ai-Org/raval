// The product's web icon (browser tab, bookmarks, home screen), drawn from the
// Mellox mark: node scripts/build-app-icon.mjs. Never hand-edit public/app-icon.
//
// A lime tile with an ink mark reads on light and dark tabs alike, so there is
// one icon for both. The website keeps its own icon (public/marketing).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const OUT = "public/app-icon";
const mark = readFileSync(at("public/brand/mark-lime.svg"), "utf8").match(/ d="([^"]+)"/)[1];

/** The mark's own box inside its drawing. */
const MARK = { width: 347, x: 326, y: 318 };

/** A tile with continuous corners (a superellipse), smoother than a plain radius. */
function tile() {
  const point = (value) => 256 + 256 * Math.sign(value) * Math.abs(value) ** (2 / 4.6);
  const points = Array.from({ length: 180 }, (_, i) => {
    const angle = (i * Math.PI) / 90;
    return `${point(Math.cos(angle)).toFixed(1)} ${point(Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

/** `share`: how much of the tile's width the mark takes. */
function draw({ share, square = false }) {
  const scale = ((512 * share) / MARK.width).toFixed(4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#D6F26E"/><stop offset="1" stop-color="#BFE04C"/></linearGradient></defs><path d="${square ? "M0 0H512V512H0Z" : tile()}" fill="url(#g)"/><path transform="translate(256 256) scale(${scale}) translate(-${MARK.x} -${MARK.y})" d="${mark}" fill="#161D20"/></svg>\n`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer();

/** An .ico file that holds PNG pictures. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(data.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map(({ data }) => data)]);
}

const save = (name, data) => writeFileSync(at(`${OUT}/${name}`), data);

mkdirSync(at(OUT), { recursive: true });
const regular = draw({ share: 0.78 });
// In a tab the mark needs more of the tile to stay readable.
const small = draw({ share: 0.84 });

const tab = [];
for (const size of [16, 32, 48]) tab.push({ size, data: await png(small, size) });
for (const { size, data } of tab) save(`icon-${size}.png`, data);
for (const size of [96, 192, 512]) save(`icon-${size}.png`, await png(regular, size));
save("favicon.ico", ico(tab));
// iPhones round the corners themselves and paint clear corners black.
save("apple-icon.png", await png(draw({ share: 0.72, square: true }), 180));
