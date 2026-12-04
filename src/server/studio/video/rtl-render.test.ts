import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { wordFaces, wordRow } from "./finish.server";

// Word order measured, not trusted: each word is drawn in its own colour and
// the centre of each colour is found in the pixels. Arabic reads right to
// left, so its first word must sit to the right of its second.
const RED = "#ff0000";
const BLUE = "#0000ff";

async function centres(text: string) {
  const faces = await wordFaces(text, "Montserrat");
  if (!faces) return null;
  const image = new ImageResponse(
    createElement(
      "div",
      {
        style: {
          width: 600,
          height: 200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          fontFamily: faces.family,
          fontSize: 64,
        },
      },
      wordRow(text, faces.rtl, 24, (_w, i) => (i === 0 ? RED : BLUE)),
    ),
    { width: 600, height: 200, fonts: faces.fonts },
  );
  const { data, info } = await sharp(Buffer.from(await image.arrayBuffer()))
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sum = { red: [0, 0], blue: [0, 0] };
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const x = (i / info.channels) % info.width;
    if (r > 180 && g < 80 && b < 80) {
      sum.red[0] += x;
      sum.red[1] += 1;
    }
    if (b > 180 && r < 80 && g < 80) {
      sum.blue[0] += x;
      sum.blue[1] += 1;
    }
  }
  if (!sum.red[1] || !sum.blue[1]) return null;
  return { first: sum.red[0] / sum.red[1], second: sum.blue[0] / sum.blue[1], rtl: faces.rtl };
}

describe("words drawn in reading order", () => {
  it("Latin reads left to right", async () => {
    const c = await centres("Summer sale");
    expect(c).not.toBeNull();
    expect(c!.first).toBeLessThan(c!.second);
  }, 60_000);

  it("Arabic reads right to left (skipped when Vazirmatn can't load)", async () => {
    const faces = await wordFaces("عرض الصيف", undefined);
    if (!faces) return;
    const c = await centres("عرض الصيف");
    expect(c).not.toBeNull();
    expect(c!.rtl).toBe(true);
    expect(c!.first).toBeGreaterThan(c!.second);
  }, 60_000);

  it("scripts it can't draw are left out, never boxes", async () => {
    expect(await wordFaces("新品上市", "Montserrat")).toBeNull();
    expect(await wordFaces("מבצע קיץ", "Montserrat")).toBeNull();
  });
});
