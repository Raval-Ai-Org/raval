import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { judgeShot } = await import("./site-shots.server");

const page = (svg: string, w = 720) =>
  sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="540">${svg}</svg>`),
  )
    .flatten({ background: "#fff" })
    .jpeg()
    .toBuffer();

describe("judgeShot", () => {
  it("refuses an error message on an empty page", async () => {
    const denied = await page(
      `<rect x="4" y="6" width="110" height="8"/><rect x="4" y="24" width="260" height="5"/>`,
    );
    expect(await judgeShot(denied)).toBe("blank");
  });
  it("keeps a page with something on it", async () => {
    const site = await page(
      `<rect width="720" height="60" fill="#123"/><rect y="200" width="400" height="340" fill="#c33"/>`,
    );
    expect(await judgeShot(site)).toBe("ready");
  });
  it("waits while the service still sends its small stand-in", async () => {
    expect(await judgeShot(await page("", 400))).toBeNull();
  });
});
