import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const calls: string[] = [];
vi.mock("@/server/safe-fetch", () => ({
  safeFetch: async (url: string) => {
    calls.push(String(url));
    if (String(url).includes("fonts.googleapis.com"))
      return {
        ok: true,
        status: 200,
        bytes: new Uint8Array(0),
        text: () =>
          `@font-face { font-family: 'Fraunces'; font-weight: 400; src: url(https://fonts.gstatic.com/s/fraunces/a.ttf) format('truetype'); }
           @font-face { font-family: 'Fraunces'; font-weight: 700; src: url(https://fonts.gstatic.com/s/fraunces/b.ttf) format('truetype'); }`,
      };
    return {
      ok: true,
      status: 200,
      bytes: new Uint8Array([0, 1, 0, 0, 9, 9, 9, 9]),
      text: () => "",
    };
  },
}));

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mellox-font-test-"));
  process.env.FONT_CACHE_DIR = dir;
  calls.length = 0;
  vi.resetModules();
});
afterEach(() => {
  delete process.env.FONT_CACHE_DIR;
});

describe("font cache", () => {
  it("fetches Google once, then reads the disk cache", async () => {
    const first = await import("./font-data.server");
    const faces = await first.loadFontFaces(["Fraunces"]);
    expect(faces.map((f) => f.weight).sort()).toEqual([400, 700]);
    expect(calls.filter((c) => c.includes("googleapis"))).toHaveLength(1);
    expect(readdirSync(dir).sort()).toEqual(["fraunces-400.ttf", "fraunces-700.ttf"]);

    vi.resetModules();
    calls.length = 0;
    const second = await import("./font-data.server");
    const again = await second.loadFontFaces(["Fraunces"]);
    expect(again).toHaveLength(2);
    expect(calls).toHaveLength(0);
  });

  it("gives nothing for a family outside the catalogue (no network)", async () => {
    const mod = await import("./font-data.server");
    expect(await mod.loadFontFaces(["Totally Unknown Face"])).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("fontDataFor falls back to the script's own face", async () => {
    const mod = await import("./font-data.server");
    const face = await mod.fontDataFor("Fraunces", 700, "arabic");
    expect(face?.name).toBe("Cairo");
    expect(calls.some((c) => c.includes("family=Cairo"))).toBe(true);
  });

  it("uses an upload for its own name or the catalogue face it was mapped to", async () => {
    const { uploadFor } = await import("./font-data.server");
    const WS = "11111111-2222-3333-4444-555555555555";
    const upload = {
      id: "a",
      family: "Futura Brand",
      path: `workspace/${WS}/assets/fonts/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.ttf`,
      format: "ttf" as const,
    };
    const brand = { uploads: [upload], roles: ["Futura Brand"] };
    expect(uploadFor("Futura Brand", brand)).toBe(upload);
    expect(uploadFor("Outfit", brand)).toBe(upload); // nearestCatalogFont("Futura…") → Outfit
    expect(uploadFor("Outfit", { ...brand, roles: [] })).toBeNull();
    expect(
      uploadFor("Futura Brand", { uploads: [{ ...upload, format: "woff2" }], roles: [] }),
    ).toBeNull();
  });
});
