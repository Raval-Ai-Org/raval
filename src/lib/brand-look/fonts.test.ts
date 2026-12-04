import { describe, expect, it } from "vitest";
import {
  FONT_CATALOG,
  FONT_SCRIPTS,
  SCRIPT_PAIRS,
  catalogFont,
  describeFont,
  fontKey,
  fontSupports,
  needsScriptPair,
  scriptForLanguage,
  scriptPairFor,
} from "./fonts";
import { CONTENT_LANGUAGES } from "./languages";
import {
  cleanFontFamily,
  isUploadedFontPath,
  sniffFontFormat,
  uploadedFontPath,
  uploadsOf,
} from "./font-uploads";

const WS = "11111111-2222-3333-4444-555555555555";
const OTHER = "99999999-2222-3333-4444-555555555555";
const ID = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

describe("font catalogue", () => {
  it("has unique families and a script list on every face", () => {
    const keys = FONT_CATALOG.map((f) => fontKey(f.family));
    expect(new Set(keys).size).toBe(keys.length);
    for (const font of FONT_CATALOG) {
      expect(font.scripts.length, font.family).toBeGreaterThan(0);
      for (const s of font.scripts) expect(FONT_SCRIPTS).toContain(s);
    }
  });

  it("covers the Round 10 scripts with real pairs", () => {
    for (const [script, pair] of Object.entries(SCRIPT_PAIRS)) {
      expect(catalogFont(pair.heading)?.family, script).toBe(pair.heading);
      expect(catalogFont(pair.body)?.family, script).toBe(pair.body);
      expect(fontSupports(pair.heading, script as never), script).toBe(true);
    }
    for (const family of ["Cairo", "Noto Nastaliq Urdu", "Noto Sans JP", "Kanit", "Mukta"])
      expect(catalogFont(family), family).not.toBeNull();
    expect(FONT_CATALOG.filter((f) => f.category === "display").length).toBeGreaterThan(60);
  });

  it("maps content languages to scripts and pairs", () => {
    expect(scriptForLanguage("Arabic")).toBe("arabic");
    expect(scriptForLanguage("Roman Urdu")).toBe("latin");
    expect(scriptPairFor("Urdu")).toEqual({
      script: "arabic",
      heading: "Vazirmatn",
      body: "Vazirmatn",
    });
    expect(scriptPairFor("English")).toBeNull();
    expect(needsScriptPair("Japanese", "Montserrat")).toBe(true);
    expect(needsScriptPair("Arabic", "Cairo")).toBe(false);
    expect(needsScriptPair("Spanish", "Montserrat")).toBe(false);
    // Every content language maps to a known script.
    for (const l of CONTENT_LANGUAGES) expect(FONT_SCRIPTS).toContain(scriptForLanguage(l.label));
  });

  it("describes type in words, never the font's name", () => {
    expect(describeFont("Anton")).toBe("tall ultra-bold condensed sans");
    expect(describeFont("Gotham")).not.toMatch(/gotham/i);
    expect(describeFont("Fraunces")).not.toMatch(/fraunces/i);
  });
});

describe("font uploads", () => {
  it("reads the format from the bytes", () => {
    const head = (tag: string) =>
      new Uint8Array([...tag].map((c) => c.charCodeAt(0)).concat(Array(12).fill(0)));
    expect(sniffFontFormat(head("wOF2"))).toBe("woff2");
    expect(sniffFontFormat(head("wOFF"))).toBe("woff");
    expect(sniffFontFormat(head("OTTO"))).toBe("otf");
    expect(sniffFontFormat(new Uint8Array([0, 1, 0, 0, ...Array(12).fill(0)]))).toBe("ttf");
    expect(sniffFontFormat(head("<htm"))).toBeNull();
  });

  it("accepts only this workspace's font paths", () => {
    const own = uploadedFontPath(WS, ID, "ttf");
    expect(isUploadedFontPath(own, WS)).toBe(true);
    expect(isUploadedFontPath(`workspace/${WS}/assets/r2/${ID}/font.otf`, WS)).toBe(true);
    expect(isUploadedFontPath(own, OTHER)).toBe(false);
    expect(isUploadedFontPath(`workspace/${WS}/assets/fonts/../x.ttf`, WS)).toBe(false);
    expect(isUploadedFontPath(`workspace/${WS}/assets/${ID}.png`, WS)).toBe(false);
    expect(isUploadedFontPath(`workspace/${WS}/assets/fonts/${ID}.exe`, WS)).toBe(false);
  });

  it("re-checks stored uploads and cleans names", () => {
    const list = uploadsOf(
      [
        {
          id: ID,
          family: "Acme Sans-Bold.ttf",
          path: uploadedFontPath(WS, ID, "ttf"),
          format: "ttf",
        },
        { id: "x", family: "Theirs", path: uploadedFontPath(OTHER, ID, "ttf"), format: "ttf" },
        { id: "y", family: "Mismatch", path: uploadedFontPath(WS, ID, "ttf"), format: "otf" },
      ],
      WS,
    );
    expect(list).toHaveLength(1);
    expect(list[0].family).toBe("Acme Sans");
    expect(cleanFontFamily("<script>Brand</script>.woff2")).toBe("script Brand script");
  });
});
