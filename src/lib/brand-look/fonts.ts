// Font catalogue and loading helpers for Brand Kit Styles. Pure and
// browser-safe (the loader functions no-op on the server).

export type FontCategory = "sans" | "serif" | "display" | "mono" | "handwriting";

/**
 * Writing systems a face can set. "arabic" covers Arabic, Persian and Urdu
 * letters; Vietnamese and other Latin diacritics count as "latin".
 */
export const FONT_SCRIPTS = [
  "latin",
  "cyrillic",
  "greek",
  "arabic",
  "hebrew",
  "devanagari",
  "bengali",
  "tamil",
  "thai",
  "japanese",
  "korean",
  "chinese-simplified",
  "chinese-traditional",
] as const;
export type FontScript = (typeof FONT_SCRIPTS)[number];

export type CatalogFont = { family: string; category: FontCategory; scripts: FontScript[] };

const f = (category: FontCategory, families: string[]): CatalogFont[] =>
  families.map((family) => ({ family, category, scripts: scriptsFor(family) }));

/**
 * Scripts beyond Latin, per family (as Google Fonts lists them). A family
 * not named here sets Latin only. Faces without Latin say so ("-latin").
 */
const SCRIPT_SUPPORT: Record<string, Array<FontScript | "-latin">> = {
  // Latin faces that also set Cyrillic and Greek.
  Inter: ["cyrillic", "greek"],
  Roboto: ["cyrillic", "greek"],
  "Open Sans": ["cyrillic", "greek", "hebrew"],
  Montserrat: ["cyrillic"],
  "Noto Sans": ["cyrillic", "greek"],
  "Noto Serif": ["cyrillic", "greek"],
  "PT Sans": ["cyrillic"],
  "PT Serif": ["cyrillic"],
  "IBM Plex Sans": ["cyrillic", "greek"],
  "IBM Plex Mono": ["cyrillic"],
  "Source Sans 3": ["cyrillic", "greek"],
  "Source Serif 4": ["cyrillic", "greek"],
  Manrope: ["cyrillic", "greek"],
  "Fira Code": ["cyrillic", "greek"],
  "JetBrains Mono": ["cyrillic", "greek"],
  "EB Garamond": ["cyrillic", "greek"],
  "Cormorant Garamond": ["cyrillic"],
  Lora: ["cyrillic"],
  Merriweather: ["cyrillic"],
  "Playfair Display": ["cyrillic"],
  Oswald: ["cyrillic"],
  "Exo 2": ["cyrillic"],
  Jost: ["cyrillic"],
  Unbounded: ["cyrillic"],
  "Golos Text": ["cyrillic"],
  Geologica: ["cyrillic", "greek"],
  Onest: ["cyrillic"],
  Literata: ["cyrillic", "greek"],
  "Roboto Slab": ["cyrillic", "greek"],
  "Roboto Mono": ["cyrillic", "greek"],
  Comfortaa: ["cyrillic", "greek"],
  "Russo One": ["cyrillic"],
  "Days One": ["cyrillic"],
  Ubuntu: ["cyrillic", "greek"],
  // Hebrew.
  Rubik: ["cyrillic", "hebrew"],
  Heebo: ["hebrew"],
  Assistant: ["hebrew"],
  "Noto Sans Hebrew": ["hebrew"],
  "Frank Ruhl Libre": ["hebrew"],
  // Arabic, Persian and Urdu.
  Tajawal: ["arabic"],
  Vazirmatn: ["arabic"],
  "Reem Kufi": ["arabic"],
  "Readex Pro": ["arabic"],
  Cairo: ["arabic"],
  Almarai: ["arabic"],
  "IBM Plex Sans Arabic": ["arabic"],
  "Noto Kufi Arabic": ["arabic"],
  "Noto Sans Arabic": ["arabic", "-latin"],
  "Noto Naskh Arabic": ["arabic", "-latin"],
  "Noto Nastaliq Urdu": ["arabic", "-latin"],
  Changa: ["arabic"],
  "El Messiri": ["arabic", "cyrillic"],
  Lalezar: ["arabic"],
  "Aref Ruqaa": ["arabic"],
  // Indic.
  Mukta: ["devanagari"],
  Hind: ["devanagari"],
  "Baloo 2": ["devanagari"],
  "Noto Sans Devanagari": ["devanagari"],
  "Tiro Devanagari Hindi": ["devanagari"],
  "Hind Siliguri": ["bengali"],
  "Noto Sans Bengali": ["bengali", "-latin"],
  "Mukta Malar": ["tamil"],
  "Noto Sans Tamil": ["tamil", "-latin"],
  // Thai.
  Kanit: ["thai"],
  Prompt: ["thai"],
  "Noto Sans Thai": ["thai", "-latin"],
  // CJK (each also sets Latin).
  "Noto Sans JP": ["japanese"],
  "Noto Serif JP": ["japanese"],
  "M PLUS Rounded 1c": ["japanese"],
  "Zen Maru Gothic": ["japanese"],
  "Rampart One": ["japanese"],
  "Dela Gothic One": ["japanese"],
  "Noto Sans KR": ["korean"],
  "Noto Serif KR": ["korean"],
  "Noto Sans SC": ["chinese-simplified"],
  "Noto Sans TC": ["chinese-traditional"],
};

function scriptsFor(family: string): FontScript[] {
  const extra = SCRIPT_SUPPORT[family] ?? [];
  const out: FontScript[] = extra.includes("-latin") ? [] : ["latin"];
  for (const s of extra) if (s !== "-latin") out.push(s);
  return out;
}

/** Curated Google Fonts families. Every entry exists on fonts.google.com. */
export const FONT_CATALOG: readonly CatalogFont[] = [
  ...f("sans", [
    "Inter",
    "Roboto",
    "Open Sans",
    "Lato",
    "Montserrat",
    "Poppins",
    "Nunito",
    "Nunito Sans",
    "Raleway",
    "Work Sans",
    "DM Sans",
    "Manrope",
    "Plus Jakarta Sans",
    "Outfit",
    "Sora",
    "Space Grotesk",
    "Figtree",
    "Onest",
    "Urbanist",
    "Lexend",
    "Rubik",
    "Karla",
    "Mulish",
    "Source Sans 3",
    "IBM Plex Sans",
    "Noto Sans",
    "PT Sans",
    "Barlow",
    "Barlow Condensed",
    "Archivo",
    "Archivo Narrow",
    "Albert Sans",
    "Be Vietnam Pro",
    "Red Hat Display",
    "Red Hat Text",
    "Public Sans",
    "Hanken Grotesk",
    "Schibsted Grotesk",
    "Instrument Sans",
    "Geologica",
    "Epilogue",
    "Kanit",
    "Heebo",
    "Assistant",
    "Cabin",
    "Quicksand",
    "Josefin Sans",
    "Oswald",
    "Exo 2",
    "Titillium Web",
    "Mukta",
    "Hind",
    "Asap",
    "Overpass",
    "Chivo",
    "Jost",
    "Readex Pro",
    "Syne",
    "Golos Text",
    "Bricolage Grotesque",
    "Wix Madefor Display",
    "Afacad",
    "Gantari",
    "Geist",
    // Round 9 type voices (type-voices.ts): add, never remove.
    "Chakra Petch",
    "Rajdhani",
    "Reem Kufi",
    "Tajawal",
    "Vazirmatn",
    // Round 10 scripts (Arabic, Hebrew, Indic, Thai, CJK): add, never remove.
    "Cairo",
    "Almarai",
    "IBM Plex Sans Arabic",
    "Noto Kufi Arabic",
    "Noto Sans Arabic",
    "Changa",
    "Noto Sans Hebrew",
    "Noto Sans JP",
    "Noto Sans KR",
    "Noto Sans SC",
    "Noto Sans TC",
    "M PLUS Rounded 1c",
    "Zen Maru Gothic",
    "Noto Sans Devanagari",
    "Hind Siliguri",
    "Noto Sans Bengali",
    "Mukta Malar",
    "Noto Sans Tamil",
    "Prompt",
    "Noto Sans Thai",
  ]),
  ...f("serif", [
    "Playfair Display",
    "Merriweather",
    "Lora",
    "EB Garamond",
    "Cormorant Garamond",
    "Libre Baskerville",
    "Crimson Pro",
    "Source Serif 4",
    "PT Serif",
    "Noto Serif",
    "IBM Plex Serif",
    "DM Serif Display",
    "DM Serif Text",
    "Fraunces",
    "Newsreader",
    "Instrument Serif",
    "Spectral",
    "Bitter",
    "Zilla Slab",
    "Roboto Slab",
    "Arvo",
    "Libre Caslon Text",
    "Cardo",
    "Old Standard TT",
    "Prata",
    "Young Serif",
    "Gloock",
    "Bodoni Moda",
    "Literata",
    "Petrona",
    "Brygada 1918",
    "Alegreya",
    "Vollkorn",
    "Cormorant",
    "Marcellus",
    "Gelasio",
    "Rufina",
    "Besley",
    // Round 10 scripts: add, never remove.
    "Noto Naskh Arabic",
    "Noto Nastaliq Urdu",
    "Aref Ruqaa",
    "Frank Ruhl Libre",
    "Noto Serif JP",
    "Noto Serif KR",
    "Tiro Devanagari Hindi",
  ]),
  ...f("display", [
    "Bebas Neue",
    "Anton",
    "Archivo Black",
    "Alfa Slab One",
    "Abril Fatface",
    "Righteous",
    "Bungee",
    "Black Ops One",
    "Russo One",
    "Staatliches",
    "Unbounded",
    "Dela Gothic One",
    "Monoton",
    "Rubik Mono One",
    "Big Shoulders Display",
    "Fjalla One",
    "Teko",
    "Passion One",
    "Lilita One",
    "Luckiest Guy",
    "Titan One",
    "Chango",
    "Bowlby One",
    "Ultra",
    "Syncopate",
    "Michroma",
    "Orbitron",
    "Audiowide",
    "Krona One",
    "Climate Crisis",
    "Rammetto One",
    "Shrikhand",
    "Tilt Warp",
    "Gasoek One",
    "Bagel Fat One",
    "Instrument Serif",
    "Fredoka",
    "Baloo 2",
    "Pixelify Sans",
    // Round 10 Latin display faces and Arabic display: add, never remove.
    "League Gothic",
    "Antonio",
    "Six Caps",
    "Saira Extra Condensed",
    "Rozha One",
    "Yeseva One",
    "Poiret One",
    "Limelight",
    "Bungee Shade",
    "Bungee Inline",
    "Sigmar One",
    "Paytone One",
    "Holtwood One SC",
    "Playfair Display SC",
    "Gravitas One",
    "Bowlby One SC",
    "Londrina Solid",
    "Erica One",
    "Days One",
    "Squada One",
    "Major Mono Display",
    "Zen Dots",
    "Kumar One",
    "Rampart One",
    "DynaPuff",
    "El Messiri",
    "Lalezar",
  ]),
  ...f("mono", [
    "JetBrains Mono",
    "Fira Code",
    "IBM Plex Mono",
    "Space Mono",
    "Roboto Mono",
    "DM Mono",
    "Source Code Pro",
    "Inconsolata",
    "Ubuntu Mono",
    "Martian Mono",
    "Geist Mono",
  ]),
  ...f("handwriting", [
    "Caveat",
    "Pacifico",
    "Dancing Script",
    "Satisfy",
    "Great Vibes",
    "Kalam",
    "Patrick Hand",
    "Shadows Into Light",
    "Permanent Marker",
    "Amatic SC",
    "Indie Flower",
    "Sacramento",
    "Homemade Apple",
    "Reenie Beanie",
    "Gochi Hand",
    "Nothing You Could Do",
    "Yellowtail",
    "Allura",
    "Parisienne",
    "Covered By Your Grace",
  ]),
].filter((font, i, all) => all.findIndex((x) => x.family === font.family) === i);

const BY_KEY = new Map(FONT_CATALOG.map((font) => [fontKey(font.family), font]));

export function fontKey(family: string): string {
  return family.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function catalogFont(family: string | null | undefined): CatalogFont | null {
  if (!family) return null;
  return BY_KEY.get(fontKey(family)) ?? null;
}

export const CATEGORY_FALLBACK: Record<FontCategory, string> = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  display: "ui-sans-serif, system-ui, sans-serif",
  mono: "ui-monospace, SFMono-Regular, monospace",
  handwriting: "cursive",
};

/** CSS font-family value with a sensible fallback stack. */
export function fontStack(family: string | null | undefined, category?: FontCategory): string {
  if (!family) return CATEGORY_FALLBACK.sans;
  const cat = category ?? catalogFont(family)?.category ?? guessCategory(family);
  return `'${family.replace(/'/g, "")}', ${CATEGORY_FALLBACK[cat]}`;
}

export function guessCategory(text: string): FontCategory {
  const t = text.toLowerCase();
  if (/mono|code|typewriter/.test(t)) return "mono";
  if (/script|hand|brush|marker|cursive|calligraph/.test(t)) return "handwriting";
  if (
    /serif|garamond|didone|bodoni|slab|roman|times|georgia|baskerville/.test(t) &&
    !/sans/.test(t)
  )
    return "serif";
  if (/display|condensed|poster|heavy|black|stencil|retro|impact/.test(t)) return "display";
  return "sans";
}

/** Default suggestion per category when a guess can't be matched. */
const CATEGORY_DEFAULT: Record<FontCategory, string> = {
  sans: "Inter",
  serif: "Playfair Display",
  display: "Bebas Neue",
  mono: "JetBrains Mono",
  handwriting: "Caveat",
};

/**
 * Map a model's font guess ("a geometric sans like Futura", "Helvetica Neue
 * Bold", "Garamond") to a real catalogue family.
 */
export function nearestCatalogFont(guess: string | null | undefined): CatalogFont {
  const text = (guess ?? "").trim();
  if (!text) return catalogFont(CATEGORY_DEFAULT.sans)!;
  const exact = catalogFont(text);
  if (exact) return exact;
  // A catalogue family named inside the guess, longest name first.
  const key = fontKey(text);
  const named = [...FONT_CATALOG]
    .sort((a, b) => b.family.length - a.family.length)
    .find((font) => key.includes(fontKey(font.family)));
  if (named) return named;
  // Well-known commercial faces → closest free family.
  const LOOKALIKE: Array<[RegExp, string]> = [
    [/helvetica|arial|neue haas|san francisco|sf pro/i, "Inter"],
    [/futura|avenir|century gothic|gotham|circular|product sans|google sans/i, "Outfit"],
    [/proxima|brandon|museo sans/i, "Montserrat"],
    [/garamond|caslon|minion/i, "EB Garamond"],
    [/didot|bodoni|vogue/i, "Bodoni Moda"],
    [/times|georgia|tiempos/i, "Newsreader"],
    [/impact|league gothic|knockout|druk/i, "Anton"],
    [/din|eurostile/i, "Barlow"],
    [/courier|consolas|menlo/i, "IBM Plex Mono"],
    [/brush|signature/i, "Satisfy"],
  ];
  const look = LOOKALIKE.find(([re]) => re.test(text));
  if (look) return catalogFont(look[1])!;
  const category = guessCategory(text);
  return catalogFont(CATEGORY_DEFAULT[category])!;
}

const WEIGHTS = "400;500;600;700;800";

/**
 * Faces Google ships in one weight only. Asking them for 500-800 makes the
 * whole stylesheet request fail, and a browser would fake a bold anyway.
 */
const SINGLE_WEIGHT = new Set(
  [
    "Archivo Black",
    "Anton",
    "Bebas Neue",
    "DM Serif Display",
    "DM Serif Text",
    "Instrument Serif",
    "Bagel Fat One",
    "Marcellus",
    "Young Serif",
    "Alfa Slab One",
    "Abril Fatface",
    "Prata",
    "Gloock",
    "Tiro Devanagari Hindi",
    "Lalezar",
  ].map(fontKey),
);

/** The family ships one weight (request it at 400). */
export function isSingleWeight(family: string | null | undefined): boolean {
  return !!family && SINGLE_WEIGHT.has(fontKey(family));
}

/** Google Fonts CSS2 URL for the given families (catalogue families only). */
export function googleFontHref(families: Array<string | null | undefined>): string | null {
  const known = [
    ...new Set(families.map((x) => catalogFont(x)?.family).filter(Boolean) as string[]),
  ];
  if (!known.length) return null;
  const params = known
    .map((family) => {
      const fam = family.replace(/ /g, "+");
      const cat = catalogFont(family)?.category;
      // Script and some display faces ship one weight; ask for regular only.
      return cat === "handwriting" || cat === "display" || isSingleWeight(family)
        ? `family=${fam}`
        : `family=${fam}:wght@${WEIGHTS}`;
    })
    .join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

const loadedLinks = new Set<string>();

/** Inject the Google Fonts stylesheet for these families once (browser only). */
export function ensureGoogleFonts(families: Array<string | null | undefined>): void {
  if (typeof document === "undefined") return;
  const missing = families.filter((x) => {
    const fam = catalogFont(x)?.family;
    return fam && !loadedLinks.has(fam);
  });
  const href = googleFontHref(missing);
  if (!href) return;
  missing.forEach((x) => loadedLinks.add(catalogFont(x)!.family));
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.melloxFonts = "1";
  document.head.appendChild(link);
}

const loadedFaces = new Map<string, Promise<boolean>>();

/** Register an uploaded font file under `family` (browser only). */
export function loadFontFile(family: string, url: string): Promise<boolean> {
  if (typeof document === "undefined" || typeof FontFace === "undefined")
    return Promise.resolve(false);
  const key = `${family}|${url}`;
  const hit = loadedFaces.get(key);
  if (hit) return hit;
  const p = new FontFace(family, `url(${JSON.stringify(url)})`)
    .load()
    .then((face) => {
      document.fonts.add(face);
      return true;
    })
    .catch(() => false);
  loadedFaces.set(key, p);
  return p;
}

/** Ensure a family is ready to draw on a canvas (waits for the load). */
export async function fontReady(family: string | null | undefined, weight = 700): Promise<boolean> {
  if (!family || typeof document === "undefined" || !document.fonts) return false;
  ensureGoogleFonts([family]);
  try {
    const faces = await document.fonts.load(`${weight} 32px '${family.replace(/'/g, "")}'`);
    return faces.length > 0;
  } catch {
    return false;
  }
}

/* ── Scripts (Round 10) ──────────────────────────────────────────────────── */

/** The face sets this script (catalogue families only; unknown faces: Latin). */
export function fontSupports(family: string | null | undefined, script: FontScript): boolean {
  const known = catalogFont(family);
  if (!known) return script === "latin";
  return known.scripts.includes(script);
}

/** Catalogue faces that set this script, in catalogue order. */
export function fontsForScript(script: FontScript): CatalogFont[] {
  return FONT_CATALOG.filter((font) => font.scripts.includes(script));
}

/** Content language (the stored English label) → the script it is written in. */
const LANGUAGE_SCRIPT: Record<string, FontScript> = {
  Arabic: "arabic",
  Persian: "arabic",
  Urdu: "arabic",
  Hebrew: "hebrew",
  Hindi: "devanagari",
  Marathi: "devanagari",
  Bengali: "bengali",
  Tamil: "tamil",
  Thai: "thai",
  Japanese: "japanese",
  Korean: "korean",
  "Chinese (Simplified)": "chinese-simplified",
  "Chinese (Traditional)": "chinese-traditional",
  Russian: "cyrillic",
  Ukrainian: "cyrillic",
  Greek: "greek",
};

/** The script a content language is written in ("latin" for unknown labels). */
export function scriptForLanguage(language: string | null | undefined): FontScript {
  return LANGUAGE_SCRIPT[(language ?? "").trim()] ?? "latin";
}

export const SCRIPT_LABELS: Record<FontScript, string> = {
  latin: "Latin",
  cyrillic: "Cyrillic",
  greek: "Greek",
  arabic: "Arabic script",
  hebrew: "Hebrew",
  devanagari: "Devanagari",
  bengali: "Bengali",
  tamil: "Tamil",
  thai: "Thai",
  japanese: "Japanese",
  korean: "Korean",
  "chinese-simplified": "Simplified Chinese",
  "chinese-traditional": "Traditional Chinese",
};

/**
 * The default headline / text pair per script (both in the catalogue). Urdu
 * and Persian get Vazirmatn: it is the face code draws joined letters with
 * (Tajawal breaks Urdu letters, type-voices skill).
 */
export const SCRIPT_PAIRS: Record<FontScript, { heading: string; body: string }> = {
  latin: { heading: "Montserrat", body: "Inter" },
  cyrillic: { heading: "Montserrat", body: "Inter" },
  greek: { heading: "Manrope", body: "Inter" },
  arabic: { heading: "Cairo", body: "Tajawal" },
  hebrew: { heading: "Heebo", body: "Rubik" },
  devanagari: { heading: "Mukta", body: "Hind" },
  bengali: { heading: "Hind Siliguri", body: "Noto Sans Bengali" },
  tamil: { heading: "Mukta Malar", body: "Noto Sans Tamil" },
  thai: { heading: "Kanit", body: "Prompt" },
  japanese: { heading: "Noto Sans JP", body: "Noto Sans JP" },
  korean: { heading: "Noto Sans KR", body: "Noto Sans KR" },
  "chinese-simplified": { heading: "Noto Sans SC", body: "Noto Sans SC" },
  "chinese-traditional": { heading: "Noto Sans TC", body: "Noto Sans TC" },
};

const LANGUAGE_PAIRS: Record<string, { heading: string; body: string }> = {
  Urdu: { heading: "Vazirmatn", body: "Vazirmatn" },
  Persian: { heading: "Vazirmatn", body: "Vazirmatn" },
};

/** The default script pair for a content language (null for Latin-script languages). */
export function scriptPairFor(
  language: string | null | undefined,
): { script: FontScript; heading: string; body: string } | null {
  const script = scriptForLanguage(language);
  if (script === "latin") return null;
  const pair = LANGUAGE_PAIRS[(language ?? "").trim()] ?? SCRIPT_PAIRS[script];
  return { script, ...pair };
}

/**
 * The brand needs a second (script) pair: its content language is written in
 * a script its Latin headline face can't set.
 */
export function needsScriptPair(
  language: string | null | undefined,
  latinHeading?: string | null,
): boolean {
  const script = scriptForLanguage(language);
  if (script === "latin") return false;
  return !latinHeading || !fontSupports(latinHeading, script);
}

/* ── Type in words (image prompts never name a font) ─────────────────────── */

/** How well-known faces look, in words an image model can draw. */
const FONT_WORDS: Record<string, string> = {
  inter: "neutral grotesque sans, even strokes",
  roboto: "neutral grotesque sans, even strokes",
  montserrat: "geometric sans with wide round letters",
  poppins: "geometric sans with perfectly round bowls",
  outfit: "clean geometric sans, rounded forms",
  manrope: "modern geometric sans, open shapes",
  dmsans: "low-contrast geometric sans, friendly",
  spacegrotesk: "quirky technical grotesk with squarish curves",
  bricolagegrotesque: "characterful grotesque with ink-trap quirks",
  archivoblack: "very heavy wide grotesque sans",
  anton: "tall ultra-bold condensed sans",
  bebasneue: "tall clean condensed capitals",
  leaguegothic: "tall narrow condensed gothic capitals",
  oswald: "condensed gothic sans",
  playfairdisplay: "high-contrast display serif with sharp wedges",
  bodonimoda: "high-contrast fashion serif, hairline strokes",
  fraunces: "soft chunky display serif with gentle curves",
  dmserifdisplay: "bold display serif with ball terminals",
  cormorantgaramond: "graceful old-style serif, long ascenders",
  ebgaramond: "classic old-style book serif",
  librebaskerville: "traditional book serif, moderate contrast",
  instrumentserif: "refined narrow serif, light and tall",
  unbounded: "wide extended geometric sans, loud",
  fredoka: "rounded bubbly sans, soft terminals",
  pacifico: "loopy retro brush script",
  caveat: "casual handwritten marker",
  cairo: "modern geometric Kufi-style Arabic with clean Latin",
  tajawal: "light modern Arabic sans",
  almarai: "clean contemporary Arabic sans",
  vazirmatn: "clear modern Naskh-style sans for Arabic letters",
  reemkufi: "geometric square Kufic Arabic",
  elmessiri: "elegant Naskh-inspired Arabic display",
  lalezar: "fat heavy Arabic display lettering",
  arefruqaa: "hand-lettered Ruqaa calligraphy",
  notonastaliqurdu: "flowing Nastaliq calligraphic Urdu",
  heebo: "clean modern Hebrew sans",
  mukta: "open friendly Devanagari sans",
  tirodevanagarihindi: "classic Devanagari book serif",
  kanit: "squarish modern Thai sans, loopless",
  prompt: "geometric loopless Thai sans",
  notosansjp: "clean Japanese gothic, even strokes",
  zenmarugothic: "soft rounded Japanese gothic",
  mplusrounded1c: "rounded friendly Japanese gothic",
  notosanskr: "clean Korean gothic, even strokes",
  notosanssc: "clean Chinese hei sans, even strokes",
  notosanstc: "clean Chinese hei sans, even strokes",
};

const CATEGORY_WORDS: Record<FontCategory, string> = {
  sans: "clean sans-serif",
  serif: "classic serif",
  display: "bold display lettering",
  mono: "evenly spaced code-style letters",
  handwriting: "hand-lettered script",
};

/**
 * A face described in words ("tall ultra-bold condensed sans"), never its
 * name: image models draw named fonts badly. Unknown faces are described by
 * their guessed category.
 */
export function describeFont(family: string | null | undefined): string {
  if (!family?.trim()) return CATEGORY_WORDS.sans;
  const words = FONT_WORDS[fontKey(family)];
  if (words) return words;
  const cat = catalogFont(family)?.category ?? guessCategory(family);
  return CATEGORY_WORDS[cat];
}
