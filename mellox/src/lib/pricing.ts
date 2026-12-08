// Pricing content for /pricing. Source of truth: the product's catalog (../src/lib/billing/catalog.ts, pricing v4).
// Change a number there first, then here and in pricing-matrix.ts.
import type { Faq } from "./faqs";
import { NEW_FAQS } from "./whats-new";

export type Plan = {
  id: "starter" | "growth" | "agency" | "scale";
  name: string;
  badge?: string;
  tagline: string;
  /** Monthly price in USD; null = custom pricing */
  monthly: number | null;
  /** Price of a whole year when billed yearly; null = custom pricing */
  yearly: number | null;
  credits: string;
  imagePosts: string;
  articles: string;
  video: string;
  chips: string[];
  cta: string;
  ctaNote?: string;
  featuresIntro?: string;
  features: string[];
  featured?: boolean;
};

const INCLUDED_TEXT = "Text posts, captions, scripts and standard articles included";

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For one brand",
    monthly: 49,
    yearly: 468,
    credits: "150 credits a month",
    imagePosts: "Up to 150 image posts",
    articles: INCLUDED_TEXT,
    video: "or five 10-second Standard videos",
    chips: ["1 brand", "2 seats"],
    cta: "Get Starter",
    features: [
      "Unlimited text posts, captions and scripts",
      "Image posts, carousels, Stories and ads",
      "Creator and AI videos, up to Premium and Cinematic",
      "Autopilot plans, writes and schedules for you",
      "Campaigns and the content calendar",
      "See what ChatGPT, Gemini and Perplexity say about you",
      "Competitors and your market, checked weekly",
      "Unlimited publishing to every network",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    badge: "Most popular",
    tagline: "For growing brands and small teams",
    monthly: 149,
    yearly: 1428,
    credits: "500 credits a month",
    imagePosts: "Up to 500 image posts",
    articles: INCLUDED_TEXT,
    video: "or sixteen 10-second Standard videos",
    chips: ["3 brands", "5 seats"],
    cta: "Get Growth",
    featuresIntro: "Everything in Starter, plus:",
    features: ["Approvals and a client portal", "One-click website fixes and Fix all", "GEO Engineer for your code", "4\u00d7 the tracked AI questions"],
    featured: true,
  },
  {
    id: "agency",
    name: "Agency",
    badge: "Best for agencies",
    tagline: "For agencies with client brands",
    monthly: 399,
    yearly: 3828,
    credits: "1,500 credits a month",
    imagePosts: "Up to 1,500 image posts",
    articles: INCLUDED_TEXT,
    video: "or fifty 10-second Standard videos",
    chips: ["10 brands", "Unlimited seats"],
    cta: "Get Agency",
    featuresIntro: "Everything in Growth, plus:",
    features: ["Every client brand on one screen", "Your logo and colours on client reports", "Unlimited seats", "Priority support and an onboarding call"],
  },
  {
    id: "scale",
    name: "Enterprise",
    badge: "Custom",
    tagline: "For large teams",
    monthly: null,
    yearly: null,
    credits: "4,500+ credits a month",
    imagePosts: "Up to 4,500 image posts",
    articles: INCLUDED_TEXT,
    video: "Video priced per second, in the same credits",
    chips: ["30+ brands", "Unlimited seats"],
    cta: "Book a demo",
    ctaNote: "Talk to us about your roster",
    featuresIntro: "Everything in Agency, plus:",
    features: ["A dedicated account manager", "Support with a guaranteed response time", "The highest limits on everything", "SSO and API access (coming soon)"],
  },
];

export const CREDIT_PACKS = [
  { price: 15, credits: 50 },
  { price: 49, credits: 200 },
  { price: 129, credits: 600 },
];

/** Video is priced in the same credits, per second. These are worked examples. */
export const VIDEO_EXAMPLES = [
  { title: "Short Draft clip", detail: "8 seconds or less", cost: "4 credits" },
  { title: "Short Standard clip", detail: "8 seconds or less", cost: "8 credits" },
  { title: "Standard video", detail: "10 seconds, 3 credits a second", cost: "30 credits" },
  { title: "Premium video", detail: "10 seconds, 5 credits a second", cost: "50 credits" },
];

export const ADDONS = [
  { name: "Extra brand", price: "$39", desc: "One more workspace with 75 credits a month, 25 tracked AI questions and weekly Market Brain. Growth, Agency and Enterprise." },
  { name: "+100 tracked AI questions", price: "$29", desc: "One hundred more questions, checked weekly on ChatGPT, Gemini and Perplexity." },
  { name: "Extra seat", price: "$12", desc: "One more teammate. Starter and Growth." },
];

export const CREDIT_MENU: [string, string][] = [
  ["Text posts, captions, scripts, standard articles", "Included"],
  ["Image post or ad", "1"],
  ["Carousel, 6 slides", "5"],
  ["Story", "2"],
  ["Product poster or premium picture", "2"],
  ["Campaign plan", "1"],
  ["Premium article, about 1,200 words", "2"],
  ["Long form article, about 2,500 words", "3"],
  ["Motion graphic", "3"],
  ["Competitor report", "1"],
  ["Brand DNA re-scan (the first scan is included)", "3"],
  ["GEO fix proposal, per finding", "3"],
  ["One-click website fix", "1"],
  ["GEO Engineer run", "10"],
];

export const VIDEO_MENU: [string, string][] = [
  ["Draft video", "1.5 a second"],
  ["Standard video", "3 a second"],
  ["Long take video", "4 a second"],
  ["Premium video", "5 a second"],
  ["Cinematic video", "6 a second"],
];

export const PRICING_FAQS: Faq[] = [
  {
    q: "What is a credit?",
    a: "One credit makes one image post. Text work is included on every plan: post sets, captions, scripts, standard articles and publishing. Bigger work costs more (a Story is 2, a long article 3) and video is priced per second. The price shows on the button before you spend.",
  },
  {
    q: "How is video priced?",
    a: "In the same credits, per second: Draft 1.5, Standard 3, Long take 4, Premium 5 and Cinematic 6. A 10-second Standard video is 30 credits. A short clip of 8 seconds or less is 4 credits on Draft and 8 on Standard.",
  },
  {
    q: "Do unused credits roll over?",
    a: "Yes. Unused plan credits roll over for one month, up to one month of your plan's credits. Top-ups stay valid for 12 months.",
  },
  {
    q: "What happens when I run out?",
    a: "You get a nudge at 80% of your credits or Pro messages, with a one-click top-up or an upgrade. Flash chat is unlimited within fair use. Pro chat is 1 credit a message after your plan's allowance.",
  },
  {
    q: "How does annual billing work?",
    a: "You save about 20%. Starter is $468 a year ($39 a month), Growth $1,428 ($119 a month) and Agency $3,828 ($319 a month).",
  },
  {
    q: "Can I pause instead of cancelling?",
    a: "Yes, on any paid plan. Pausing costs $9 a month and keeps your data, your brands and 10 weekly tracked prompts.",
  },
  {
    q: "Can I add more brands or seats?",
    a: "Extra brands are $39 a month on Growth and Agency, each with its own credits. Extra seats are $12 a month on Starter and Growth. Agency already has unlimited seats.",
  },
  {
    q: "What does Enterprise include?",
    a: "Enterprise is for 30 or more brands, with 4,500 or more credits a month, a dedicated account manager and support with a guaranteed response time. SSO and API access are coming soon. Talk to us for a quote.",
  },
  ...NEW_FAQS,
];
