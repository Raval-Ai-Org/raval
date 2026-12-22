/** One place page (/locations/<slug>). Every word here is written for that place: a page that only swapped the city
 * name would be a doorway page, which Google removes (tests/unit/marketing-locations.test.ts guards it). */
export type Place = {
  slug: string;
  name: string;
  kind: "city" | "state" | "area";
  /** The country page it belongs to (src/marketing/lib/markets.ts). */
  country: string;
  /** The state, province or country shown on the badge. */
  region: string;
  /** Two dates people here know, to finish "local dates such as ...". */
  dates: string;
  /** Hero line and search snippet, at most 160 characters. */
  lede: string;
  /** What is particular about selling here. */
  intro: string;
  /** Parts of the place, and what a business there can post. */
  areas: [name: string, idea: string][];
  /** The local year: month 1-12 (0 = the date moves every year), the event, what to post. */
  year: [month: number, event: string, idea: string][];
  /** Business type (a slug from /solutions) and one idea that only fits here. */
  trades: [industry: string, idea: string][];
  /** The way people here put it to Google or ChatGPT. Examples, never presented as measured data. */
  asks: string[];
  faq: [question: string, answer: string][];
  /** Languages customers here use beyond the country's own list; each one Mox writes in. */
  languages?: string[];
  /** A local advertising rule on top of the country's. */
  rule?: Rule;
};

export type Rule = { text: string; source: string; href: string };
