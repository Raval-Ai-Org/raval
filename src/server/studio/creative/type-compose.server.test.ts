import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import {
  TYPE_LAYOUT_IDS,
  planTypeLayout,
  typeColoursFromPalette,
} from "@/lib/studio/creative/type-layouts";

// Set TYPE_SMOKE_OUT=<dir> to fetch the real fonts and write every layout to
// disk for a visual check. Without it the test never touches the network.
const OUT = process.env.TYPE_SMOKE_OUT;
if (!OUT) {
  vi.doMock("@/server/safe-fetch", () => ({
    safeFetch: async () => ({ ok: false, status: 503, bytes: new Uint8Array(0), text: () => "" }),
  }));
}
vi.mock("server-only", () => ({}));
const { composeTypeLayout } = await import("./type-compose.server");

const WORDS = {
  headline: "The winter sale is here",
  support: "Every blend in the shop, this week only.",
  cta: "Shop the sale",
  badge: "30% off",
  brandName: "Northfield Coffee",
};

async function scene(width: number, height: number) {
  // A busy, bright scene: the worst case for words on a scrim.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe9b0"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="${width / 2}" cy="${height / 3}" r="${width / 5}" fill="#b5532c"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg().toBuffer();
}

describe("composeTypeLayout", () => {
  for (const layout of TYPE_LAYOUT_IDS)
    for (const ratio of ["1:1", "4:5", "9:16", "16:9"])
      it(`draws ${layout} at ${ratio}`, async () => {
        const plan = planTypeLayout({
          layout,
          ratio,
          words: WORDS,
          colours: typeColoursFromPalette(["#0b1d3a", "#f5f0e6", "#e8b04a"]),
        });
        if (!plan.fits) return; // never picked; nothing to draw
        if (layout === "side-column" && ratio === "9:16") return;
        const bytes = await composeTypeLayout({ art: await scene(1200, 1200), plan });
        const meta = await sharp(bytes).metadata();
        expect(meta.width).toBe(plan.width);
        expect(meta.height).toBe(plan.height);
        if (plan.badge) {
          // The badge is the brand's accent, drawn by code.
          const { x, y, w } = plan.badge.box;
          const { data } = await sharp(bytes)
            .extract({
              left: Math.round(x + w / 2),
              top: Math.round(y + w * 0.15),
              width: 1,
              height: 1,
            })
            .raw()
            .toBuffer({ resolveWithObject: true });
          expect(Math.abs(data[0] - 0xe8)).toBeLessThan(24);
        }
        if (OUT) {
          mkdirSync(OUT, { recursive: true });
          writeFileSync(join(OUT, `${layout}-${ratio.replace(":", "x")}.jpg`), bytes);
        }
      }, 30_000);

  it("refuses a plan that doesn't hold its words", async () => {
    const plan = planTypeLayout({
      layout: "top-band",
      ratio: "16:9",
      words: { headline: "word ".repeat(60).trim() },
      colours: typeColoursFromPalette([]),
    });
    await expect(composeTypeLayout({ art: await scene(400, 400), plan })).rejects.toThrow();
  });
});
