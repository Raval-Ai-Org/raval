// Marketing moments — a deterministic calendar of dates worth planning content
// around. Suggestions use it so Mellox proposes timely work ahead of the date
// instead of on it.
//
// Round 10: a year-round event engine for 61 markets (markets.ts). Every date
// is computed for any year (moment-dates.ts: Hijri, Chinese, Korean and
// Hebrew calendars through Intl, Easter by the Computus, Hindu festivals
// tabled to 2035), and every moment carries a short playbook (tone, fitting
// sectors, what to show, clichés to avoid, formats, hard rules) that reaches
// writers in one line.
//
// With no country known the calendar is the original global list, unchanged.
// A country's own dates only appear once the country is known, and the
// callers pass a country only behind the `culture` skill pack.
// Ids are `<key>-<year>` and keys are stored on plans: add, never rename.
// Pure and browser-safe.
import {
  chineseDates,
  easter,
  hebrewDates,
  hijriDates,
  hinduDate,
  koreanDates,
  lunarNewYear,
  nthWeekday,
  orthodoxEaster,
  plusDays,
  weekdayOnOrAfter,
  ymd,
  zodiacAnimal,
} from "./moment-dates";
import { countriesIn } from "./markets";

export {
  countryOf,
  countryOfAddress,
  countryOfLanguage,
  countryOfPhone,
  MARKET_GROUPS,
} from "./markets";

export type MomentTag = "retail" | "b2b" | "community" | "culture" | "planning" | "global";

export type MarketingMoment = {
  id: string;
  name: string;
  /** ISO date (YYYY-MM-DD) the moment falls on. */
  date: string;
  /** Days ahead content should start going out. */
  leadDays: number;
  tags: MomentTag[];
  /** One line on why it matters for marketing. */
  angle: string;
};

export type MomentTone = "greeting" | "sale" | "celebration" | "awareness" | "reflective";
export type MomentFormat = "image" | "carousel" | "video" | "story" | "social";

/**
 * How a moment is marked well. `sectors` are sector parents
 * (src/lib/studio/sectors/kinds.generated.ts) or "all". Short on purpose: it
 * reaches prompts.
 */
export type MomentPlaybook = {
  tone: MomentTone;
  sectors: "all" | readonly string[];
  visuals: string;
  avoid: string;
  formats: readonly MomentFormat[];
  rules: readonly string[];
};

type Def = {
  key: string;
  name: string;
  on: (year: number) => string[];
  leadDays: number;
  tags: MomentTag[];
  angle: string;
  /** Only these countries; undefined = the global list. */
  countries?: readonly string[];
  /** The name a country knows it by. */
  names?: Record<string, string>;
  play?: Partial<MomentPlaybook>;
};

const fixedOn =
  (m: number, d: number) =>
  (y: number): string[] => [ymd(y, m, d)];
const one = (fn: (y: number) => string) => (y: number) => [fn(y)];
const thanksgiving = (y: number) => nthWeekday(y, 10, 4, 4);
/** Tabled dates win for the years given (the original global list), else computed. */
const tabled =
  (table: Record<number, string>, fn: (y: number) => string[]) =>
  (y: number): string[] =>
    table[y] ? [table[y]] : fn(y);

// ---------------------------------------------------------------------------
// Market sets

const GULF = countriesIn("gulf");
const MUSLIM_CORE = [...GULF, "JO", "LB", "EG", "MA", "TR", "PK", "BD", "ID", "MY"];
const ISLAMIC_HOME = [
  ...MUSLIM_CORE,
  "SG",
  "IN",
  "LK",
  "NG",
  "KE",
  "GH",
  "ZA",
  "GB",
  "IE",
  "FR",
  "DE",
  "NL",
  "BE",
  "AT",
  "CH",
  "SE",
  "NO",
  "DK",
  "US",
  "CA",
  "AU",
  "NZ",
];
const CHRISTIAN = [
  "US",
  "CA",
  "GB",
  "IE",
  "FR",
  "DE",
  "IT",
  "ES",
  "PT",
  "NL",
  "BE",
  "CH",
  "AT",
  "SE",
  "NO",
  "DK",
  "FI",
  "PL",
  "CZ",
  "RO",
  "HU",
  "GR",
  "UA",
  "LB",
  "JO",
  "NG",
  "KE",
  "ZA",
  "GH",
  "PH",
  "AU",
  "NZ",
  "BR",
  "MX",
  "AR",
  "CO",
  "CL",
  "PE",
];
const CHRISTMAS = [...CHRISTIAN, "SG", "MY", "HK", "KR", "JP", "CN", "TW", "VN", "IN", "LK", "ID"];
const WESTERN_EASTER = [...CHRISTIAN.filter((c) => !["GR", "UA", "RO"].includes(c)), "SG", "HK"];
const DIWALI_HOME = [
  "IN",
  "LK",
  "SG",
  "MY",
  "GB",
  "US",
  "CA",
  "AU",
  "NZ",
  "ZA",
  "KE",
  "AE",
  "QA",
  "OM",
  "BH",
  "KW",
];
const DOUBLE_DAYS = ["CN", "SG", "MY", "ID", "PH", "TH", "VN", "HK", "TW", "PK", "BD"];
const LUNAR = ["CN", "SG", "MY", "VN", "HK", "TW", "ID", "PH", "TH"];
const MOTHERS_MAY_2ND = [
  "US",
  "CA",
  "AU",
  "NZ",
  "IN",
  "PK",
  "ZA",
  "BR",
  "DE",
  "JP",
  "PH",
  "SG",
  "MY",
  "IT",
  "CH",
  "AT",
  "BE",
  "NL",
  "DK",
  "FI",
  "TR",
  "GR",
  "CZ",
  "UA",
  "CN",
  "HK",
  "TW",
  "BD",
  "LK",
  "KE",
  "GH",
  "CO",
  "CL",
  "PE",
];

// ---------------------------------------------------------------------------
// Playbooks shared by several moments

const FLAG_RULE =
  "Never alter, crop, recolour or animate the flag; never print it on a product or in a sale graphic.";

const NATIONAL: Partial<MomentPlaybook> = {
  tone: "celebration",
  sectors: "all",
  visuals: "The brand's own people and place in the day's colours; local landmarks only if real.",
  avoid: "A flag pasted on a product, stock fireworks, a generic skyline.",
  formats: ["image", "story", "video"],
  rules: [FLAG_RULE],
};
const NATIONAL_ANGLE =
  "Pride in the place you serve: your own people, customers and the community, never a flag pasted on an ad.";

const SALE: Partial<MomentPlaybook> = {
  tone: "sale",
  sectors: ["ecommerce", "fashion", "beauty", "grocery", "automotive", "local", "travel"],
  visuals: "The real products and the exact offer, set big and clear.",
  avoid: "Fake countdown clocks, 'up to 90%' bursts, a discount the brand never gave.",
  formats: ["image", "carousel", "story"],
  rules: ["Say the offer's real terms; only say it ends when the brand gives an end."],
};

const ISLAMIC_REFLECTIVE: Partial<MomentPlaybook> = {
  tone: "reflective",
  sectors: "all",
  visuals: "Quiet light, lanterns, crescent, prayer beads or calligraphy patterns; modest people.",
  avoid: "Party visuals, music, mascots in prayer, anything that mocks fasting.",
  formats: ["image", "story"],
  rules: ["A greeting, never a sale.", "Never depict the Prophet or any prophet in any form."],
};

// ---------------------------------------------------------------------------
// The original global list (unchanged for 2026-2028; open-ended now).

function globalDefinitions(): Def[] {
  return [
    {
      key: "new-year",
      name: "New Year",
      on: fixedOn(1, 1),
      leadDays: 21,
      tags: ["global", "planning"],
      angle: "Fresh starts, goals, and what changes this year.",
      play: {
        tone: "celebration",
        visuals: "A clean fresh-start scene from the brand's world; the new year's number.",
        avoid: "Generic champagne, clocks at midnight, 'new year new me'.",
        formats: ["image", "carousel", "story"],
      },
    },
    {
      key: "valentines",
      name: "Valentine's Day",
      on: fixedOn(2, 14),
      leadDays: 14,
      tags: ["retail", "culture"],
      angle: "Appreciation — for customers, partners, or the craft itself.",
      play: {
        tone: "celebration",
        sectors: ["ecommerce", "fashion", "beauty", "restaurant", "cafe", "hospitality", "local"],
        visuals: "Gifts, a table for two, the product as a present; warm reds used sparingly.",
        avoid: "Clip-art hearts everywhere, cupids, assuming everyone is in a couple.",
        formats: ["image", "carousel", "story"],
      },
    },
    {
      key: "iwd",
      name: "International Women's Day",
      on: fixedOn(3, 8),
      leadDays: 10,
      tags: ["community", "culture"],
      angle: "Real stories and substance, not a logo swap.",
      play: {
        tone: "awareness",
        visuals: "The real women of the business and what they do.",
        avoid: "Pink logo swaps, flowers-only posts, a discount 'for her'.",
        formats: ["image", "carousel", "video"],
        rules: ["Never turn the day into a sale."],
      },
    },
    {
      key: "ramadan",
      name: "Ramadan begins",
      on: tabled({ 2026: "2026-02-18", 2027: "2027-02-08", 2028: "2028-01-28" }, (y) =>
        hijriDates(y, 9, 1),
      ),
      leadDays: 14,
      tags: ["community", "culture"],
      angle: "Respectful, useful content around changing routines.",
      names: { TR: "Ramazan begins", ID: "Ramadan (Puasa) begins", MY: "Ramadan begins (Puasa)" },
      play: {
        tone: "reflective",
        visuals:
          "Iftar tables after sunset, lanterns (fanous), crescent, dates and water, family; modest dress.",
        avoid:
          "Daytime eating or drinking shown as fun, party music, mosque domes on unrelated products.",
        formats: ["image", "story", "video"],
        rules: [
          "Ramadan is a greeting and a service (opening hours, iftar timing, delivery), not a discount by default.",
          "Food and drink appear only after sunset (iftar or suhoor).",
        ],
      },
    },
    {
      key: "eid-al-fitr",
      name: "Eid al-Fitr",
      on: tabled({ 2026: "2026-03-20", 2027: "2027-03-10", 2028: "2028-02-27" }, (y) =>
        hijriDates(y, 10, 1),
      ),
      leadDays: 10,
      tags: ["community", "retail"],
      angle: "Celebration, gifting, and gratitude.",
      names: {
        MY: "Hari Raya Aidilfitri",
        SG: "Hari Raya Puasa",
        ID: "Idul Fitri (Lebaran)",
        TR: "Ramazan Bayramı",
        PK: "Eid ul-Fitr",
        BD: "Eid ul-Fitr",
      },
      play: {
        tone: "celebration",
        visuals: "New clothes, family visits, sweets, gifting, mehndi; bright and joyful.",
        avoid: "Reusing a Christmas look, alcohol, immodest styling.",
        formats: ["image", "carousel", "story", "video"],
        rules: ["Eid can carry an offer; the greeting comes first on the day itself."],
      },
    },
    {
      key: "easter",
      name: "Easter",
      on: one(easter),
      leadDays: 14,
      tags: ["retail", "culture"],
      angle: "Seasonal offers and spring renewal.",
      play: {
        tone: "celebration",
        visuals: "Spring light, eggs, family meals, the product in a spring scene.",
        avoid: "Cartoon bunnies on serious brands, religious imagery on a sale.",
        formats: ["image", "carousel", "story"],
      },
    },
    {
      key: "earth-day",
      name: "Earth Day",
      on: fixedOn(4, 22),
      leadDays: 10,
      tags: ["community", "global"],
      angle: "Concrete sustainability actions — proof over promises.",
      play: {
        tone: "awareness",
        visuals: "What the brand really does: materials, refills, repairs, numbers it gave.",
        avoid: "Hands holding a globe, leaves on everything, claims with no proof.",
        formats: ["carousel", "image"],
        rules: ["No environmental claim the brand can't prove (no greenwashing)."],
      },
    },
    {
      key: "eid-al-adha",
      name: "Eid al-Adha",
      on: tabled({ 2026: "2026-05-27", 2027: "2027-05-16", 2028: "2028-05-05" }, (y) =>
        hijriDates(y, 12, 10),
      ),
      leadDays: 10,
      tags: ["community", "culture"],
      angle: "Generosity and community.",
      names: {
        MY: "Hari Raya Haji",
        SG: "Hari Raya Haji",
        ID: "Idul Adha",
        TR: "Kurban Bayramı",
        PK: "Eid ul-Adha",
        BD: "Eid ul-Adha",
      },
      play: {
        tone: "celebration",
        visuals: "Family gatherings, sharing food, generosity; calm and warm.",
        avoid: "Graphic animal images, jokes about the sacrifice.",
        formats: ["image", "story", "video"],
        rules: ["The greeting comes first; an offer is fine around it, never on the day's art."],
      },
    },
    {
      key: "mothers-day",
      name: "Mother's Day (US/CA)",
      on: one((y) => nthWeekday(y, 4, 0, 2)),
      leadDays: 18,
      tags: ["retail", "culture"],
      angle: "Gifting guides and thank-you stories.",
    },
    {
      key: "fathers-day",
      name: "Father's Day (US/UK)",
      on: one((y) => nthWeekday(y, 5, 0, 3)),
      leadDays: 18,
      tags: ["retail", "culture"],
      angle: "Gifting and role-model stories.",
    },
    {
      key: "mid-year",
      name: "Mid-year review",
      on: fixedOn(6, 30),
      leadDays: 14,
      tags: ["b2b", "planning"],
      angle: "H1 lessons and what to double down on for H2.",
    },
    {
      key: "back-to-school",
      name: "Back to school",
      on: fixedOn(8, 20),
      leadDays: 25,
      tags: ["retail", "planning"],
      angle: "Routines reset — practical checklists and offers.",
    },
    {
      key: "q4-planning",
      name: "Q4 planning season",
      on: fixedOn(9, 15),
      leadDays: 14,
      tags: ["b2b", "planning"],
      angle: "Year-end goals, budgets, and last-chance wins.",
    },
    {
      key: "halloween",
      name: "Halloween",
      on: fixedOn(10, 31),
      leadDays: 14,
      tags: ["retail", "culture"],
      angle: "Playful, on-brand seasonal creative.",
    },
    {
      key: "diwali",
      name: "Diwali",
      on: (y) => hinduDate("diwali", y),
      leadDays: 14,
      tags: ["community", "retail"],
      angle: "Light, prosperity, and gifting.",
      names: { SG: "Deepavali", MY: "Deepavali", LK: "Deepavali" },
      play: {
        tone: "celebration",
        visuals:
          "Diyas and lamps, rangoli, sweets boxes, family in festive clothes, warm gold light.",
        avoid: "Clip-art diyas, firecracker-heavy scenes, mixing it up with Holi colours.",
        formats: ["image", "carousel", "story", "video"],
        rules: ["Diwali can carry an offer and gift sets; greet on the day."],
      },
    },
    {
      key: "black-friday",
      name: "Black Friday",
      on: one((y) => plusDays(thanksgiving(y), 1)),
      leadDays: 28,
      tags: ["retail"],
      angle: "Offers people plan for — announce early, make terms clear.",
      play: SALE,
    },
    {
      key: "small-business-saturday",
      name: "Small Business Saturday",
      on: one((y) => plusDays(thanksgiving(y), 2)),
      leadDays: 14,
      tags: ["community", "retail"],
      angle: "Local pride and the people behind the business.",
    },
    {
      key: "cyber-monday",
      name: "Cyber Monday",
      on: one((y) => plusDays(thanksgiving(y), 4)),
      leadDays: 21,
      tags: ["retail"],
      angle: "Online-only offers and last-chance urgency.",
      play: SALE,
    },
    {
      key: "giving-tuesday",
      name: "Giving Tuesday",
      on: one((y) => plusDays(thanksgiving(y), 5)),
      leadDays: 14,
      tags: ["community"],
      angle: "Causes you support and how customers can help.",
      play: {
        tone: "awareness",
        rules: ["Never claim a donation or a partnership the brand didn't give."],
      },
    },
    {
      key: "holidays",
      name: "Holiday season",
      on: fixedOn(12, 20),
      leadDays: 25,
      tags: ["retail", "global"],
      angle: "Gift guides, shipping cut-offs, and year-end thanks.",
    },
    {
      key: "year-in-review",
      name: "Year in review",
      on: fixedOn(12, 30),
      leadDays: 14,
      tags: ["b2b", "planning"],
      angle: "What you learned, shipped, and what's next.",
      play: { tone: "reflective" },
    },
    ...[3, 6, 9, 12].map((m): Def => ({
      key: `quarter-end-${m}`,
      name: `Q${m / 3} close`,
      on: (y) => [ymd(y, m + 1, 0)],
      leadDays: 10,
      tags: ["b2b", "planning"],
      angle: "Urgency for decisions buyers want to land this quarter.",
      play: { tone: "sale", sectors: ["saas", "agency", "professional", "finance"] },
    })),
  ];
}

/** Global dates that belong to some markets only; ignored when the country isn't known. */
const HOME_MARKETS: Record<string, readonly string[]> = {
  "mothers-day": MOTHERS_MAY_2ND,
  "fathers-day": ["US", "GB", "CA", "IN", "PK", "ZA", "IE", "PH", "SG", "MY", "FR"],
  halloween: ["US", "CA", "GB", "IE", "AU", "NZ"],
  "small-business-saturday": ["US", "GB"],
  "back-to-school": ["US", "CA", "GB", "IE", "DE", "FR"],
  ramadan: ISLAMIC_HOME,
  "eid-al-fitr": ISLAMIC_HOME,
  "eid-al-adha": ISLAMIC_HOME,
  easter: WESTERN_EASTER,
  diwali: DIWALI_HOME,
};

/** Global dates a market replaces with its own (the Gulf's White Friday). */
const AWAY_MARKETS: Record<string, readonly string[]> = {
  "black-friday": GULF,
  "cyber-monday": GULF,
  "giving-tuesday": GULF,
  holidays: GULF,
};

// ---------------------------------------------------------------------------
// A country's own dates.

const BACK_TO_SCHOOL: Record<string, [number, number]> = {
  IT: [9, 10],
  ES: [9, 8],
  PT: [9, 12],
  NL: [8, 25],
  BE: [9, 1],
  CH: [8, 18],
  AT: [9, 5],
  SE: [8, 19],
  NO: [8, 18],
  DK: [8, 11],
  FI: [8, 12],
  PL: [9, 1],
  CZ: [9, 1],
  RO: [9, 8],
  HU: [9, 1],
  GR: [9, 11],
  UA: [9, 1],
  TR: [9, 8],
  AE: [8, 25],
  SA: [8, 24],
  QA: [8, 25],
  KW: [9, 15],
  BH: [9, 1],
  OM: [8, 31],
  JO: [8, 25],
  LB: [9, 15],
  EG: [9, 25],
  MA: [9, 8],
  NG: [9, 15],
  KE: [1, 6],
  ZA: [1, 14],
  GH: [1, 10],
  PK: [8, 1],
  IN: [6, 10],
  BD: [1, 1],
  LK: [1, 2],
  ID: [7, 14],
  MY: [1, 12],
  SG: [1, 2],
  PH: [6, 16],
  TH: [5, 16],
  VN: [9, 5],
  CN: [9, 1],
  HK: [9, 1],
  TW: [9, 1],
  KR: [3, 2],
  JP: [4, 6],
  AU: [1, 28],
  NZ: [2, 3],
  BR: [2, 2],
  MX: [8, 31],
  AR: [3, 2],
  CO: [1, 26],
  CL: [3, 2],
  PE: [3, 9],
};

/** Mother's Day where it isn't the second Sunday of May (or Mothering Sunday). */
const MOTHERS_LOCAL: Record<string, (y: number) => string> = {
  ...Object.fromEntries(
    ["AE", "SA", "QA", "KW", "BH", "OM", "JO", "LB", "EG"].map((c) => [
      c,
      (y: number) => ymd(y, 3, 21),
    ]),
  ),
  ...Object.fromEntries(
    ["FR", "MA"].map((c) => [
      c,
      (y: number) => {
        const last = nthWeekday(y, 4, 0, -1);
        return last === plusDays(easter(y), 49) ? plusDays(last, 7) : last;
      },
    ]),
  ),
  ...Object.fromEntries(
    ["ES", "PT", "HU", "RO"].map((c) => [c, (y: number) => nthWeekday(y, 4, 0, 1)]),
  ),
  SE: (y) => nthWeekday(y, 4, 0, -1),
  NO: (y) => nthWeekday(y, 1, 0, 2),
  PL: (y) => ymd(y, 5, 26),
  MX: (y) => ymd(y, 5, 10),
  AR: (y) => nthWeekday(y, 9, 0, 3),
  TH: (y) => ymd(y, 8, 12),
  KR: (y) => ymd(y, 5, 8),
  ID: (y) => ymd(y, 12, 22),
};

type Row = [
  countries: string | readonly string[],
  key: string,
  name: string,
  on: (y: number) => string[],
  angle: string,
  tags?: MomentTag[],
  leadDays?: number,
  play?: Partial<MomentPlaybook>,
];

function row([countries, key, name, on, angle, tags, leadDays, play]: Row): Def {
  return {
    key,
    name,
    on,
    leadDays: leadDays ?? 10,
    tags: tags ?? ["culture", "community"],
    angle,
    countries: typeof countries === "string" ? [countries] : countries,
    ...(play ? { play } : {}),
  };
}

const NAT_TAGS: MomentTag[] = ["culture", "community", "retail"];
/** A national day: fixed date, the shared playbook. */
const nat = (
  c: string,
  key: string,
  name: string,
  m: number,
  d: number,
  extra?: Partial<MomentPlaybook>,
): Row => [
  c,
  key,
  name,
  fixedOn(m, d),
  NATIONAL_ANGLE,
  NAT_TAGS,
  12,
  extra ? { ...NATIONAL, ...extra } : NATIONAL,
];

function countryDefinitions(): Def[] {
  const fromEaster = (days: number) => one((y) => plusDays(easter(y), days));
  const rows: Row[] = [
    // --- Existing country dates (Round 9), ids kept.
    nat("PK", "pk-pakistan-day", "Pakistan Day", 3, 23),
    [
      "PK",
      "pk-independence",
      "Independence Day (Pakistan)",
      fixedOn(8, 14),
      NATIONAL_ANGLE,
      NAT_TAGS,
      14,
      NATIONAL,
    ],
    [
      "PK",
      "pk-iqbal-day",
      "Iqbal Day",
      fixedOn(11, 9),
      "Ideas and learning; a line of poetry only if the brand's voice fits it.",
      undefined,
      10,
      { tone: "reflective" },
    ],
    nat("PK", "pk-quaid-day", "Quaid-e-Azam Day", 12, 25),
    nat("IN", "in-republic-day", "Republic Day (India)", 1, 26),
    [
      "IN",
      "in-independence",
      "Independence Day (India)",
      fixedOn(8, 15),
      NATIONAL_ANGLE,
      NAT_TAGS,
      14,
      NATIONAL,
    ],
    [
      "IN",
      "in-gandhi-jayanti",
      "Gandhi Jayanti",
      fixedOn(10, 2),
      "Service, simplicity and doing the right thing; never a sale.",
      undefined,
      10,
      { tone: "reflective", rules: ["Never a sale."] },
    ],
    [
      "AE",
      "ae-national-day",
      "UAE National Day (Eid Al Etihad)",
      fixedOn(12, 2),
      NATIONAL_ANGLE,
      NAT_TAGS,
      14,
      NATIONAL,
    ],
    [
      "SA",
      "sa-founding-day",
      "Saudi Founding Day",
      fixedOn(2, 22),
      "Heritage since 1727: Najdi architecture, traditional dress, coffee and craft; the brand's own place in it.",
      NAT_TAGS,
      12,
      {
        ...NATIONAL,
        visuals:
          "Najdi mud-brick architecture, traditional dress, Saudi coffee, palms, the Founding Day emblem.",
        rules: [
          "The Saudi flag carries the Shahada: never altered, never on a product, never in a sale post, never on anything thrown away.",
          "Founding Day (1727) is not National Day (1932); never mix their names or years.",
        ],
      },
    ],
    [
      "SA",
      "sa-national-day",
      "Saudi National Day",
      fixedOn(9, 23),
      NATIONAL_ANGLE,
      NAT_TAGS,
      14,
      {
        ...NATIONAL,
        visuals:
          "Green and white, the brand's own people and place, Vision 2030 pride without slogans it didn't say.",
        rules: [
          "The Saudi flag carries the Shahada: never altered, never on a product, never in a sale post, never on anything thrown away.",
          "Never show the King or Crown Prince's image without the brand's own rights to it.",
        ],
      },
    ],
    nat("QA", "qa-national-day", "Qatar National Day", 12, 18),
    [
      ["GB", "IE", "NG"],
      "gb-mothering-sunday",
      "Mothering Sunday (UK)",
      fromEaster(-21),
      "Thank-yous and gifts for mums; book early for anything made to order.",
      ["retail", "culture"],
      14,
      {
        tone: "celebration",
        rules: ["Be gentle: some people have lost their mum; no guilt-led selling."],
      },
    ],
    [
      "GB",
      "gb-bonfire-night",
      "Bonfire Night",
      fixedOn(11, 5),
      "Cosy autumn evenings and local events.",
      ["culture", "community"],
      7,
    ],
    [
      ["GB", "AU", "CA", "NZ", "IE", "ZA", "KE", "NG", "GH", "HK"],
      "boxing-day",
      "Boxing Day",
      fixedOn(12, 26),
      "Post-Christmas offers people already expect; clear terms.",
      ["retail"],
      10,
      SALE,
    ],
    nat("FR", "fr-bastille-day", "Fête nationale (14 juillet)", 7, 14),
    nat("DE", "de-unity-day", "Tag der Deutschen Einheit", 10, 3),
    [
      "US",
      "us-independence",
      "Independence Day (US)",
      fixedOn(7, 4),
      NATIONAL_ANGLE,
      NAT_TAGS,
      14,
      NATIONAL,
    ],
    [
      "US",
      "us-memorial-day",
      "Memorial Day (US)",
      one((y) => nthWeekday(y, 4, 1, -1)),
      "Long-weekend offers; remembrance stays respectful.",
      ["retail"],
      10,
    ],
    [
      "US",
      "us-labor-day",
      "Labor Day (US)",
      one((y) => nthWeekday(y, 8, 1, 1)),
      "End of summer and long-weekend plans.",
      ["retail"],
      10,
    ],
    nat("CA", "ca-canada-day", "Canada Day", 7, 1),
    [
      "CA",
      "ca-thanksgiving",
      "Thanksgiving (Canada)",
      one((y) => nthWeekday(y, 9, 1, 2)),
      "Gratitude for customers and the people behind the business.",
      ["culture", "community"],
      12,
      { tone: "greeting" },
    ],
    nat("MX", "mx-independence", "Día de la Independencia", 9, 16),
    [
      "MX",
      "mx-dia-de-muertos",
      "Día de Muertos",
      fixedOn(11, 1),
      "Memory and family, told with care; never a costume or a joke about it.",
      ["culture"],
      14,
      {
        tone: "reflective",
        visuals: "Ofrendas, marigolds (cempasúchil), papel picado, candles, family photos.",
        avoid: "Halloween costumes, skulls as a gimmick, 'Mexican' stereotypes.",
      },
    ],
    [
      "BR",
      "br-dia-dos-namorados",
      "Dia dos Namorados",
      fixedOn(6, 12),
      "Couples and gifting: Brazil's Valentine's Day.",
      ["retail", "culture"],
      14,
    ],
    [
      "BR",
      "br-carnaval",
      "Carnaval",
      fromEaster(-47),
      "Energy, colour and the long weekend; opening hours people need to know.",
      ["culture", "retail"],
      14,
      { tone: "celebration", avoid: "Sexualised costumes, drunkenness." },
    ],
    nat("NG", "ng-independence", "Independence Day (Nigeria)", 10, 1),
    nat("ZA", "za-freedom-day", "Freedom Day", 4, 27),
    [
      "ZA",
      "za-heritage-day",
      "Heritage Day",
      fixedOn(9, 24),
      "Shared heritage and the local braai; real people, never stereotypes.",
    ],
    [
      LUNAR,
      "lunar-new-year",
      "Lunar New Year",
      lunarNewYear,
      "Reunions, red envelopes and gifting; book and ship early.",
      ["culture", "retail"],
      21,
      {
        tone: "celebration",
        sectors: "all",
        visuals:
          "Red and gold, red envelopes, reunion dinners, mandarins, the year's zodiac animal.",
        avoid:
          "The number 4, white-and-black mourning tones, clocks as gifts, the wrong zodiac animal.",
        formats: ["image", "carousel", "story", "video"],
      },
    ],
    [
      DOUBLE_DAYS,
      "singles-day",
      "Singles' Day (11.11)",
      fixedOn(11, 11),
      "The biggest online sale of the year here: plan offers and stock early.",
      ["retail"],
      21,
      SALE,
    ],
    nat("ID", "id-independence", "Hari Kemerdekaan", 8, 17),
    nat("PH", "ph-independence", "Independence Day (Philippines)", 6, 12),
    [
      "AU",
      "au-eofy",
      "End of financial year (Australia)",
      fixedOn(6, 30),
      "EOFY sales and planning for the year ahead.",
      ["retail", "b2b"],
      21,
      SALE,
    ],

    // --- Round 10: religious and cultural dates.
    [
      MUSLIM_CORE,
      "laylat-al-qadr",
      "Laylat al-Qadr",
      (y) => hijriDates(y, 9, 27),
      "The holiest night of Ramadan: a quiet wish, nothing to sell.",
      ["culture", "community"],
      5,
      ISLAMIC_REFLECTIVE,
    ],
    [
      MUSLIM_CORE,
      "islamic-new-year",
      "Islamic New Year (Hijri)",
      (y) => hijriDates(y, 1, 1),
      "A calm new-year greeting in the Hijri calendar.",
      ["culture", "community"],
      7,
      { ...ISLAMIC_REFLECTIVE, tone: "greeting" },
    ],
    [
      MUSLIM_CORE.filter((c) => c !== "SA" && c !== "QA"),
      "mawlid",
      "Mawlid an-Nabi",
      (y) => hijriDates(y, 3, 12),
      "A respectful greeting where it is marked.",
      ["culture", "community"],
      7,
      { ...ISLAMIC_REFLECTIVE, tone: "greeting" },
    ],
    [
      CHRISTMAS,
      "christmas",
      "Christmas",
      fixedOn(12, 25),
      "Gifts, family and the year's warmest season; shipping cut-offs matter.",
      ["retail", "culture"],
      30,
      {
        tone: "celebration",
        sectors: "all",
        visuals: "The product as a gift, real tables and homes, warm light, seasonal greenery.",
        avoid: "Generic Santa clip art, snow where it's summer (AU, NZ, ZA, BR, AR, CL).",
        formats: ["image", "carousel", "story", "video"],
        rules: [
          "In many-faith markets say 'season's greetings' unless the brand celebrates Christmas.",
        ],
      },
    ],
    [
      "EG",
      "coptic-christmas",
      "Coptic Christmas",
      fixedOn(1, 7),
      "A warm greeting to Coptic customers and staff.",
      ["culture", "community"],
      7,
      { tone: "greeting" },
    ],
    [
      ["GR", "UA", "RO"],
      "orthodox-easter",
      "Orthodox Easter",
      one(orthodoxEaster),
      "Family, the Easter table and spring; the biggest holiday of the year here.",
      ["culture", "retail"],
      14,
      { tone: "celebration", visuals: "Red eggs, the Easter table, candles, family." },
    ],
    [
      "EG",
      "sham-el-nessim",
      "Sham El-Nessim",
      one((y) => plusDays(orthodoxEaster(y), 1)),
      "Spring outings, picnics and coloured eggs.",
      ["culture", "community"],
      7,
      { tone: "celebration" },
    ],
    [
      ["US", "CA", "GB", "FR", "AU"],
      "hanukkah",
      "Hanukkah",
      (y) => hebrewDates(y, "Kislev", 25),
      "Eight nights of light: a warm greeting, gifts where the brand fits.",
      ["culture", "community"],
      10,
      {
        tone: "greeting",
        visuals: "A menorah (nine branches), candles, latkes, sufganiyot, blue and silver.",
        avoid: "Treating it as 'Jewish Christmas', a seven-branch candlestick by mistake.",
      },
    ],
    [
      "IN",
      "holi",
      "Holi",
      (y) => hinduDate("holi", y),
      "Colour, play and spring; festive offers people expect.",
      ["culture", "retail"],
      12,
      {
        tone: "celebration",
        visuals: "Gulal colours in the air, friends and family playing, gujiya and thandai.",
        avoid: "Colour thrown at people who don't want it, harassment jokes.",
        formats: ["image", "video", "story"],
      },
    ],
    [
      "IN",
      "navratri",
      "Navratri",
      (y) => hinduDate("navratri", y),
      "Nine nights of garba and the start of the festive buying season.",
      ["culture", "retail"],
      21,
      {
        tone: "celebration",
        visuals: "Garba and dandiya, chaniya choli, the nine colours of the days, lamps.",
        avoid: "Meat or alcohol in the scene, mixing up the goddess's forms.",
      },
    ],
    [
      "IN",
      "dussehra",
      "Dussehra",
      (y) => hinduDate("navratri", y).map((d) => plusDays(d, 9)),
      "Good over evil; a big day for new purchases.",
      ["culture", "retail"],
      10,
      { tone: "celebration" },
    ],
    [
      "IN",
      "onam",
      "Onam",
      (y) => hinduDate("onam", y),
      "Kerala's harvest festival: pookalam, the sadya feast, new clothes.",
      ["culture", "retail"],
      12,
      {
        tone: "celebration",
        visuals: "Pookalam flower carpets, sadya on a banana leaf, kasavu saree, boat races.",
      },
    ],
    [
      ["IN", "LK"],
      "pongal",
      "Pongal / Makar Sankranti",
      fixedOn(1, 14),
      "Harvest thanks: sweet pongal, kolam, kites in the north.",
      ["culture", "community"],
      10,
      { tone: "celebration" },
    ],
    [
      ["IE", "US"],
      "st-patricks",
      "St Patrick's Day",
      fixedOn(3, 17),
      "Irish pride and a good time; green done with taste.",
      ["culture", "retail"],
      10,
      { tone: "celebration", avoid: "Drunk-Irish stereotypes, leprechaun clip art." },
    ],
    [
      "US",
      "us-thanksgiving",
      "Thanksgiving",
      one(thanksgiving),
      "Gratitude for customers and team; the start of the holiday rush.",
      ["culture", "community"],
      14,
      { tone: "greeting", rules: ["Gratitude first; the sale belongs to Black Friday."] },
    ],

    // --- Shopping days by market.
    [
      GULF,
      "white-friday",
      "White Friday / Yellow Friday",
      one((y) => plusDays(thanksgiving(y), 1)),
      "The Gulf's Black Friday: the year's big online sale week.",
      ["retail"],
      28,
      {
        ...SALE,
        rules: [...(SALE.rules ?? []), "Call it White Friday here, never 'Black Friday'."],
      },
    ],
    [
      DOUBLE_DAYS,
      "double-twelve",
      "12.12 sale",
      fixedOn(12, 12),
      "The year-end mega sale on the marketplaces.",
      ["retail"],
      14,
      SALE,
    ],
    [
      "CN",
      "cn-618",
      "618 shopping festival",
      fixedOn(6, 18),
      "Mid-year mega sale on JD and Tmall.",
      ["retail"],
      21,
      SALE,
    ],
    [
      "AE",
      "dubai-shopping-festival",
      "Dubai Shopping Festival begins",
      fixedOn(12, 15),
      "Mid-December to January: offers, raffles and events. Dates are set each year; check this year's.",
      ["retail", "culture"],
      21,
      SALE,
    ],
    [
      "SA",
      "riyadh-season",
      "Riyadh Season begins",
      fixedOn(10, 15),
      "Entertainment season around mid-October; dates are set each year, check this year's.",
      ["culture", "retail"],
      14,
      {
        tone: "celebration",
        sectors: ["restaurant", "cafe", "hospitality", "local", "fashion", "travel"],
      },
    ],
    [
      "MX",
      "mx-buen-fin",
      "El Buen Fin",
      one((y) => plusDays(nthWeekday(y, 10, 1, 3), -3)),
      "Mexico's Black Friday weekend.",
      ["retail"],
      21,
      SALE,
    ],
    [
      ["FR", "BE", "IT", "ES", "PT"],
      "summer-sales",
      "Summer sales (soldes)",
      one((y) => nthWeekday(y, 5, 3, -1)),
      "The official summer sales open around late June; check the legal start date.",
      ["retail"],
      14,
      SALE,
    ],
    [
      ["FR", "BE", "IT", "ES", "PT"],
      "winter-sales",
      "Winter sales (soldes)",
      one((y) => nthWeekday(y, 0, 3, 2)),
      "The official winter sales open in January; check the legal start date.",
      ["retail"],
      14,
      SALE,
    ],
    [
      "PH",
      "ph-ber-months",
      "The 'ber' months begin",
      fixedOn(9, 1),
      "Christmas starts in September here: the longest holiday season.",
      ["retail", "culture"],
      7,
    ],

    // --- East and Southeast Asia.
    [
      ["CN", "HK", "TW", "SG", "MY", "VN"],
      "mid-autumn",
      "Mid-Autumn Festival",
      (y) => chineseDates(y, 8, 15),
      "Mooncakes, lanterns and family reunions; gift boxes sell early.",
      ["culture", "retail"],
      21,
      {
        tone: "celebration",
        visuals: "Mooncakes, lanterns, the full moon, families outdoors, tea.",
        avoid: "Mixing it up with Lunar New Year, the number 4.",
      },
    ],
    [
      ["CN", "TW", "HK"],
      "qixi",
      "Qixi (Chinese Valentine's Day)",
      (y) => chineseDates(y, 7, 7),
      "Couples and gifting on the seventh day of the seventh moon.",
      ["retail", "culture"],
      14,
    ],
    [
      ["CN", "HK", "TW"],
      "dragon-boat",
      "Dragon Boat Festival",
      (y) => chineseDates(y, 5, 5),
      "Zongzi, races and a long weekend.",
      ["culture"],
      10,
      { tone: "greeting" },
    ],
    [
      "CN",
      "cn-golden-week",
      "National Day Golden Week",
      fixedOn(10, 1),
      "A week of travel and spending.",
      ["culture", "retail"],
      14,
      { ...NATIONAL, sectors: ["travel", "hospitality", "ecommerce", "restaurant"] },
    ],
    [
      "KR",
      "kr-seollal",
      "Seollal (Korean New Year)",
      (y) => koreanDates(y, 1, 1).filter((d) => d.slice(5, 7) <= "02"),
      "Family, hanbok and gift sets; ship early.",
      ["culture", "retail"],
      21,
      { tone: "celebration", visuals: "Hanbok, sebae bows, tteokguk, gift sets." },
    ],
    [
      "KR",
      "kr-chuseok",
      "Chuseok",
      (y) => koreanDates(y, 8, 15),
      "Korea's harvest holiday: family visits and gift sets.",
      ["culture", "retail"],
      21,
      { tone: "celebration", visuals: "Songpyeon, hanbok, gift sets, family tables." },
    ],
    [
      ["JP", "KR", "TW"],
      "white-day",
      "White Day",
      fixedOn(3, 14),
      "Return gifts a month after Valentine's.",
      ["retail", "culture"],
      14,
    ],
    [
      "KR",
      "kr-pepero-day",
      "Pepero Day",
      fixedOn(11, 11),
      "Playful gifting of stick snacks; keep it light.",
      ["retail", "culture"],
      10,
      { tone: "celebration", rules: ["Never show another company's product or logo."] },
    ],
    nat("KR", "kr-liberation-day", "Gwangbokjeol (Liberation Day)", 8, 15),
    [
      "KR",
      "kr-hangul-day",
      "Hangul Day",
      fixedOn(10, 9),
      "Pride in the Korean alphabet; typography stories.",
      ["culture"],
      7,
      { tone: "greeting" },
    ],
    [
      "JP",
      "jp-golden-week",
      "Golden Week",
      fixedOn(4, 29),
      "Japan's spring holiday run: travel, family and shopping.",
      ["culture", "retail"],
      21,
      { tone: "celebration", sectors: ["travel", "hospitality", "ecommerce", "restaurant"] },
    ],
    [
      "JP",
      "jp-obon",
      "Obon",
      fixedOn(8, 13),
      "Ancestors and going home; quiet and respectful.",
      ["culture"],
      14,
      { tone: "reflective", rules: ["Not a party sale; travel and opening-hours help fit."] },
    ],
    nat("JP", "jp-foundation-day", "National Foundation Day", 2, 11, { tone: "greeting" }),
    [
      "TH",
      "th-songkran",
      "Songkran",
      fixedOn(4, 13),
      "Thai New Year: water, family and respect for elders.",
      ["culture", "retail"],
      14,
      {
        tone: "celebration",
        visuals: "Water play, flower garlands, pouring water on elders' hands, temples.",
        avoid: "Drunken party scenes, disrespecting monks or the royal family.",
      },
    ],
    nat("TH", "th-national-day", "National Day (Thailand)", 12, 5, {
      rules: [FLAG_RULE, "Never show or joke about the royal family."],
    }),
    nat("VN", "vn-national-day", "National Day (Vietnam)", 9, 2),
    [
      "VN",
      "vn-womens-day",
      "Vietnamese Women's Day",
      fixedOn(10, 20),
      "Flowers and thanks to the women in customers' lives.",
      ["retail", "culture"],
      10,
    ],
    nat("SG", "sg-national-day", "National Day (Singapore)", 8, 9),
    nat("MY", "my-merdeka", "Hari Merdeka", 8, 31),
    nat("MY", "my-malaysia-day", "Malaysia Day", 9, 16),
    nat("TW", "tw-double-ten", "Double Tenth Day", 10, 10),

    // --- South Asia.
    nat("BD", "bd-independence", "Independence Day (Bangladesh)", 3, 26),
    nat("BD", "bd-victory-day", "Victory Day (Bangladesh)", 12, 16),
    [
      "BD",
      "bd-pohela-boishakh",
      "Pohela Boishakh",
      fixedOn(4, 14),
      "Bengali New Year: red and white, mela fairs and new beginnings.",
      ["culture", "retail"],
      14,
      { tone: "celebration" },
    ],
    [
      "BD",
      "bd-language-day",
      "International Mother Language Day",
      fixedOn(2, 21),
      "Shaheed Dibosh: remembrance of the language martyrs; never a sale.",
      ["culture"],
      7,
      { tone: "reflective", rules: ["Never a sale."] },
    ],
    nat("LK", "lk-independence", "Independence Day (Sri Lanka)", 2, 4),
    [
      "LK",
      "lk-avurudu",
      "Sinhala and Tamil New Year",
      fixedOn(4, 14),
      "Aluth Avurudu: auspicious times, kevili sweets and family.",
      ["culture", "retail"],
      14,
      { tone: "celebration" },
    ],

    // --- Middle East and Africa.
    nat("KW", "kw-national-day", "Kuwait National Day", 2, 25),
    nat("BH", "bh-national-day", "Bahrain National Day", 12, 16),
    nat("OM", "om-national-day", "Oman National Day", 11, 20),
    nat("JO", "jo-independence", "Independence Day (Jordan)", 5, 25),
    nat("LB", "lb-independence", "Independence Day (Lebanon)", 11, 22),
    nat("EG", "eg-revolution-day", "Revolution Day (Egypt)", 7, 23),
    nat("MA", "ma-throne-day", "Throne Day (Morocco)", 7, 30, {
      rules: [FLAG_RULE, "Never show the King's image without the rights to it."],
    }),
    nat("MA", "ma-independence", "Independence Day (Morocco)", 11, 18),
    nat("TR", "tr-republic-day", "Cumhuriyet Bayramı (Republic Day)", 10, 29),
    [
      "TR",
      "tr-childrens-day",
      "23 Nisan Children's Day",
      fixedOn(4, 23),
      "National Sovereignty and Children's Day: kids, play and the future.",
      ["culture", "community"],
      10,
      { tone: "celebration" },
    ],
    nat("KE", "ke-madaraka-day", "Madaraka Day", 6, 1),
    nat("KE", "ke-mashujaa-day", "Mashujaa Day", 10, 20),
    nat("KE", "ke-jamhuri-day", "Jamhuri Day", 12, 12),
    nat("GH", "gh-independence", "Independence Day (Ghana)", 3, 6),
    nat("NG", "ng-democracy-day", "Democracy Day (Nigeria)", 6, 12),
    nat("ZA", "za-youth-day", "Youth Day (South Africa)", 6, 16, { tone: "reflective" }),
    nat("ZA", "za-womens-day", "National Women's Day (South Africa)", 8, 9, { tone: "awareness" }),

    // --- Europe.
    nat("IT", "it-republic-day", "Festa della Repubblica", 6, 2),
    [
      "IT",
      "it-ferragosto",
      "Ferragosto",
      fixedOn(8, 15),
      "Peak summer holiday: closures, travel and long lunches.",
      ["culture"],
      10,
      { tone: "celebration" },
    ],
    [
      ["IT", "ES", "MX", "AR", "CO", "PE"],
      "epiphany",
      "Epiphany (Reyes / Befana)",
      fixedOn(1, 6),
      "Día de Reyes and La Befana: gifts and sweets for children.",
      ["culture", "retail"],
      14,
      { tone: "celebration" },
    ],
    nat("ES", "es-national-day", "Fiesta Nacional de España", 10, 12),
    nat("PT", "pt-portugal-day", "Dia de Portugal", 6, 10),
    [
      "NL",
      "nl-kings-day",
      "Koningsdag (King's Day)",
      one((y) => {
        const d = ymd(y, 4, 27);
        return new Date(`${d}T00:00:00Z`).getUTCDay() === 0 ? ymd(y, 4, 26) : d;
      }),
      "Orange everything, street markets and parties.",
      ["culture", "retail"],
      10,
      NATIONAL,
    ],
    [
      ["NL", "BE"],
      "sinterklaas",
      "Sinterklaas",
      fixedOn(12, 5),
      "Gifts and poems for children (pakjesavond).",
      ["culture", "retail"],
      21,
      { tone: "celebration", avoid: "Blackface (Zwarte Piet) imagery." },
    ],
    nat("BE", "be-national-day", "Belgian National Day", 7, 21),
    nat("CH", "ch-national-day", "Swiss National Day", 8, 1),
    nat("AT", "at-national-day", "Nationalfeiertag (Austria)", 10, 26),
    [
      "DE",
      "de-oktoberfest",
      "Oktoberfest begins",
      one((y) => plusDays(nthWeekday(y, 9, 0, 1), -15)),
      "Munich's Wiesn: tradition, Tracht and good cheer.",
      ["culture", "retail"],
      14,
      { tone: "celebration", avoid: "Drunkenness as the joke, costume stereotypes." },
    ],
    nat("SE", "se-national-day", "Sweden's National Day", 6, 6),
    [
      ["SE", "FI"],
      "midsummer",
      "Midsummer",
      one((y) => weekdayOnOrAfter(ymd(y, 6, 19), 5)),
      "The light night: flowers, herring and the summer cottage.",
      ["culture", "retail"],
      14,
      { tone: "celebration" },
    ],
    [
      ["NO", "DK"],
      "sankt-hans",
      "Sankthans",
      fixedOn(6, 23),
      "Midsummer bonfires and long light evenings.",
      ["culture"],
      7,
      { tone: "celebration" },
    ],
    nat("NO", "no-constitution-day", "Syttende mai (Constitution Day)", 5, 17),
    nat("DK", "dk-constitution-day", "Grundlovsdag", 6, 5),
    nat("FI", "fi-independence", "Itsenäisyyspäivä (Independence Day)", 12, 6, {
      tone: "reflective",
    }),
    nat("PL", "pl-independence", "Narodowe Święto Niepodległości", 11, 11),
    nat("CZ", "cz-statehood", "Czech Statehood Day (28 October)", 10, 28),
    nat("RO", "ro-national-day", "Ziua Națională (Great Union Day)", 12, 1),
    [
      "RO",
      "ro-martisor",
      "Mărțișor",
      fixedOn(3, 1),
      "Spring tokens of red and white string; small gifts.",
      ["culture", "retail"],
      10,
      { tone: "celebration" },
    ],
    nat("HU", "hu-st-stephen", "Szent István-nap (State Foundation Day)", 8, 20),
    nat("GR", "gr-independence", "Greek Independence Day", 3, 25),
    nat("UA", "ua-independence", "Independence Day (Ukraine)", 8, 24, {
      rules: [FLAG_RULE, "Wartime: dignified tone; no jokes, no sales riding on the war."],
    }),

    // --- Oceania.
    nat("AU", "au-australia-day", "Australia Day", 1, 26, {
      tone: "greeting",
      rules: [
        FLAG_RULE,
        "The date is contested by many First Nations people: inclusive and respectful, never a sale on the flag.",
      ],
    }),
    nat("NZ", "nz-waitangi-day", "Waitangi Day", 2, 6, {
      tone: "reflective",
      rules: [FLAG_RULE, "Respect te Tiriti and Māori culture; no tā moko or haka as decoration."],
    }),

    // --- Latin America.
    nat("BR", "br-independence", "Dia da Independência", 9, 7),
    [
      "BR",
      "br-festa-junina",
      "Festa Junina",
      fixedOn(6, 24),
      "June festivals: quadrilha, corn food and bonfires.",
      ["culture", "retail"],
      14,
      { tone: "celebration" },
    ],
    [
      "BR",
      "br-dia-dos-pais",
      "Dia dos Pais",
      one((y) => nthWeekday(y, 7, 0, 2)),
      "Brazil's Father's Day: gifting and real dads.",
      ["retail", "culture"],
      18,
    ],
    [
      "BR",
      "br-dia-das-criancas",
      "Dia das Crianças",
      fixedOn(10, 12),
      "Children's Day: toys, play and family.",
      ["retail", "culture"],
      14,
    ],
    nat("AR", "ar-revolution-day", "Día de la Revolución de Mayo", 5, 25),
    nat("AR", "ar-independence", "Día de la Independencia (Argentina)", 7, 9),
    nat("CO", "co-independence", "Día de la Independencia (Colombia)", 7, 20),
    [
      "CO",
      "co-amor-y-amistad",
      "Amor y Amistad",
      one((y) => nthWeekday(y, 8, 6, 3)),
      "Colombia's day of love and friendship: gifting.",
      ["retail", "culture"],
      14,
    ],
    nat("CL", "cl-fiestas-patrias", "Fiestas Patrias (Chile)", 9, 18),
    nat("PE", "pe-fiestas-patrias", "Fiestas Patrias (Peru)", 7, 28),
  ];

  const local: Def[] = [
    ...Object.entries(BACK_TO_SCHOOL).map(([c, [m, d]]): Def => ({
      key: "back-to-school-local",
      name: "Back to school",
      on: fixedOn(m, d),
      leadDays: 30,
      tags: ["retail", "planning"],
      angle: "The new school year here: supplies, routines and practical offers.",
      countries: [c],
    })),
    ...Object.entries(MOTHERS_LOCAL).map(([c, fn]): Def => ({
      key: "mothers-day-local",
      name: "Mother's Day",
      on: one(fn),
      leadDays: 18,
      tags: ["retail", "culture"],
      angle: "Gifting guides and thank-you stories, on this country's own date.",
      countries: [c],
    })),
  ];
  return [...rows.map(row), ...local];
}

// ---------------------------------------------------------------------------
// Playbooks

const DEFAULT_PLAY: MomentPlaybook = {
  tone: "celebration",
  sectors: "all",
  visuals: "The brand's own people, place and products in the moment's setting.",
  avoid: "Stock clip art for the day, a logo swap with nothing to say.",
  formats: ["image", "story"],
  rules: [],
};

const MOTHERS_PLAY: Partial<MomentPlaybook> = {
  tone: "celebration",
  sectors: ["ecommerce", "fashion", "beauty", "restaurant", "cafe", "local", "hospitality"],
  visuals: "Real mums and families, the product as a gift, handwritten notes.",
  avoid: "Mum only in the kitchen, guilt-led selling.",
  formats: ["image", "carousel", "story", "video"],
  rules: ["Be gentle: some people have lost their mum."],
};

const BTS_PLAY: Partial<MomentPlaybook> = {
  tone: "sale",
  sectors: ["ecommerce", "fashion", "education", "grocery", "local"],
  visuals: "Supplies, uniforms, lunch boxes, a calm morning routine.",
  avoid: "Chalkboard clip art, crying kids.",
  formats: ["carousel", "image", "story"],
};

const PLAY_BY_KEY: Record<string, Partial<MomentPlaybook>> = {
  "mothers-day": MOTHERS_PLAY,
  "mothers-day-local": MOTHERS_PLAY,
  "back-to-school": BTS_PLAY,
  "back-to-school-local": BTS_PLAY,
  "fathers-day": { ...MOTHERS_PLAY, rules: ["Be gentle: some people have lost their dad."] },
  halloween: {
    tone: "celebration",
    sectors: ["ecommerce", "fashion", "beauty", "restaurant", "cafe", "local"],
    visuals: "Pumpkins, costumes, autumn evenings, on-brand playfulness.",
    avoid: "Gore, cultural costumes.",
  },
  holidays: { tone: "sale", formats: ["carousel", "image", "story"] },
};

let DEF_CACHE: { global: Def[]; country: Def[] } | null = null;
function defs() {
  DEF_CACHE ??= { global: globalDefinitions(), country: countryDefinitions() };
  return DEF_CACHE;
}

/** The definitions for a country (the original global list when none is known). */
function definitionsFor(country?: string | null): Def[] {
  const { global, country: own } = defs();
  if (!country) return global;
  const c = country.toUpperCase();
  return [
    ...global.filter(
      (d) =>
        (!HOME_MARKETS[d.key] || HOME_MARKETS[d.key].includes(c)) &&
        !AWAY_MARKETS[d.key]?.includes(c),
    ),
    ...own.filter((d) => d.countries?.includes(c)),
  ];
}

function defByKey(key: string): Def | undefined {
  const { global, country } = defs();
  return global.find((d) => d.key === key) ?? country.find((d) => d.key === key);
}

/** The stable key of a moment id ("eid-al-fitr-2027" → "eid-al-fitr"). */
export function momentKey(id: string): string {
  return id.replace(/(-2)?-\d{4}$/, "");
}

/** A moment's playbook, by id or key. `date` names the zodiac animal for Lunar New Year. */
export function momentPlaybook(idOrKey: string, date?: string): MomentPlaybook {
  const key = momentKey(idOrKey);
  const def = defByKey(key);
  const derived: Partial<MomentPlaybook> = def
    ? {
        tone: def.tags.includes("planning")
          ? "reflective"
          : def.tags.includes("retail") && !def.tags.includes("culture")
            ? "sale"
            : "celebration",
      }
    : {};
  const play = { ...DEFAULT_PLAY, ...derived, ...def?.play, ...PLAY_BY_KEY[key] };
  if (key === "lunar-new-year" && date) {
    const year = Number(date.slice(0, 4));
    return { ...play, rules: [...play.rules, `It is the Year of the ${zodiacAnimal(year)}.`] };
  }
  return play;
}

/** Does this moment fit a business of this sector parent? Unknown sector: yes. */
export function momentFitsSector(idOrKey: string, sectorParent?: string | null): boolean {
  const { sectors } = momentPlaybook(idOrKey);
  return sectors === "all" || !sectorParent || sectors.includes(sectorParent);
}

/** One short line a writer gets for a moment (tone, what to show, what to avoid, rules). */
export function momentPlaybookLine(m: Pick<MarketingMoment, "id" | "name" | "date">): string {
  const p = momentPlaybook(m.id, m.date);
  return [
    `${m.name} (${m.date}): ${p.tone}.`,
    `Show: ${p.visuals}`,
    `Avoid: ${p.avoid}`,
    ...p.rules,
  ]
    .join(" ")
    .slice(0, 600);
}

/** Aliases that tie a sector playbook's free-text moments to calendar keys. */
const SECTOR_ALIASES: [RegExp, string[]][] = [
  [/ramadan|ramzan|iftar/i, ["ramadan", "laylat-al-qadr"]],
  [/eid ?(ul|al)?[- ]?fitr|^eid$|\beid\b(?!.*adha)/i, ["eid-al-fitr"]],
  [/adha|bakr|qurban/i, ["eid-al-adha"]],
  [/black friday|white friday|yellow friday/i, ["black-friday", "white-friday", "mx-buen-fin"]],
  [/cyber monday/i, ["cyber-monday"]],
  [/christmas|xmas|holiday season/i, ["christmas", "holidays"]],
  [/new year/i, ["new-year"]],
  [/lunar|chinese new year|seollal|t[eế]t/i, ["lunar-new-year", "kr-seollal"]],
  [/valentine/i, ["valentines", "br-dia-dos-namorados", "qixi", "white-day"]],
  [/mother/i, ["mothers-day", "mothers-day-local", "gb-mothering-sunday"]],
  [/father/i, ["fathers-day", "br-dia-dos-pais"]],
  [/back to school|school (year|start)/i, ["back-to-school", "back-to-school-local"]],
  [/diwali|deepavali/i, ["diwali"]],
  [/holi\b/i, ["holi"]],
  [/navratri|dussehra/i, ["navratri", "dussehra"]],
  [/easter/i, ["easter", "orthodox-easter"]],
  [/halloween/i, ["halloween"]],
  [/11\.11|singles/i, ["singles-day"]],
  [/12\.12/i, ["double-twelve"]],
  [/national day|independence/i, ["*national*"]],
  [/women'?s day/i, ["iwd"]],
  [/earth day|environment/i, ["earth-day"]],
  [/thanksgiving/i, ["us-thanksgiving", "ca-thanksgiving"]],
  [/summer sale|soldes/i, ["summer-sales"]],
  [/mid-?autumn|moon ?cake/i, ["mid-autumn"]],
  [/year end|year-end|fiscal year/i, ["year-in-review", "quarter-end-12", "au-eofy"]],
];

/** Calendar keys named by a sector's own `moments` list (sectors/data.generated.ts). */
export function sectorMomentKeys(names: readonly string[] | null | undefined): string[] {
  const out = new Set<string>();
  for (const n of names ?? []) {
    for (const [re, keys] of SECTOR_ALIASES) if (re.test(n)) keys.forEach((k) => out.add(k));
  }
  return [...out];
}

function keyMatches(key: string, preferred: ReadonlySet<string>): boolean {
  if (preferred.has(key)) return true;
  if (!preferred.has("*national*")) return false;
  const play = defByKey(key)?.play;
  return play === NATIONAL || (play?.rules?.includes(FLAG_RULE) ?? false);
}

function nameFor(def: Def, country?: string | null): string {
  const c = (country ?? "").toUpperCase();
  return (c && def.names?.[c]) || def.name;
}

type Occurrence = { id: string; date: string };
function occurrences(def: Def, year: number): Occurrence[] {
  return def
    .on(year)
    .filter((d) => d.startsWith(`${year}-`))
    .sort()
    .map((date, i) => ({
      id: i === 0 ? `${def.key}-${year}` : `${def.key}-${i + 1}-${year}`,
      date,
    }));
}

function toMoment(def: Def, o: Occurrence, country?: string | null): MarketingMoment {
  return {
    id: o.id,
    name: nameFor(def, country),
    date: o.date,
    leadDays: def.leadDays,
    tags: def.tags,
    angle: def.angle,
  };
}

/** Every country the calendar has its own dates for (ISO 3166-1 alpha-2). */
export function calendarCountries(): string[] {
  return [...new Set(defs().country.flatMap((d) => d.countries ?? []))].sort();
}

/**
 * Moments whose content window is open now: the date is ahead of `today` and
 * within its lead time (plus `extraDays` of planning headroom). `prefer`
 * (keys, e.g. from sectorMomentKeys) puts the brand's own moments first.
 */
export function upcomingMoments(
  today: Date = new Date(),
  opts: {
    extraDays?: number;
    limit?: number;
    tags?: MomentTag[];
    country?: string | null;
    prefer?: readonly string[];
  } = {},
): MarketingMoment[] {
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const extra = opts.extraDays ?? 14;
  const y = today.getUTCFullYear();
  const years = extra > 300 ? [y, y + 1, y + 2] : [y, y + 1];
  const out: MarketingMoment[] = [];
  for (const def of definitionsFor(opts.country)) {
    if (opts.tags?.length && !def.tags.some((tag) => opts.tags!.includes(tag))) continue;
    for (const year of years) {
      for (const o of occurrences(def, year)) {
        const daysAway = Math.round((Date.parse(`${o.date}T00:00:00Z`) - start) / 86_400_000);
        if (daysAway < 0 || daysAway > def.leadDays + extra) continue;
        out.push(toMoment(def, o, opts.country));
      }
    }
  }
  const seen = new Set<string>();
  const sorted = out
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
  if (opts.prefer?.length) {
    const pref = new Set(opts.prefer);
    const mine = sorted.filter((m) => keyMatches(momentKey(m.id), pref));
    const rest = sorted.filter((m) => !keyMatches(momentKey(m.id), pref));
    return [...mine, ...rest].slice(0, opts.limit ?? 6);
  }
  return sorted.slice(0, opts.limit ?? 6);
}

/** Every moment that falls on a day from `from` to `to` (inclusive, YYYY-MM-DD). */
export function momentsBetween(
  from: string,
  to: string,
  country?: string | null,
): MarketingMoment[] {
  const out = new Map<string, MarketingMoment>();
  const y0 = Number(from.slice(0, 4));
  const y1 = Math.min(Number(to.slice(0, 4)), y0 + 20);
  if (!Number.isFinite(y0) || !Number.isFinite(y1)) return [];
  for (const def of definitionsFor(country)) {
    for (let year = y0; year <= y1; year++) {
      for (const o of occurrences(def, year)) {
        if (o.date < from || o.date > to || out.has(o.id)) continue;
        out.set(o.id, toMoment(def, o, country));
      }
    }
  }
  return [...out.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function daysUntil(date: string, today: Date = new Date()): number {
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - start) / 86_400_000);
}

export type ComingUp = MarketingMoment & { days: number; tone: MomentTone };

/**
 * The next few moments worth offering (Coming up chips, Home, chat): from
 * today on, within `withinDays`, fitting the brand's sector, the brand's own
 * sector moments first. Quarter closes and planning dates are left out.
 */
export function comingUp(
  today: Date = new Date(),
  opts: {
    country?: string | null;
    sectorParent?: string | null;
    prefer?: readonly string[];
    count?: number;
    withinDays?: number;
  } = {},
): ComingUp[] {
  const within = opts.withinDays ?? 60;
  const from = new Date(today).toISOString().slice(0, 10);
  const to = plusDays(from, within);
  const pref = new Set(opts.prefer ?? []);
  const list = momentsBetween(from, to, opts.country)
    .filter((m) => !m.tags.includes("planning") || m.tags.includes("retail"))
    .filter((m) => momentFitsSector(m.id, opts.sectorParent))
    .map((m) => ({
      ...m,
      days: daysUntil(m.date, today),
      tone: momentPlaybook(m.id, m.date).tone,
    }));
  const mine = list.filter((m) => keyMatches(momentKey(m.id), pref));
  const rest = list.filter((m) => !keyMatches(momentKey(m.id), pref));
  return [...mine, ...rest].slice(0, opts.count ?? 3).sort((a, b) => a.date.localeCompare(b.date));
}

/** "Eid al-Fitr is today" / "in 1 day" / "in 12 days". */
export function comingUpLabel(m: Pick<ComingUp, "name" | "days">): string {
  if (m.days <= 0) return `${m.name} is today`;
  return `${m.name} in ${m.days} day${m.days === 1 ? "" : "s"}`;
}

/** A brief that offers a moment (never forces it): what Surprise me or a chip prefills. */
export function momentBrief(m: Pick<MarketingMoment, "id" | "name" | "date" | "angle">): string {
  const p = momentPlaybook(m.id, m.date);
  const lead =
    p.tone === "sale"
      ? `A post for ${m.name} (${m.date}) with the brand's real offer, if it has one.`
      : p.tone === "reflective"
        ? `A quiet, respectful ${m.name} (${m.date}) message from the brand; no selling.`
        : p.tone === "awareness"
          ? `A ${m.name} (${m.date}) post with real substance from the brand, not a logo swap.`
          : `A warm ${m.name} (${m.date}) post that ties the day to the brand's own world.`;
  return `${lead} ${m.angle}`.slice(0, 400);
}
