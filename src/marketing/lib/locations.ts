// The words of the pages at /locations (one per city, state or area). What is particular about a place is written by hand
// in ../data/locations; only the lines about Mellox itself are shared. See docs/marketing/location-pages.md before adding one.
import { PLACES, PLACE_GROUPS, type Place, type Rule } from "../data/locations";
import { marketBySlug } from "./markets";
import { PLANS } from "./pricing";
import { industryBySlug, lower } from "./solutions";

export { PLACES, PLACE_GROUPS, type Place };

/** The day the pages were last really changed (the sitemap says it). */
export const PLACES_UPDATED = "2026-12-22";

export const placeBySlug = (slug: string) => PLACES.find((p) => p.slug === slug);
export const placePath = (slug: string) => `/locations/${slug}`;
export const placesIn = (country: string) => PLACES.filter((p) => p.country === country);

export const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const LONG_MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );

const cheapest = Math.round(
  Math.min(...PLANS.filter((p) => p.annual !== null).map((p) => p.annual as number)) / 12,
);

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

export const placeTitle = (p: Place) => `Social media marketing in ${p.name}`;

/** The country's languages first, then the ones customers in this place also use. */
export function placeLanguages(p: Place): string[] {
  return [...new Set([...(marketBySlug(p.country)?.languages ?? []), ...(p.languages ?? [])])];
}

export function placeRules(p: Place): Rule[] {
  const country = marketBySlug(p.country)?.rule;
  return [p.rule, country].filter((r): r is Rule => Boolean(r));
}

/** The answer about Mellox that a person, or an assistant quoting the page, gets first. */
export function placeAnswer(p: Place) {
  return `Mellox is an AI marketing platform that businesses in ${p.name} use online. It reads your website to learn your voice, plans the week around local dates such as ${p.dates}, makes the posts and pictures, and publishes them after you approve. Plans start at $${cheapest} a month, billed yearly.`;
}

export function placeFaqs(p: Place): { q: string; a: string }[] {
  const home = p.slug === "lahore";
  const fixed = p.year.filter(([month]) => month > 0);
  const moving = p.year.filter(([month]) => month === 0);
  return [
    ...p.faq.map(([q, a]) => ({ q, a })),
    {
      q: `Is Mellox a social media agency in ${p.name}?`,
      a: home
        ? "No. Mellox is software, made by a company based in Lahore. It plans, designs, writes and publishes your marketing, and you approve it. For filming on site you can work with a local photographer or agency and use Mellox beside them."
        : `No. Mellox is software you use online, made by a company based in Lahore, Pakistan, and it has no office in ${p.name}. It plans, designs, writes and publishes your marketing, and you approve it. For filming on site you can work with a local photographer or agency and use Mellox beside them.`,
    },
    {
      q: `Which dates should a business in ${p.name} plan content for?`,
      a: `${fixed.map(([month, event]) => `${event} (${LONG_MONTHS[month - 1]})`).join(", ")}.${
        moving.length
          ? ` ${list(moving.map(([, event]) => event))} ${moving.length > 1 ? "move" : "moves"} every year, so check the dates first.`
          : ""
      }`,
    },
    {
      q: `How can a business in ${p.name} get recommended by ChatGPT, Gemini and Google's AI answers?`,
      a: `People ask in full sentences, for example "${p.asks[0]}". Put the facts that answer such questions on your own website as text: what you do, your area, prices, hours and proof. Mellox scores your site for AI search visibility, tracks the questions you choose and drafts the fixes. No tool can promise that an assistant will name you.`,
    },
  ];
}

/** Local ideas for one kind of business, for its page at /solutions. */
export function ideasByPlace(industry: string) {
  return PLACES.flatMap((p) =>
    p.trades.filter(([slug]) => slug === industry).map(([, idea]) => ({ place: p, idea })),
  );
}

/** Other places to read next: the same country first, then its part of the world. */
export function nearbyPlaces(p: Place, max = 12): Place[] {
  const group = PLACE_GROUPS.find((g) => g.places.includes(p))?.places ?? [];
  const same = group.filter((x) => x.country === p.country);
  return [...new Set([...same, ...group])].filter((x) => x !== p).slice(0, max);
}

/** "Cafés in Melbourne" */
export function tradeHeading(industry: string, p: Place) {
  const i = industryBySlug(industry);
  return i ? { name: i.name, text: `${i.name} in ${p.name}`, lower: lower(i.name) } : null;
}
