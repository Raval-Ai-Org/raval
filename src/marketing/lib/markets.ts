// The pages at /markets (one per target country). Languages are ones Mox writes in (./languages); weekends and
// currencies match the app's market norms; the holidays are the well-known public and shopping dates of each country.
// The advice per business type comes from the sector research (../data/industries.generated.ts).
import { INDUSTRIES } from "../data/industries.generated";

export type Market = {
  slug: string;
  name: string;
  /** "in the United States" */
  in: string;
  flag: string;
  /** Research region in the sector playbooks; none means there is no regional research to show. */
  region?: string;
  languages: string[];
  currency: string;
  weekend: string;
  moments: { name: string; when: string }[];
  note: string;
};

export const MARKETS: Market[] = [
  {
    slug: "united-states",
    name: "United States",
    in: "in the United States",
    flag: "US",
    region: "north-america",
    languages: ["English", "Spanish"],
    currency: "US dollar (USD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Valentine's Day", when: "14 February" },
      { name: "Mother's Day", when: "second Sunday of May" },
      { name: "Independence Day", when: "4 July" },
      { name: "Thanksgiving", when: "fourth Thursday of November" },
      { name: "Black Friday and Cyber Monday", when: "end of November" },
    ],
    note: "Local search and reviews decide a lot: say your city and neighbourhood, show your licence where your trade has one, and keep prices clear.",
  },
  {
    slug: "canada",
    name: "Canada",
    in: "in Canada",
    flag: "CA",
    region: "north-america",
    languages: ["English", "French"],
    currency: "Canadian dollar (CAD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Victoria Day weekend", when: "late May" },
      { name: "Canada Day", when: "1 July" },
      { name: "Thanksgiving", when: "second Monday of October" },
      { name: "Black Friday", when: "end of November" },
      { name: "Boxing Day", when: "26 December" },
    ],
    note: "Quebec customers expect French first. Mellox can write each post in French or English to suit the audience.",
  },
  {
    slug: "united-kingdom",
    name: "United Kingdom",
    in: "in the United Kingdom",
    flag: "GB",
    region: "uk-ireland",
    languages: ["English"],
    currency: "Pound sterling (GBP)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Mothering Sunday", when: "March or early April" },
      { name: "Easter bank holidays", when: "March or April" },
      { name: "Summer bank holiday", when: "late August" },
      { name: "Bonfire Night", when: "5 November" },
      { name: "Christmas and Boxing Day", when: "December" },
    ],
    note: "Understatement works better than hype. Advertising must be truthful and clearly marked, as the Advertising Standards Authority expects.",
  },
  {
    slug: "australia",
    name: "Australia",
    in: "in Australia",
    flag: "AU",
    languages: ["English"],
    currency: "Australian dollar (AUD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Australia Day", when: "26 January" },
      { name: "Mother's Day", when: "second Sunday of May" },
      { name: "End of financial year sales", when: "June" },
      { name: "Melbourne Cup", when: "first Tuesday of November" },
      { name: "Christmas in summer", when: "December" },
    ],
    note: "Seasons run the other way round from the north: plan summer offers for December to February.",
  },
  {
    slug: "germany",
    name: "Germany",
    in: "in Germany",
    flag: "DE",
    region: "western-europe",
    languages: ["German"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Easter", when: "March or April" },
      { name: "Mother's Day", when: "second Sunday of May" },
      { name: "Oktoberfest season", when: "late September" },
      { name: "Advent and Christmas markets", when: "December" },
    ],
    note: "Buyers value detail, facts and privacy. Write in German and show what a price includes.",
  },
  {
    slug: "italy",
    name: "Italy",
    in: "in Italy",
    flag: "IT",
    region: "western-europe",
    languages: ["Italian"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Epiphany", when: "6 January" },
      { name: "Easter", when: "March or April" },
      { name: "Ferragosto", when: "15 August" },
      { name: "Christmas season", when: "December" },
    ],
    note: "Show the craft, the people and the place. August closures and holidays are worth announcing in good time.",
  },
  {
    slug: "france",
    name: "France",
    in: "in France",
    flag: "FR",
    region: "western-europe",
    languages: ["French"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Winter and summer sales (les soldes)", when: "January and June" },
      { name: "Bastille Day", when: "14 July" },
      { name: "La rentrée", when: "early September" },
      { name: "Christmas season", when: "December" },
    ],
    note: "Write natural French, not translated English. Sales periods are regulated, so name them correctly.",
  },
  {
    slug: "saudi-arabia",
    name: "Saudi Arabia",
    in: "in Saudi Arabia",
    flag: "SA",
    region: "gulf",
    languages: ["Arabic", "English"],
    currency: "Saudi riyal (SAR)",
    weekend: "Friday and Saturday",
    moments: [
      { name: "Founding Day", when: "22 February" },
      { name: "Ramadan", when: "dates move each year" },
      { name: "Eid al-Fitr and Eid al-Adha", when: "dates move each year" },
      { name: "Saudi National Day", when: "23 September" },
    ],
    note: "Lead with Arabic, keep imagery modest, and keep Ramadan reflective: it is not a discount season.",
  },
  {
    slug: "united-arab-emirates",
    name: "United Arab Emirates",
    in: "in the United Arab Emirates",
    flag: "AE",
    region: "gulf",
    languages: ["Arabic", "English"],
    currency: "UAE dirham (AED)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Ramadan", when: "dates move each year" },
      { name: "Eid al-Fitr and Eid al-Adha", when: "dates move each year" },
      { name: "Dubai Shopping Festival", when: "December and January" },
      { name: "National Day", when: "2 December" },
    ],
    note: "A mixed audience: many brands post in both Arabic and English. Respect local customs in pictures.",
  },
  {
    slug: "japan",
    name: "Japan",
    in: "in Japan",
    flag: "JP",
    region: "east-asia",
    languages: ["Japanese"],
    currency: "Japanese yen (JPY)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "New Year (Oshogatsu)", when: "early January" },
      { name: "Golden Week", when: "late April to early May" },
      { name: "Obon", when: "mid August" },
      { name: "Christmas season", when: "December" },
    ],
    note: "Polite, precise wording matters. Have a native speaker read important campaigns before they go out.",
  },
  {
    slug: "south-korea",
    name: "South Korea",
    in: "in South Korea",
    flag: "KR",
    region: "east-asia",
    languages: ["Korean"],
    currency: "South Korean won (KRW)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Seollal (Lunar New Year)", when: "January or February" },
      { name: "Children's Day", when: "5 May" },
      { name: "Chuseok", when: "September or October" },
      { name: "Pepero Day", when: "11 November" },
    ],
    note: "Short, visual and mobile first. Gift seasons around Seollal and Chuseok start weeks ahead.",
  },
  {
    slug: "taiwan",
    name: "Taiwan",
    in: "in Taiwan",
    flag: "TW",
    region: "east-asia",
    languages: ["Traditional Chinese"],
    currency: "New Taiwan dollar (TWD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Lunar New Year", when: "January or February" },
      { name: "Dragon Boat Festival", when: "May or June" },
      { name: "Mid-Autumn Festival", when: "September or October" },
      { name: "Double 11 sales", when: "11 November" },
    ],
    note: "Write in Traditional Chinese, never a converted Simplified text, and use local wording.",
  },
];

export const marketBySlug = (slug: string) => MARKETS.find((m) => m.slug === slug);
export const marketPath = (slug: string) => `/markets/${slug}`;

/** What the research says differs for a few business types in this market's region. */
export function marketAdvice(m: Market) {
  if (!m.region) return [];
  return INDUSTRIES.filter((i) => i.markets[m.region!]?.show)
    .slice(0, 12)
    .map((i) => ({ slug: i.slug, name: i.name, ...i.markets[m.region!] }));
}

export function marketDescription(m: Market) {
  return `AI marketing and social media autopilot for businesses ${m.in}: posts in ${m.languages.join(" and ")}, local holidays, SEO and AI-search visibility.`;
}

export function marketFaqs(m: Market): { q: string; a: string }[] {
  return [
    {
      q: `Can Mellox run social media for a business ${m.in}?`,
      a: `Yes. Mellox is used online from anywhere. It writes posts, captions and ads in ${m.languages.join(" or ")}, plans around local dates, and publishes to your connected accounts after you approve them.`,
    },
    {
      q: `Which holidays should a business ${m.in} plan content for?`,
      a: `${m.moments.map((x) => `${x.name} (${x.when})`).join(", ")}.`,
    },
    {
      q: "Which currency are the prices in?",
      a: `Mellox plans are priced in US dollars. Your posts can show your own prices in ${m.currency}.`,
    },
  ];
}
