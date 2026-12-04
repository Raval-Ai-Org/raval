// markets.ts — the markets Mellox plans for (Round 10): 61 countries in 14
// groups, how a brand's country is found, and each market's norms.
//
// The country decides which dates the moments calendar shows (moments.ts) and
// the market norms writers follow (modest imagery, weekend, currency and
// number format, local numerals). A person's own "Main market" choice
// (`dna.look.market.country`) always wins; otherwise the country is read from
// what Mellox already has, free: the site's domain, a phone or WhatsApp
// number, an address, then the content language (with a dialect hint).
// Pure and browser-safe. Group ids are stored nowhere yet but treated as ids:
// add, never rename. Group ids match src/lib/studio/sectors/markets.ts.

export type MarketGroupInfo = { id: string; label: string; countries: readonly string[] };

export const MARKET_GROUPS: readonly MarketGroupInfo[] = [
  { id: "north-america", label: "North America", countries: ["US", "CA"] },
  { id: "uk-ireland", label: "UK and Ireland", countries: ["GB", "IE"] },
  {
    id: "western-europe",
    label: "Western Europe",
    countries: ["FR", "DE", "IT", "ES", "PT", "NL", "BE", "CH", "AT"],
  },
  { id: "nordics", label: "Nordics", countries: ["SE", "NO", "DK", "FI"] },
  {
    id: "eastern-europe",
    label: "Central and Eastern Europe",
    countries: ["PL", "CZ", "RO", "HU", "GR", "UA"],
  },
  { id: "turkiye", label: "Türkiye", countries: ["TR"] },
  { id: "gulf", label: "Gulf", countries: ["AE", "SA", "QA", "KW", "BH", "OM"] },
  {
    id: "levant-north-africa",
    label: "Levant and North Africa",
    countries: ["JO", "LB", "EG", "MA"],
  },
  { id: "sub-saharan-africa", label: "Sub-Saharan Africa", countries: ["NG", "KE", "ZA", "GH"] },
  { id: "south-asia", label: "South Asia", countries: ["PK", "IN", "BD", "LK"] },
  {
    id: "southeast-asia",
    label: "Southeast Asia",
    countries: ["ID", "MY", "SG", "PH", "TH", "VN"],
  },
  { id: "east-asia", label: "East Asia", countries: ["CN", "HK", "TW", "KR", "JP"] },
  { id: "oceania", label: "Australia and New Zealand", countries: ["AU", "NZ"] },
  {
    id: "latin-america",
    label: "Latin America",
    countries: ["BR", "MX", "AR", "CO", "CL", "PE"],
  },
];

export const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  IE: "Ireland",
  FR: "France",
  DE: "Germany",
  IT: "Italy",
  ES: "Spain",
  PT: "Portugal",
  NL: "Netherlands",
  BE: "Belgium",
  CH: "Switzerland",
  AT: "Austria",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  PL: "Poland",
  CZ: "Czechia",
  RO: "Romania",
  HU: "Hungary",
  GR: "Greece",
  UA: "Ukraine",
  TR: "Türkiye",
  AE: "United Arab Emirates",
  SA: "Saudi Arabia",
  QA: "Qatar",
  KW: "Kuwait",
  BH: "Bahrain",
  OM: "Oman",
  JO: "Jordan",
  LB: "Lebanon",
  EG: "Egypt",
  MA: "Morocco",
  NG: "Nigeria",
  KE: "Kenya",
  ZA: "South Africa",
  GH: "Ghana",
  PK: "Pakistan",
  IN: "India",
  BD: "Bangladesh",
  LK: "Sri Lanka",
  ID: "Indonesia",
  MY: "Malaysia",
  SG: "Singapore",
  PH: "Philippines",
  TH: "Thailand",
  VN: "Vietnam",
  CN: "China",
  HK: "Hong Kong",
  TW: "Taiwan",
  KR: "South Korea",
  JP: "Japan",
  AU: "Australia",
  NZ: "New Zealand",
  BR: "Brazil",
  MX: "Mexico",
  AR: "Argentina",
  CO: "Colombia",
  CL: "Chile",
  PE: "Peru",
};

/** Every market, in group order. */
export const MARKET_COUNTRIES: readonly string[] = MARKET_GROUPS.flatMap((g) => g.countries);

export function isMarketCountry(code: unknown): code is string {
  return typeof code === "string" && MARKET_COUNTRIES.includes(code.toUpperCase());
}

export function marketGroupFor(country: string | null | undefined): MarketGroupInfo | null {
  const c = (country ?? "").toUpperCase();
  return MARKET_GROUPS.find((g) => g.countries.includes(c)) ?? null;
}

/** Countries of the named groups. */
export function countriesIn(...groups: string[]): string[] {
  return MARKET_GROUPS.filter((g) => groups.includes(g.id)).flatMap((g) => [...g.countries]);
}

const TLD_COUNTRY: Record<string, string> = {
  us: "US",
  ca: "CA",
  uk: "GB",
  ie: "IE",
  fr: "FR",
  de: "DE",
  it: "IT",
  es: "ES",
  pt: "PT",
  nl: "NL",
  be: "BE",
  ch: "CH",
  at: "AT",
  se: "SE",
  no: "NO",
  dk: "DK",
  fi: "FI",
  pl: "PL",
  cz: "CZ",
  ro: "RO",
  hu: "HU",
  gr: "GR",
  ua: "UA",
  tr: "TR",
  ae: "AE",
  sa: "SA",
  qa: "QA",
  kw: "KW",
  bh: "BH",
  om: "OM",
  jo: "JO",
  lb: "LB",
  eg: "EG",
  ma: "MA",
  ng: "NG",
  ke: "KE",
  za: "ZA",
  gh: "GH",
  pk: "PK",
  in: "IN",
  bd: "BD",
  lk: "LK",
  id: "ID",
  my: "MY",
  sg: "SG",
  ph: "PH",
  th: "TH",
  vn: "VN",
  cn: "CN",
  hk: "HK",
  tw: "TW",
  kr: "KR",
  jp: "JP",
  au: "AU",
  nz: "NZ",
  br: "BR",
  mx: "MX",
  ar: "AR",
  co: "CO",
  cl: "CL",
  pe: "PE",
};

/** International calling codes; longest prefix wins. +1 is read as the US. */
const CALLING_CODES: Record<string, string> = {
  "1": "US",
  "44": "GB",
  "353": "IE",
  "33": "FR",
  "49": "DE",
  "39": "IT",
  "34": "ES",
  "351": "PT",
  "31": "NL",
  "32": "BE",
  "41": "CH",
  "43": "AT",
  "46": "SE",
  "47": "NO",
  "45": "DK",
  "358": "FI",
  "48": "PL",
  "420": "CZ",
  "40": "RO",
  "36": "HU",
  "30": "GR",
  "380": "UA",
  "90": "TR",
  "971": "AE",
  "966": "SA",
  "974": "QA",
  "965": "KW",
  "973": "BH",
  "968": "OM",
  "962": "JO",
  "961": "LB",
  "20": "EG",
  "212": "MA",
  "234": "NG",
  "254": "KE",
  "27": "ZA",
  "233": "GH",
  "92": "PK",
  "91": "IN",
  "880": "BD",
  "94": "LK",
  "62": "ID",
  "60": "MY",
  "65": "SG",
  "63": "PH",
  "66": "TH",
  "84": "VN",
  "86": "CN",
  "852": "HK",
  "886": "TW",
  "82": "KR",
  "81": "JP",
  "61": "AU",
  "64": "NZ",
  "55": "BR",
  "52": "MX",
  "54": "AR",
  "57": "CO",
  "56": "CL",
  "51": "PE",
};

/** Words in an address that name a country (country names, common short forms, big cities). */
const ADDRESS_WORDS: [RegExp, string][] = [
  [/\b(united states|usa|u\.s\.a\.?)\b/i, "US"],
  [/\b(canada|toronto|vancouver|montr[eé]al)\b/i, "CA"],
  [/\b(united kingdom|england|scotland|wales|london|manchester)\b/i, "GB"],
  [/\b(ireland|dublin)\b/i, "IE"],
  [/\b(france|paris|lyon)\b/i, "FR"],
  [/\b(germany|deutschland|berlin|m[uü]nchen|munich|hamburg)\b/i, "DE"],
  [/\b(italy|italia|milano|milan|roma|rome)\b/i, "IT"],
  [/\b(spain|españa|espana|madrid|barcelona)\b/i, "ES"],
  [/\b(portugal|lisbon|lisboa|porto)\b/i, "PT"],
  [/\b(netherlands|nederland|amsterdam|rotterdam)\b/i, "NL"],
  [/\b(belgium|belgi[eë]|belgique|brussels|bruxelles|antwerp)\b/i, "BE"],
  [/\b(switzerland|schweiz|suisse|z[uü]rich|geneva|gen[eè]ve)\b/i, "CH"],
  [/\b(austria|[öo]sterreich|wien|vienna)\b/i, "AT"],
  [/\b(sweden|sverige|stockholm)\b/i, "SE"],
  [/\b(norway|norge|oslo)\b/i, "NO"],
  [/\b(denmark|danmark|copenhagen|k[øo]benhavn)\b/i, "DK"],
  [/\b(finland|suomi|helsinki)\b/i, "FI"],
  [/\b(poland|polska|warsaw|warszawa|krak[oó]w)\b/i, "PL"],
  [/\b(czechia|czech republic|prague|praha)\b/i, "CZ"],
  [/\b(romania|rom[aâ]nia|bucharest|bucure[sș]ti)\b/i, "RO"],
  [/\b(hungary|magyarorsz[aá]g|budapest)\b/i, "HU"],
  [/\b(greece|athens|thessaloniki)\b/i, "GR"],
  [/\b(ukraine|kyiv|kiev|lviv)\b/i, "UA"],
  [/\b(turkey|t[uü]rkiye|istanbul|ankara|izmir)\b/i, "TR"],
  [/\b(uae|united arab emirates|dubai|abu dhabi|sharjah|ajman)\b/i, "AE"],
  [/\b(ksa|saudi arabia|riyadh|jeddah|dammam|makkah|mecca|madinah|medina)\b/i, "SA"],
  [/\b(qatar|doha)\b/i, "QA"],
  [/\b(kuwait)\b/i, "KW"],
  [/\b(bahrain|manama)\b/i, "BH"],
  [/\b(oman|muscat)\b/i, "OM"],
  [/\b(jordan|amman)\b/i, "JO"],
  [/\b(lebanon|beirut)\b/i, "LB"],
  [/\b(egypt|cairo|alexandria|giza)\b/i, "EG"],
  [/\b(morocco|maroc|casablanca|rabat|marrakesh|marrakech)\b/i, "MA"],
  [/\b(nigeria|lagos|abuja)\b/i, "NG"],
  [/\b(kenya|nairobi|mombasa)\b/i, "KE"],
  [/\b(south africa|johannesburg|cape town|durban|pretoria)\b/i, "ZA"],
  [/\b(ghana|accra|kumasi)\b/i, "GH"],
  [/\b(pakistan|karachi|lahore|islamabad|rawalpindi|faisalabad)\b/i, "PK"],
  [/\b(india|mumbai|delhi|bengaluru|bangalore|chennai|hyderabad|kolkata|pune)\b/i, "IN"],
  [/\b(bangladesh|dhaka|chittagong)\b/i, "BD"],
  [/\b(sri lanka|colombo)\b/i, "LK"],
  [/\b(indonesia|jakarta|surabaya|bali)\b/i, "ID"],
  [/\b(malaysia|kuala lumpur|penang)\b/i, "MY"],
  [/\b(singapore)\b/i, "SG"],
  [/\b(philippines|manila|cebu|makati)\b/i, "PH"],
  [/\b(thailand|bangkok|chiang mai)\b/i, "TH"],
  [/\b(vietnam|viet nam|hanoi|ho chi minh|saigon)\b/i, "VN"],
  [/\b(china|beijing|shanghai|shenzhen|guangzhou)\b/i, "CN"],
  [/\b(hong kong|kowloon)\b/i, "HK"],
  [/\b(taiwan|taipei)\b/i, "TW"],
  [/\b(south korea|korea|seoul|busan)\b/i, "KR"],
  [/\b(japan|tokyo|osaka|kyoto)\b/i, "JP"],
  [/\b(australia|sydney|melbourne|brisbane|perth)\b/i, "AU"],
  [/\b(new zealand|auckland|wellington)\b/i, "NZ"],
  [/\b(brazil|brasil|s[aã]o paulo|rio de janeiro)\b/i, "BR"],
  [/\b(mexico|m[eé]xico|cdmx|guadalajara|monterrey)\b/i, "MX"],
  [/\b(argentina|buenos aires)\b/i, "AR"],
  [/\b(colombia|bogot[aá]|medell[ií]n)\b/i, "CO"],
  [/\b(chile|santiago de chile)\b/i, "CL"],
  [/\b(peru|per[uú]|lima)\b/i, "PE"],
];

/** Content languages spoken mostly in one market. A dialect in brackets refines it. */
const LANGUAGE_COUNTRY: Record<string, string> = {
  urdu: "PK",
  "roman urdu": "PK",
  hindi: "IN",
  hinglish: "IN",
  marathi: "IN",
  telugu: "IN",
  punjabi: "IN",
  bengali: "BD",
  sinhala: "LK",
  "brazilian portuguese": "BR",
  german: "DE",
  french: "FR",
  italian: "IT",
  dutch: "NL",
  swedish: "SE",
  norwegian: "NO",
  danish: "DK",
  finnish: "FI",
  polish: "PL",
  czech: "CZ",
  romanian: "RO",
  hungarian: "HU",
  greek: "GR",
  ukrainian: "UA",
  turkish: "TR",
  indonesian: "ID",
  malay: "MY",
  filipino: "PH",
  tagalog: "PH",
  vietnamese: "VN",
  thai: "TH",
  "chinese (simplified)": "CN",
  "chinese (traditional)": "TW",
  cantonese: "HK",
  japanese: "JP",
  korean: "KR",
  swahili: "KE",
  afrikaans: "ZA",
};

const DIALECT_COUNTRY: [RegExp, string][] = [
  [/emirati|uae/i, "AE"],
  [/saudi|najdi|hijazi|ksa/i, "SA"],
  [/qatari/i, "QA"],
  [/kuwaiti/i, "KW"],
  [/bahraini/i, "BH"],
  [/omani/i, "OM"],
  [/jordan/i, "JO"],
  [/leban/i, "LB"],
  [/egypt|masri/i, "EG"],
  [/morocc|darija/i, "MA"],
  [/mexic/i, "MX"],
  [/argentin|rioplatense/i, "AR"],
  [/colombia/i, "CO"],
  [/chile/i, "CL"],
  [/peru/i, "PE"],
  [/spain|castilian|europe/i, "ES"],
  [/brazil/i, "BR"],
  [/portugal/i, "PT"],
  [/canad|qu[eé]b/i, "CA"],
  [/belgi/i, "BE"],
  [/swiss/i, "CH"],
  [/austria/i, "AT"],
  [/\bus\b|american/i, "US"],
  [/\buk\b|british/i, "GB"],
  [/irish/i, "IE"],
  [/australia/i, "AU"],
  [/zealand/i, "NZ"],
  [/nigeria|pidgin/i, "NG"],
  [/kenya/i, "KE"],
  [/south africa/i, "ZA"],
  [/ghana/i, "GH"],
  [/singapore|singlish/i, "SG"],
  [/philippin|taglish/i, "PH"],
  [/india/i, "IN"],
  [/pakistan/i, "PK"],
  [/hong kong/i, "HK"],
  [/taiwan/i, "TW"],
];

function fromWebsite(raw: string | null | undefined): string | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  try {
    const host = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`).hostname
      .toLowerCase()
      .replace(/\.$/, "");
    if (!host.includes(".")) return null;
    const tld = host.split(".").pop() ?? "";
    return TLD_COUNTRY[tld] ?? null;
  } catch {
    return null;
  }
}

/**
 * A country from a phone number written internationally ("+971 50…",
 * "00 92 300…") or a WhatsApp link (wa.me/9715…, api.whatsapp.com/send?phone=…).
 * A local number with no country code says nothing.
 */
export function countryOfPhone(raw: string | null | undefined): string | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  let digits: string | null = null;
  const wa = text.match(/(?:wa\.me\/|whatsapp\.com\/send\/?\?(?:[^#]*&)?phone=)\+?(\d{7,15})/i);
  if (wa) digits = wa[1];
  else {
    const intl = text.match(/(?:^|[^\d])(?:\+|00)\s?(\d[\d\s().-]{6,20})/);
    if (intl) digits = intl[1].replace(/\D/g, "");
  }
  if (!digits) return null;
  for (const len of [3, 2, 1]) {
    const hit = CALLING_CODES[digits.slice(0, len)];
    if (hit) return hit;
  }
  return null;
}

/** The country an address names; the last one named wins (addresses end with it). */
export function countryOfAddress(raw: string | null | undefined): string | null {
  const text = (raw ?? "").trim();
  if (!text) return null;
  let best: { at: number; country: string } | null = null;
  for (const [re, country] of ADDRESS_WORDS) {
    const g = new RegExp(re.source, "gi");
    let m: RegExpExecArray | null;
    while ((m = g.exec(text))) {
      if (!best || m.index >= best.at) best = { at: m.index, country };
    }
  }
  return best?.country ?? null;
}

/** A content language spoken mostly in one market, refined by a dialect hint. */
export function countryOfLanguage(raw: string | null | undefined): string | null {
  const lang = (raw ?? "").trim().toLowerCase();
  if (!lang) return null;
  const hint = lang.match(/\(([^)]+)\)/)?.[1] ?? lang.replace(/^\S+\s*/, "");
  if (hint && !(lang in LANGUAGE_COUNTRY)) {
    const dialect = DIALECT_COUNTRY.find(([re]) => re.test(hint));
    if (dialect) return dialect[1];
  }
  return LANGUAGE_COUNTRY[lang] ?? null;
}

export type CountrySignals = {
  /** A person's own "Main market" choice (dna.look.market.country). Always wins. */
  chosen?: string | null;
  website?: string | null;
  /** Phone numbers and WhatsApp links from Brand DNA (socials, contact). */
  phones?: readonly (string | null | undefined)[] | null;
  address?: string | null;
  language?: string | null;
};

/**
 * The brand's country, from what Mellox already has (free), most certain
 * first: the person's choice, the website's country domain (.pk, .co.uk,
 * .com.au…), an international phone or WhatsApp number, an address, then a
 * content language spoken mostly in one country. Null when nothing says;
 * the calendar stays global.
 */
export function countryOf(args: CountrySignals): string | null {
  const chosen = (args.chosen ?? "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(chosen)) return chosen;
  const site = fromWebsite(args.website);
  if (site) return site;
  for (const p of args.phones ?? []) {
    const hit = countryOfPhone(p);
    if (hit) return hit;
  }
  return countryOfAddress(args.address) ?? countryOfLanguage(args.language);
}

/** Phone and WhatsApp strings found anywhere in Brand DNA (socials, contact, whatsapp). */
export function phonesInDna(dna: unknown, limit = 6): string[] {
  const out: string[] = [];
  const walk = (v: unknown, key: string, depth: number) => {
    if (out.length >= limit || depth > 4 || v == null) return;
    if (typeof v === "string") {
      if (/phone|whatsapp|wa|contact|mobile|tel/i.test(key) || /wa\.me|whatsapp\.com/i.test(v))
        out.push(v.slice(0, 200));
      return;
    }
    if (Array.isArray(v)) {
      for (const x of v.slice(0, 20)) walk(x, key, depth + 1);
      return;
    }
    if (typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 60))
        walk(x, k, depth + 1);
    }
  };
  walk(dna, "", 0);
  return out;
}

/** An address-like line from Brand DNA (address, location, headquarters), if any. */
export function addressInDna(dna: unknown): string | null {
  if (!dna || typeof dna !== "object") return null;
  const d = dna as Record<string, unknown>;
  for (const key of ["address", "location", "headquarters", "hq", "city", "country", "region"]) {
    const v = d[key];
    if (typeof v === "string" && v.trim()) return v.slice(0, 300);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Market norms: country defaults a person can change (dna.look.market).

export type Numerals = "western" | "local";

export type MarketNorms = {
  country: string;
  /** People are shown dressed modestly; no alcohol, no romance between strangers. */
  modest: boolean;
  /** Weekend days, 0 = Sunday. */
  weekend: number[];
  /** ISO 4217 currency code. */
  currency: string;
  /** BCP 47 locale for number and date format. */
  locale: string;
  /** Western digits (0-9) or the script's own (Arabic-Indic, Devanagari…). */
  numerals: Numerals;
};

const NORMS: Record<string, Omit<MarketNorms, "country" | "numerals"> & { numerals?: Numerals }> = {
  US: { modest: false, weekend: [6, 0], currency: "USD", locale: "en-US" },
  CA: { modest: false, weekend: [6, 0], currency: "CAD", locale: "en-CA" },
  GB: { modest: false, weekend: [6, 0], currency: "GBP", locale: "en-GB" },
  IE: { modest: false, weekend: [6, 0], currency: "EUR", locale: "en-IE" },
  FR: { modest: false, weekend: [6, 0], currency: "EUR", locale: "fr-FR" },
  DE: { modest: false, weekend: [6, 0], currency: "EUR", locale: "de-DE" },
  IT: { modest: false, weekend: [6, 0], currency: "EUR", locale: "it-IT" },
  ES: { modest: false, weekend: [6, 0], currency: "EUR", locale: "es-ES" },
  PT: { modest: false, weekend: [6, 0], currency: "EUR", locale: "pt-PT" },
  NL: { modest: false, weekend: [6, 0], currency: "EUR", locale: "nl-NL" },
  BE: { modest: false, weekend: [6, 0], currency: "EUR", locale: "nl-BE" },
  CH: { modest: false, weekend: [6, 0], currency: "CHF", locale: "de-CH" },
  AT: { modest: false, weekend: [6, 0], currency: "EUR", locale: "de-AT" },
  SE: { modest: false, weekend: [6, 0], currency: "SEK", locale: "sv-SE" },
  NO: { modest: false, weekend: [6, 0], currency: "NOK", locale: "nb-NO" },
  DK: { modest: false, weekend: [6, 0], currency: "DKK", locale: "da-DK" },
  FI: { modest: false, weekend: [6, 0], currency: "EUR", locale: "fi-FI" },
  PL: { modest: false, weekend: [6, 0], currency: "PLN", locale: "pl-PL" },
  CZ: { modest: false, weekend: [6, 0], currency: "CZK", locale: "cs-CZ" },
  RO: { modest: false, weekend: [6, 0], currency: "RON", locale: "ro-RO" },
  HU: { modest: false, weekend: [6, 0], currency: "HUF", locale: "hu-HU" },
  GR: { modest: false, weekend: [6, 0], currency: "EUR", locale: "el-GR" },
  UA: { modest: false, weekend: [6, 0], currency: "UAH", locale: "uk-UA" },
  TR: { modest: false, weekend: [6, 0], currency: "TRY", locale: "tr-TR" },
  AE: { modest: true, weekend: [6, 0], currency: "AED", locale: "en-AE" },
  SA: { modest: true, weekend: [5, 6], currency: "SAR", locale: "ar-SA", numerals: "local" },
  QA: { modest: true, weekend: [5, 6], currency: "QAR", locale: "ar-QA" },
  KW: { modest: true, weekend: [5, 6], currency: "KWD", locale: "ar-KW" },
  BH: { modest: true, weekend: [5, 6], currency: "BHD", locale: "ar-BH" },
  OM: { modest: true, weekend: [5, 6], currency: "OMR", locale: "ar-OM" },
  JO: { modest: true, weekend: [5, 6], currency: "JOD", locale: "ar-JO" },
  LB: { modest: false, weekend: [6, 0], currency: "USD", locale: "ar-LB" },
  EG: { modest: true, weekend: [5, 6], currency: "EGP", locale: "ar-EG", numerals: "local" },
  MA: { modest: true, weekend: [6, 0], currency: "MAD", locale: "fr-MA" },
  NG: { modest: false, weekend: [6, 0], currency: "NGN", locale: "en-NG" },
  KE: { modest: false, weekend: [6, 0], currency: "KES", locale: "en-KE" },
  ZA: { modest: false, weekend: [6, 0], currency: "ZAR", locale: "en-ZA" },
  GH: { modest: false, weekend: [6, 0], currency: "GHS", locale: "en-GH" },
  PK: { modest: true, weekend: [0], currency: "PKR", locale: "en-PK" },
  IN: { modest: false, weekend: [0], currency: "INR", locale: "en-IN" },
  BD: { modest: true, weekend: [5, 6], currency: "BDT", locale: "bn-BD" },
  LK: { modest: false, weekend: [6, 0], currency: "LKR", locale: "en-LK" },
  ID: { modest: true, weekend: [6, 0], currency: "IDR", locale: "id-ID" },
  MY: { modest: true, weekend: [6, 0], currency: "MYR", locale: "ms-MY" },
  SG: { modest: false, weekend: [6, 0], currency: "SGD", locale: "en-SG" },
  PH: { modest: false, weekend: [6, 0], currency: "PHP", locale: "en-PH" },
  TH: { modest: false, weekend: [6, 0], currency: "THB", locale: "th-TH" },
  VN: { modest: false, weekend: [6, 0], currency: "VND", locale: "vi-VN" },
  CN: { modest: false, weekend: [6, 0], currency: "CNY", locale: "zh-CN" },
  HK: { modest: false, weekend: [6, 0], currency: "HKD", locale: "zh-HK" },
  TW: { modest: false, weekend: [6, 0], currency: "TWD", locale: "zh-TW" },
  KR: { modest: false, weekend: [6, 0], currency: "KRW", locale: "ko-KR" },
  JP: { modest: false, weekend: [6, 0], currency: "JPY", locale: "ja-JP" },
  AU: { modest: false, weekend: [6, 0], currency: "AUD", locale: "en-AU" },
  NZ: { modest: false, weekend: [6, 0], currency: "NZD", locale: "en-NZ" },
  BR: { modest: false, weekend: [6, 0], currency: "BRL", locale: "pt-BR" },
  MX: { modest: false, weekend: [6, 0], currency: "MXN", locale: "es-MX" },
  AR: { modest: false, weekend: [6, 0], currency: "ARS", locale: "es-AR" },
  CO: { modest: false, weekend: [6, 0], currency: "COP", locale: "es-CO" },
  CL: { modest: false, weekend: [6, 0], currency: "CLP", locale: "es-CL" },
  PE: { modest: false, weekend: [6, 0], currency: "PEN", locale: "es-PE" },
};

/** What a person may set on `dna.look.market` (every field optional). */
export type MarketChoice = {
  country?: string;
  modest?: boolean;
  weekend?: number[];
  currency?: string;
  numerals?: Numerals;
};

/** The country's defaults with the person's own choices on top; null for an unknown country. */
export function marketNorms(
  country: string | null | undefined,
  choice: MarketChoice | null | undefined = null,
): MarketNorms | null {
  const c = (country ?? "").toUpperCase();
  const base = NORMS[c];
  if (!base) return null;
  return {
    country: c,
    modest: choice?.modest ?? base.modest,
    weekend: choice?.weekend?.length ? [...choice.weekend] : [...base.weekend],
    currency: choice?.currency?.trim().toUpperCase() || base.currency,
    locale: base.locale,
    numerals: choice?.numerals ?? base.numerals ?? "western",
  };
}

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** A number written the market's way (12,345.5 / 12.345,5 / 1,23,456.5). */
export function formatMarketNumber(n: number, norms: Pick<MarketNorms, "locale">): string {
  try {
    return new Intl.NumberFormat(norms.locale, { maximumFractionDigits: 2 }).format(n);
  } catch {
    return String(n);
  }
}

/**
 * The market norms as a few short lines for a writer (reaches prompts only
 * through lookTextFor, behind the `culture` skill pack).
 */
export function marketNormsLines(norms: MarketNorms): string[] {
  const name = COUNTRY_NAMES[norms.country] ?? norms.country;
  const weekend = norms.weekend.map((d) => DAY[d]).join(" and ");
  return [
    `Main market: ${name}. Weekend is ${weekend}; "this weekend" and posting days follow it.`,
    `Prices in ${norms.currency}, numbers written like ${formatMarketNumber(1234567.5, norms)}${
      norms.numerals === "local" ? ", using the local numerals where the script has them" : ""
    }. Never convert or invent a price.`,
    ...(norms.modest
      ? [
          "Modest imagery: people dressed modestly, no alcohol, no nightlife, no romantic touch between people.",
        ]
      : []),
  ];
}
