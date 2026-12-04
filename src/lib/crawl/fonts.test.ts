import { describe, expect, it } from "vitest";
import {
  cssImports,
  firstFamily,
  googleFamilies,
  inlineFontSignals,
  measuredFontSignals,
  parseFontCss,
  pickDetectedFonts,
  rankFonts,
  stylesheetLinks,
  typekitKits,
} from "./fonts";

const base = new URL("https://acme.example/");

describe("font detection", () => {
  it("reads Google Fonts links (css2 and css v1)", () => {
    const html = `<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&amp;family=Inter:wght@400&display=swap" rel="stylesheet">
      <link href="https://fonts.googleapis.com/css?family=Lato|Open+Sans:400,700" rel="stylesheet">`;
    expect(googleFamilies(html)).toEqual(["Playfair Display", "Inter", "Lato", "Open Sans"]);
  });

  it("finds linked stylesheets and @import, never Google or Typekit", () => {
    const html = `<link rel="stylesheet" href="/assets/site.css">
      <link rel="preload stylesheet" href="https://cdn.acme.example/theme.css">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
      <link rel="stylesheet" href="https://use.typekit.net/abc1234.css">
      <style>@import url("/assets/extra.css");</style>`;
    expect(stylesheetLinks(html, base)).toEqual([
      "https://acme.example/assets/site.css",
      "https://cdn.acme.example/theme.css",
      "https://acme.example/assets/extra.css",
    ]);
    expect(cssImports(`@import "fonts.css";`, new URL("https://acme.example/a/site.css"))).toEqual([
      "https://acme.example/a/fonts.css",
    ]);
  });

  it("reads @font-face families with self-hosted files and selector use", () => {
    const css = `
      @font-face { font-family: "Acme Grotesk"; src: url(/fonts/AcmeGrotesk-Bold.woff2) format("woff2"); font-weight: 700; }
      @font-face { font-family: 'FontAwesome'; src: url(fa.woff2); }
      :root { --font-heading: "Acme Grotesk", sans-serif; --font-body: 'Source Serif 4', serif; }
      h1, .hero-title { font-family: var(--font-heading); }
      body { font: 16px/1.5 var(--font-body); }
      .btn { font-family: "Acme Grotesk", Arial; }`;
    const signals = parseFontCss(css);
    const face = signals.find((s) => s.source === "font-face");
    expect(face).toMatchObject({ family: "Acme Grotesk", file: "AcmeGrotesk-Bold.woff2" });
    expect(signals.some((s) => /awesome/i.test(s.family))).toBe(false);
    const ranked = rankFonts(signals);
    expect(ranked[0].family).toBe("Acme Grotesk");
    expect(ranked[0].roles).toContain("heading");
    expect(ranked.map((r) => r.family)).toContain("Source Serif 4");
  });

  it("reads Typekit kit ids and the kit's families", () => {
    const html = `<link rel="stylesheet" href="https://use.typekit.net/xyz9abc.css">
      <script>Typekit.load({ kitId: 'qwe4rty' })</script>`;
    expect(typekitKits(html)).toEqual(["xyz9abc", "qwe4rty"]);
    const kit = `@font-face{font-family:"proxima-nova";src:url("https://use.typekit.net/af/x/l?primer=1") format("woff2");font-weight:700}`;
    expect(parseFontCss(kit, "typekit")[0]).toMatchObject({
      family: "proxima-nova",
      source: "typekit",
    });
  });

  it("drops generic, system, icon and build-tool fallback names", () => {
    expect(firstFamily("-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif")).toBeNull();
    expect(firstFamily("__Inter_a1b2c3, __Inter_Fallback_a1b2c3")).toBe("Inter");
    expect(firstFamily("'Material Icons'")).toBeNull();
    expect(inlineFontSignals(`<p style="font-family: 'Gotham'">x</p>`)[0]).toMatchObject({
      family: "Gotham",
      source: "inline",
    });
  });

  it("measured fonts outrank CSS; the model only breaks ties", () => {
    const signals = [
      ...parseFontCss(`body{font-family:Lato} h1{font-family:Lato}`),
      ...measuredFontSignals({
        headings: [{ family: '"Clash Display", sans-serif' }],
        body: "Satoshi, sans-serif",
      }),
    ];
    const ranked = rankFonts(signals);
    expect(pickDetectedFonts(ranked).slice(0, 2)).toEqual(["Clash Display", "Satoshi"]);
    // Equal scores: the model's order decides; an undetected name is ignored.
    const tie = rankFonts([
      { family: "Alpha", score: 3, role: "heading", source: "css-selector" },
      { family: "Beta", score: 3, role: "heading", source: "css-selector" },
    ]);
    expect(pickDetectedFonts(tie, ["Invented Sans", "Beta"])).toEqual(["Beta", "Alpha"]);
  });
});
