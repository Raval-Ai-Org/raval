// The words of the pages at /solutions (one per kind of business). The facts about each business come from the sector
// playbooks Mox works from (../data/industries.generated.ts); what Mellox does is said only as the product pages say it.
import { INDUSTRIES, type Industry } from "../data/industries.generated";
import { PLANS } from "./pricing";

export { INDUSTRIES, type Industry };

export const REGION_NAMES: Record<string, string> = {
  "north-america": "United States and Canada",
  "uk-ireland": "United Kingdom and Ireland",
  "western-europe": "Europe",
  gulf: "Saudi Arabia and the Gulf",
  "east-asia": "Japan, Korea and Taiwan",
  oceania: "Australia and New Zealand",
  "south-asia": "Pakistan and India",
  "southeast-asia": "Singapore and Southeast Asia",
};

export const SOLUTION_GROUPS = [...new Set(INDUSTRIES.map((i) => i.group))];
export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
export const solutionPath = (slug: string) => `/solutions/${slug}`;

/** "Cafés" → "cafés", but "HVAC companies" and "SaaS companies" keep their capitals. */
export const lower = (name: string) =>
  /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;

// what a month costs on the yearly price, the same figure the pricing page opens on
const cheapest = Math.round(
  Math.min(...PLANS.filter((p) => p.annual !== null).map((p) => p.annual as number)) / 12,
);

const sentence = (text: string) => {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
};
const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

export function metaTitle(i: Industry) {
  return `Social media marketing for ${lower(i.name)}`;
}

/** A search snippet: what it is, for whom, within about 155 characters. */
export function metaDescription(i: Industry) {
  const full = `AI social media marketing for ${lower(i.name)}: post ideas, pictures, captions and ads in your voice, published after your OK. SEO and AI-search visibility too.`;
  if (full.length <= 160) return full;
  return `AI social media marketing for ${lower(i.name)}: posts, pictures and ads in your voice, published after your OK.`;
}

/** The answer a person, or an assistant quoting the page, gets first. */
export function shortAnswer(i: Industry) {
  return `Mellox is an AI marketing platform that ${i.one} can use to plan, write, design and publish its social media. It reads your website to learn your voice and offer, suggests what to post, makes the posts and pictures, and publishes them to your accounts after you approve them. It also checks how Google and AI assistants such as ChatGPT describe your business. Plans start at $${cheapest} a month, billed yearly.`;
}

export function faqs(i: Industry): { q: string; a: string }[] {
  const name = lower(i.name);
  return [
    {
      q: `What should ${i.one} post on social media?`,
      a: `${sentence(i.show)} Ideas that fit ${name}: ${i.angles.join("; ")}.`,
    },
    {
      q: `What makes people choose ${i.one}?`,
      a: `${sentence(i.wants)} What holds them back: ${lower(sentence(i.doubts))} Good posts answer those worries with proof, such as ${list(i.proof.slice(0, 3).map(lower))}.`,
    },
    {
      q: `When should ${name} post more?`,
      a: `Plan ahead for ${list(i.moments)}. Mellox suggests these dates before they arrive, so the posts are ready in time.`,
    },
    {
      q: `How can ${i.one} get recommended by ChatGPT, Gemini and Google's AI answers?`,
      a: `Make the facts easy to read and quote: what you do, where, your prices, and proof such as ${list(i.proof.slice(0, 2).map(lower))}. Mellox scores your site for AI search visibility, tracks the questions your customers ask AI assistants, and drafts the fixes. No tool can promise that an assistant will name you.`,
    },
    {
      q: `Can Mellox run social media for ${i.one} by itself?`,
      a: "Autopilot can plan and make the week's posts and schedule them. A person approves them first, unless you turn on fully automatic mode, which only approves simple posts that pass its checks.",
    },
  ];
}

export const HOW_STEPS = [
  {
    title: "Paste your website",
    text: "Mellox reads it and learns your voice, offer, audience and the things you never want said.",
    art: "/Home/mox-tile/magnifier.webp",
  },
  {
    title: "Get a plan",
    text: "A week of post ideas built around your customers, your dates and what has worked for you before.",
    art: "/Home/mox-tile/calendar.webp",
  },
  {
    title: "Approve the posts",
    text: "Pictures, carousels, captions and ads are made for each platform. Change anything by asking.",
    art: "/Home/mox-tile/thumbs.webp",
  },
  {
    title: "Publish and learn",
    text: "Posts go out to your accounts on time. Mellox reads what happened and uses it next week.",
    art: "/Home/mox-tile/jump.webp",
  },
];
