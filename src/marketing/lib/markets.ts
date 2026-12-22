// The pages at /markets (one per target country). Languages are ones Mox writes in (./languages); weekends and
// currencies match the app's market norms; the holidays are the well-known public and shopping dates of each country.
// The advice per business type comes from the sector research (../data/industries.generated.ts).
import { INDUSTRIES } from "../data/industries.generated";
import type { Rule } from "../data/locations/types";
import { SITE_LANGUAGES } from "./languages";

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
  /** "South Korean", as in "South Korean brands" */
  adjective: string;
  /** One advertising rule worth knowing, with its source. */
  rule?: Rule;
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
    adjective: "American",
    rule: {
      text: "The federal Consumer Reviews and Testimonials Rule bans fake reviews, including ones written by AI, and paying for reviews on the condition that they are positive.",
      source: "Federal Trade Commission",
      href: "https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers",
    },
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
    adjective: "Canadian",
    rule: {
      text: "Creators should clearly disclose payments, free products and other ties to a brand in each post, and brands share the responsibility.",
      source: "Competition Bureau Canada",
      href: "https://competition-bureau.canada.ca/en/deceptive-marketing-practices/types-deceptive-marketing-practices/influencer-marketing-and-competition-act",
    },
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
    adjective: "British",
    rule: {
      text: "Since 5 January 2026, paid online ads that show identifiable less healthy food and drink are banned at any time of day. Unpaid posts on your own channels fall outside that ban, but must still be honest and clearly labelled when they are ads.",
      source: "Advertising Standards Authority",
      href: "https://www.asa.org.uk/news/new-rules-and-guidance-for-less-healthy-food-and-drink-advertising.html",
    },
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
    adjective: "Australian",
    rule: {
      text: "Show the total price as a single figure, including GST and any charge a customer can't avoid.",
      source: "Australian Competition and Consumer Commission",
      href: "https://www.accc.gov.au/consumers/pricing/price-displays",
    },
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
    adjective: "German",
    rule: {
      text: "Social media profiles used for business need an Impressum with the company's legal details that visitors can find easily.",
      source: "IHK Koblenz",
      href: "https://www.ihk.de/koblenz/unternehmensservice/recht/rechtsauskuenfte-von-a-z/onlinehandel-e-commerce/merkblatt-impressum-3462798",
    },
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
    adjective: "Italian",
    rule: {
      text: "Paid or gifted creator content must be recognisable as advertising at once, for example with 'Pubblicità' or 'ADV' placed before the 'more' cut.",
      source: "AGCOM",
      href: "https://www.agcom.it/influencer-linee-guida-codice-di-condotta-e-faq",
    },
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
    adjective: "French",
    rule: {
      text: "The word 'soldes' is reserved for the official sale periods, which last four weeks and start on dates fixed by the State.",
      source: "DGCCRF",
      href: "https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/soldes-droit-des-consommateurs-et-obligations-des-commercants",
    },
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
    adjective: "Saudi",
    rule: {
      text: "Individuals who advertise for others on social media need a Mawthooq licence from the media regulator. Check it before you pay a creator.",
      source: "Saudipedia",
      href: "https://saudipedia.com/en/what-is-the-mawthooq-license",
    },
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
    adjective: "UAE",
    rule: {
      text: "Since 1 February 2026, individuals who advertise on social media need an Advertiser Permit. People promoting their own business are reported to be exempt, so confirm your case with the UAE Media Council.",
      source: "Gulf News",
      href: "https://gulfnews.com/uae/new-uae-law-advertiser-permit-now-mandatory-for-influencers-and-creators-for-social-media-1.500427938",
    },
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
    adjective: "Japanese",
    rule: {
      text: "Since 1 October 2023, hiding that a post is advertising (stealth marketing) breaks the law on misleading representations. The brand is held responsible, not the creator.",
      source: "Consumer Affairs Agency",
      href: "https://www.caa.go.jp/policies/policy/representation/fair_labeling/stealth_marketing/",
    },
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
    adjective: "South Korean",
    rule: {
      text: "Since December 2024, a paid blog or text post must say so in its title or at the very start, and that includes commission earned later.",
      source: "The Asia Business Daily",
      href: "https://www.asiae.co.kr/en/article/2024111614515322092",
    },
  },
  {
    slug: "taiwan",
    name: "Taiwan",
    in: "in Taiwan",
    flag: "TW",
    region: "east-asia",
    languages: ["Chinese (Traditional)"],
    currency: "New Taiwan dollar (TWD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Lunar New Year", when: "January or February" },
      { name: "Dragon Boat Festival", when: "May or June" },
      { name: "Mid-Autumn Festival", when: "September or October" },
      { name: "Double 11 sales", when: "11 November" },
    ],
    note: "Write in Traditional Chinese, never a converted Simplified text, and use local wording.",
    adjective: "Taiwanese",
    rule: {
      text: "If a person recommending a product was paid or given it, and readers wouldn't expect that, the advert must disclose it.",
      source: "Fair Trade Commission",
      href: "https://www.ftc.gov.tw/internet/english/doc/docDetail.aspx?uid=748&docid=15244",
    },
  },
  {
    slug: "ireland",
    name: "Ireland",
    in: "in Ireland",
    flag: "IE",
    region: "uk-ireland",
    languages: ["English"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "St Patrick's Day", when: "17 March" },
      { name: "Easter", when: "March or April" },
      { name: "August bank holiday", when: "first Monday of August" },
      { name: "Halloween bank holiday", when: "last Monday of October" },
      { name: "Christmas and St Stephen's Day", when: "December" },
    ],
    note: "People expect a friendly, slightly self-mocking tone and a quick reply. Name your county: it tells customers more than your slogan.",
    adjective: "Irish",
    rule: {
      text: "Label commercial content #Ad at the start of the post. Gifted items and a creator's own brand need a label too.",
      source: "Competition and Consumer Protection Commission",
      href: "https://www.ccpc.ie/information-for-businesses/guidance-for-businesses/consumer-protection-guidance/influencer-advertising-and-marketing",
    },
  },
  {
    slug: "new-zealand",
    name: "New Zealand",
    in: "in New Zealand",
    flag: "NZ",
    languages: ["English"],
    currency: "New Zealand dollar (NZD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Waitangi Day", when: "6 February" },
      { name: "Anzac Day", when: "25 April" },
      { name: "Matariki", when: "June or July" },
      { name: "Labour Weekend", when: "late October" },
      { name: "Christmas in summer", when: "December" },
    ],
    note: "Friendly and modest works. Anzac Day and Waitangi Day are for reflection, so keep sales messages away from them.",
    adjective: "New Zealand",
    rule: {
      text: "Every ad must be recognisable as one. A label in the profile isn't enough: each post needs its own, such as AD or ADVERT.",
      source: "Advertising Standards Authority New Zealand",
      href: "https://asa.co.nz/codes/guidance-notes/guidance-note-on-identification-of-advertisements/",
    },
  },
  {
    slug: "spain",
    name: "Spain",
    in: "in Spain",
    flag: "ES",
    region: "western-europe",
    languages: ["Spanish"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Three Kings", when: "6 January" },
      { name: "Easter week", when: "March or April" },
      { name: "Summer sales", when: "July" },
      { name: "National Day", when: "12 October" },
      { name: "Christmas lottery", when: "22 December" },
    ],
    note: "Lunch and dinner are late, August is slow and each region has its own holidays. Plan by region, not only by country.",
    adjective: "Spanish",
    rule: {
      text: "Advertising by creators must be identified at the start, with clear Spanish words such as 'publicidad'. The code doesn't accept 'Ad' or 'Colab'.",
      source: "AUTOCONTROL",
      href: "https://www.autocontrol.es/autocontrol/sala-de-prensa/autocontrol-noticias/entra-vigor-nuevo-codigo-conducta-publicidad-influencers/",
    },
  },
  {
    slug: "netherlands",
    name: "Netherlands",
    in: "in the Netherlands",
    flag: "NL",
    region: "western-europe",
    languages: ["Dutch"],
    currency: "Euro (EUR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "King's Day", when: "27 April" },
      { name: "Liberation Day", when: "5 May" },
      { name: "Back to school", when: "late August" },
      { name: "Sinterklaas", when: "5 December" },
      { name: "Christmas season", when: "December" },
    ],
    note: "Be direct: price, terms and delivery day first. Dutch readers see through exaggeration.",
    adjective: "Dutch",
    rule: {
      text: "A paid or gifted post must be recognisable as advertising at a glance. A mention in the profile, or only the word 'affiliate', isn't enough.",
      source: "Stichting Reclame Code",
      href: "https://www.reclamecode.nl/nrc/advertising-code-for-social-media-influencer-marketing-rsm-2019/?lang=en",
    },
  },
  {
    slug: "qatar",
    name: "Qatar",
    in: "in Qatar",
    flag: "QA",
    region: "gulf",
    languages: ["Arabic", "English"],
    currency: "Qatari riyal (QAR)",
    weekend: "Friday and Saturday",
    moments: [
      { name: "National Sport Day", when: "second Tuesday of February" },
      { name: "Ramadan and Garangao", when: "dates move each year" },
      { name: "Eid al-Fitr and Eid al-Adha", when: "dates move each year" },
      { name: "Qatar National Day", when: "18 December" },
    ],
    note: "Lead with hospitality, use Arabic with care and show real places in Qatar, not general Gulf pictures.",
    adjective: "Qatari",
  },
  {
    slug: "singapore",
    name: "Singapore",
    in: "in Singapore",
    flag: "SG",
    region: "southeast-asia",
    languages: ["English", "Chinese (Simplified)", "Malay", "Tamil"],
    currency: "Singapore dollar (SGD)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Lunar New Year", when: "January or February" },
      { name: "Hari Raya Puasa", when: "dates move each year" },
      { name: "National Day", when: "9 August" },
      { name: "Deepavali", when: "October or November" },
      { name: "Year-end sales and Christmas", when: "November and December" },
    ],
    note: "Informed customers compare prices and reviews first. Greet each community properly on its own festival.",
    adjective: "Singaporean",
    rule: {
      text: "Sponsored posts must be told apart from personal opinion, with an early, readable disclosure. Buying fake likes or accounts is prohibited.",
      source: "Advertising Standards Authority of Singapore",
      href: "https://asas.org.sg/Portals/0/Guidelines%20for%20Interactive%20Marketing%20Communication%20and%20Social%20Media%20(web).pdf",
    },
  },
  {
    slug: "pakistan",
    name: "Pakistan",
    in: "in Pakistan",
    flag: "PK",
    region: "south-asia",
    languages: ["Urdu", "Roman Urdu", "English"],
    currency: "Pakistani rupee (PKR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Ramadan", when: "dates move each year" },
      { name: "Eid al-Fitr and Eid al-Adha", when: "dates move each year" },
      { name: "Pakistan Day", when: "23 March" },
      { name: "Independence Day", when: "14 August" },
      { name: "Wedding season", when: "November to February" },
    ],
    note: "Show the price, the delivery area and a WhatsApp number. Roman Urdu captions feel natural to many customers.",
    adjective: "Pakistani",
  },
  {
    slug: "india",
    name: "India",
    in: "in India",
    flag: "IN",
    region: "south-asia",
    languages: ["English", "Hindi", "Tamil", "Telugu", "Marathi", "Bengali", "Punjabi"],
    currency: "Indian rupee (INR)",
    weekend: "Saturday and Sunday",
    moments: [
      { name: "Republic Day", when: "26 January" },
      { name: "Holi", when: "March" },
      { name: "Independence Day", when: "15 August" },
      { name: "Navratri and Dussehra", when: "September or October" },
      { name: "Diwali", when: "October or November" },
    ],
    note: "India is many markets. Choose the state and the language first, then the festival.",
    adjective: "Indian",
    rule: {
      text: "Creators must disclose payment, gifts and family or work ties clearly, in simple words such as 'advertisement' or 'sponsored', and only endorse what they have used or checked.",
      source: "Press Information Bureau, Government of India",
      href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1892527&reg=48&lang=2",
    },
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
  const words = m.languages.slice(0, 3);
  return `AI marketing for ${m.adjective} brands and businesses: social posts in ${words.join(", ")}, local holidays, SEO and AI-search visibility.`;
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
      q: `Can Mellox help ${m.adjective} brands sell abroad?`,
      a: `Yes. Mellox writes in ${SITE_LANGUAGES.length} languages, so one idea can become a post for customers at home and a separate one for each market abroad. Have a native reader check important campaigns: nothing is published before you approve it.`,
    },
    {
      q: "Which currency are the prices in?",
      a: `Mellox plans are priced in US dollars. Your posts can show your own prices in ${m.currency}.`,
    },
  ];
}
