import { FOUNDERS, founderPath } from "./about";
import { founderId } from "./founder-ld";
import { PLANS } from "./pricing";

export const PRODUCTION_URL = "https://mellox.ai";

/**
 * Public origin of the site: used for canonical urls, social cards, structured data, the sitemap and llms.txt.
 * - Set NEXT_PUBLIC_SITE_URL on the production host. If it is missing, production falls back to https://mellox.ai.
 * - A localhost value is ignored in production, so a stray local setting can never leak into the live site.
 * - In development it defaults to http://localhost:3000.
 */
export function resolveSiteUrl(
  env = process.env.NEXT_PUBLIC_SITE_URL,
  production = process.env.NODE_ENV === "production",
) {
  try {
    const url = new URL(env?.trim() || (production ? PRODUCTION_URL : "http://localhost:3000"));
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(url.hostname);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      (production && local)
    ) {
      return production ? PRODUCTION_URL : "http://localhost:3000";
    }
    return url.origin;
  } catch {
    return production ? PRODUCTION_URL : "http://localhost:3000";
  }
}

export const SITE_URL = resolveSiteUrl();

export const SITE_NAME = "Mellox AI";

/** Default description: the plain-words category terms people search for, within a snippet-friendly length. */
export const SITE_DESCRIPTION =
  "Mellox is your AI marketing assistant and AI CMO. It learns your brand, creates on-brand posts, images and articles, publishes them for you, and gets you recommended by ChatGPT and Gemini.";

/** Search terms for the product category. Only things Mellox actually does. */
export const SITE_KEYWORDS = [
  "AI marketing assistant",
  "AI CMO",
  "AI marketing platform",
  "AI social media post generator",
  "AI image generator for marketing",
  "AI content calendar",
  "social media scheduling",
  "brand voice AI",
  "AI marketing for agencies",
  "AI marketing for startups",
  "GEO",
  "AEO",
  "generative engine optimization",
  "AI search visibility",
  "ChatGPT brand visibility",
];

export const SOCIAL_PROFILES = [
  "https://www.instagram.com/mellox.ai/",
  "https://www.linkedin.com/company/mellox/",
  "https://www.facebook.com/melloxai",
  "https://www.youtube.com/channel/UCUc41UqAxB9j4JZRqpqrETQ",
  "https://www.tiktok.com/@mellox.ai",
  "https://x.com/mellox_ai",
];

export const organizationJsonLd = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: ["Mellox", "mellox.ai"],
  legalName: "Mellox (Private) Limited",
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  address: { "@type": "PostalAddress", addressLocality: "Lahore", addressCountry: "PK" },
  description:
    "Mellox AI is an AI marketing platform that learns a brand from its website, creates and publishes its social media, and helps it get recommended by Google and AI assistants.",
  knowsAbout: [
    "Social media marketing",
    "Search engine optimization",
    "Generative engine optimization",
    "Answer engine optimization",
    "Content marketing",
    "Advertising",
  ],
  sameAs: SOCIAL_PROFILES,
  // Who founded the company. The same people, by the same names, as the About page (src/marketing/lib/about.ts).
  founder: FOUNDERS.map((f) => ({
    "@type": "Person",
    // the same @id as the person's own structured data, so engines join them into one entity
    "@id": founderId(f),
    name: f.name,
    jobTitle: f.role,
    url: `${SITE_URL}${f.profile ? founderPath(f.profile.slug) : "/about"}`,
  })),
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "support@mellox.ai",
      url: `${SITE_URL}/contact`,
    },
  ],
};

export const webSiteJsonLd = {
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  publisher: { "@id": `${SITE_URL}/#organization` },
  description: "Get visible inside LLMs. The AI-native marketing platform for brands and agencies.",
  inLanguage: "en",
};

/** SoftwareApplication with one Offer per priced plan (Scale is quoted, so it is left out). Prices come from /pricing data. */
export const softwareApplicationJsonLd = {
  "@type": "SoftwareApplication",
  "@id": `${SITE_URL}/#software`,
  name: SITE_NAME,
  url: SITE_URL,
  description:
    "Mellox is an AI marketing platform that learns your brand from your website, plans and creates on-brand content, publishes it natively, and works to get your brand cited by AI assistants.",
  alternateName: ["Mellox", "Mellox AI marketing assistant"],
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "AI marketing assistant",
  featureList: [
    "Brand DNA: learns your voice, audience and rules from your website",
    "AI social media post, image and article generation",
    "Content calendar, scheduling and native publishing to LinkedIn, X, Instagram, TikTok, Facebook, YouTube, Pinterest and Threads",
    "AI search visibility tracking and GEO / AEO fixes",
    "Competitor tracking and weekly briefings",
    "Agency Mode for managing many clients",
    "Autopilot with human approval",
    "Claude and ChatGPT connection over MCP, Slack, Notion and Canva",
  ],
  operatingSystem: "Web",
  publisher: { "@id": `${SITE_URL}/#organization` },
  offers: [
    ...PLANS.filter((p) => p.monthly !== null).map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: String(p.monthly),
      priceCurrency: "USD",
      url: `${SITE_URL}/pricing`,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: String(p.monthly),
        priceCurrency: "USD",
        billingDuration: "P1M",
      },
    })),
  ],
};

/** Sitewide graph rendered once in the root layout. */
export const siteGraph = {
  "@context": "https://schema.org",
  "@graph": [organizationJsonLd, webSiteJsonLd, softwareApplicationJsonLd],
};

/** FAQPage for questions that are visible on the page. */
export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Serialises JSON-LD safely for a <script> tag (escapes "<" so content cannot close the tag). */
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
