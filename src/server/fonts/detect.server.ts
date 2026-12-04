import "server-only";
// Site font detection for the Brand DNA scan (Round 10). Reads the pages the
// scan already has, then a bounded number of linked stylesheets and Adobe
// Fonts (Typekit) kits through safeFetch, and ranks families by how they are
// used (pure rules: src/lib/crawl/fonts.ts). Never throws: no fonts is a fact.
import {
  cssImports,
  inlineFontSignals,
  measuredFontSignals,
  parseFontCss,
  rankFonts,
  stylesheetLinks,
  typekitKits,
  type FontSignal,
  type MeasuredFonts,
  type RankedFont,
} from "@/lib/crawl/fonts";
import { fetchPublicText } from "@/server/safe-fetch";

const MAX_SHEETS = 6;
const MAX_IMPORTS = 2;
const SHEET_BYTES = 400_000;
const SHEET_TIMEOUT_MS = 5_000;
const TOTAL_MS = 9_000;

export type DetectedFonts = { ranked: RankedFont[]; sheets: number; kits: string[] };

/** Same site, a subdomain of it, or a known asset CDN; never anything else. */
function worthReading(url: string, base: URL): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const site = base.hostname.replace(/^www\./, "");
    if (host === site || host.endsWith(`.${site}`)) return true;
    return /(cdn\.shopify\.com|squarespace-cdn\.com|static\.wixstatic\.com|website-files\.com|webflow\.com|cloudfront\.net|wp\.com|framerusercontent\.com|cdn\.jsdelivr\.net)$/i.test(
      host,
    );
  } catch {
    return false;
  }
}

export async function detectSiteFonts(args: {
  base: URL;
  /** Pages the scan read, homepage first. */
  htmls: string[];
  /** Fonts a browser measured on the rendered page, when a capture exists. */
  measured?: MeasuredFonts | null;
  fetchText?: typeof fetchPublicText;
}): Promise<DetectedFonts> {
  const fetchText = args.fetchText ?? fetchPublicText;
  const signals: FontSignal[] = [...measuredFontSignals(args.measured)];
  for (const html of args.htmls.slice(0, 4)) signals.push(...inlineFontSignals(html));

  const pages = args.htmls.slice(0, 2).join("\n");
  const sheets = stylesheetLinks(pages, args.base)
    .filter((u) => worthReading(u, args.base))
    .slice(0, MAX_SHEETS);
  const kits = typekitKits(args.htmls.join("\n"));

  const read = async (url: string) =>
    fetchText(url, { timeoutMs: SHEET_TIMEOUT_MS, maxBytes: SHEET_BYTES }).catch(() => "");

  const work = (async () => {
    const texts = await Promise.all(sheets.map(read));
    const imports = texts
      .flatMap((css, i) => (css ? cssImports(css, new URL(sheets[i])) : []))
      .filter((u) => worthReading(u, args.base) && !sheets.includes(u))
      .slice(0, MAX_IMPORTS);
    const more = await Promise.all(imports.map(read));
    for (const css of [...texts, ...more]) if (css) signals.push(...parseFontCss(css));
    const kitCss = await Promise.all(kits.map((id) => read(`https://use.typekit.net/${id}.css`)));
    for (const css of kitCss) if (css) signals.push(...parseFontCss(css, "typekit"));
  })();
  await Promise.race([work.catch(() => {}), new Promise((r) => setTimeout(r, TOTAL_MS))]);
  return { ranked: rankFonts(signals), sheets: sheets.length, kits };
}
