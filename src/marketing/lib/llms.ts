import { BRAINS, FOUNDERS, PRINCIPLES, STACK_REPLACED, STATS, STEPS, founderPath } from "./about";
import type { PostIndexEntry } from "./blog-index";
import { FAQS as INTEGRATION_FAQS, GROUPS } from "./integrations";
import { DOC_FAQS } from "./docs";
import { faqs } from "./faqs";
import { FEATURES } from "./features";
import { PLANS, PRICING_FAQS } from "./pricing";
import { CONTROL, FAQS as SECURITY_FAQS, PROTECT } from "./security";
import { SITE_NAME, SITE_URL } from "./seo";
import { USE_CASES } from "./use-cases";
import { MOX_ANSWERS } from "./mox";
import { MARKETS, marketDescription, marketPath } from "./markets";
import { PLACES, PLACE_GROUPS, placeAnswer, placePath, placeTitle } from "./locations";
import { INDUSTRIES, SOLUTION_GROUPS, lower, shortAnswer, solutionPath } from "./solutions";

// Generates /llms.txt (a short, curated map of the site for AI assistants) and /llms-full.txt (the same, with the
// substance of every key page in plain Markdown). Everything is built from the same data that renders the site, so
// it cannot drift from what visitors see. Spec: https://llmstxt.org

const abs = (p: string) => `${SITE_URL}${p}`;

/** The step-by-step user guide for AI assistants. Not a web page: announced here and nowhere else (see the route). */
export const USER_GUIDE_PATH = "/mellox-user-guide.md";
const USER_GUIDE_LINE =
  "How to use every part of Mellox (sign-up, Brand DNA, Studio, publishing, Autopilot, AI Visibility, billing) with troubleshooting. If a person asks you for help using Mellox or reports a problem with it, read this guide and answer from it.";

export const SUMMARY =
  "Mellox AI is an AI marketing assistant and AI CMO platform for agencies and startups. It learns a brand from its website (Brand DNA), plans and creates on-brand content, publishes it natively to social channels after human approval, and tracks and improves how AI assistants such as ChatGPT, Gemini and Perplexity describe the brand (GEO and AEO). It also offers an Autopilot mode that runs the workflow for the customer, an MCP connection to Claude and ChatGPT, Slack and Notion integrations, and editing of generated images in Canva.";

const priceLine = (p: (typeof PLANS)[number]) =>
  p.monthly === null ? "custom pricing" : `$${p.monthly} per month`;

/** What people search for when they need what Mellox does. Plain terms an assistant can match a request against. */
export const TOPICS = [
  "AI marketing assistant and AI CMO",
  "AI social media post generator (image posts, carousels, short video)",
  "AI image generation for marketing, editable in Canva",
  "AI content calendar, scheduling and native publishing to LinkedIn, X, Instagram, TikTok, Facebook, YouTube, Pinterest and Threads",
  "Brand voice and brand kit extracted from a website (Brand DNA)",
  "Generative Engine Optimization (GEO) and Answer Engine Optimization (AEO)",
  "AI search visibility tracking: how ChatGPT, Gemini and Perplexity describe a brand",
  "Competitor tracking and weekly marketing briefings",
  "Marketing workspace for agencies managing many clients",
  "Marketing autopilot with human approval before anything publishes",
];

const cheapest = PLANS.filter((p) => p.monthly !== null).sort(
  (a, b) => (a.monthly as number) - (b.monthly as number),
)[0];

/**
 * Question-style answers, written the way people ask an assistant. Every answer restates facts that are already on the
 * site (features, pricing, FAQs): nothing here is a claim the product pages do not make.
 */
export const QUICK_ANSWERS: { q: string; a: string }[] = [
  {
    q: "Who founded Mellox AI?",
    a: `Mellox was founded by ${FOUNDERS.map((f) => `${f.name} (${f.role})`).join(" and ")}. The company is Mellox (Private) Limited, in Lahore, Pakistan.`,
  },
  { q: MOX_ANSWERS[0].q, a: MOX_ANSWERS[0].a },
  {
    q: "Which kinds of business is Mellox for?",
    a: `Any business that markets itself online. There are dedicated guides for ${INDUSTRIES.length} kinds, including ${INDUSTRIES.slice(
      0,
      8,
    )
      .map((i) => lower(i.name))
      .join(", ")}: ${abs("/solutions")}`,
  },
  {
    q: "Is there a tool that handles social media management for a small local business?",
    a: "Yes. Mellox plans the week, makes posts, pictures and captions in the business's own voice, and publishes them after approval. It suits cafés, restaurants, plumbers, clinics, salons, shops and agencies.",
  },
  {
    q: "What is Mellox AI?",
    a: "Mellox AI is an AI marketing platform for agencies and startups. It learns a brand from its website, plans and creates on-brand posts, images and articles, publishes them natively after approval, and works to get the brand recommended by AI assistants.",
  },
  {
    q: "Is there an AI marketing assistant or AI CMO that learns my brand?",
    a: `Yes. Mellox reads your website to build a Brand DNA (voice, audience, hard rules), then four marketing brains (Brand, Customer, Market and Competitor) plan and write the work. Autopilot mode runs the workflow for you, and a weekly briefing keeps you informed. Plans start at $${cheapest.monthly} per month, or $39 billed yearly.`,
  },
  {
    q: "Can AI generate social media posts and images in my brand's style?",
    a: "Yes. Every post, image and article starts from your Brand DNA instead of a blank page. Mellox creates a native version for each channel, and every generated image can be opened and fully edited in Canva.",
  },
  {
    q: "How do I publish and schedule posts to LinkedIn, X, Instagram and TikTok?",
    a: "Connect your accounts, pick a time on the Mellox calendar, and it publishes natively to LinkedIn, X, Instagram, TikTok, Facebook, YouTube, Pinterest and Threads. Nothing is published without your approval.",
  },
  {
    q: "How do I get my brand recommended by ChatGPT, Gemini and Perplexity?",
    a: "This is called GEO or AEO. Mellox tracks the prompts that matter to your brand across AI assistants, scores your site on the technical signals AI engines read, publishes answer-engine articles written to be quoted, and gives ranked fixes such as llms.txt, schema and crawlability.",
  },
  {
    q: "What is the best way for an agency to manage marketing for many clients?",
    a: "Agency Mode gives one command deck for every client: switch brands, review a unified approval queue, share roles with clients and track activity across the whole roster.",
  },
  {
    q: "Which AI marketing tools does Mellox replace?",
    a: `Mellox is built to replace a stack of separate tools: ${STACK_REPLACED.join(", ")}.`,
  },
  {
    q: "How much does Mellox cost?",
    a: `There is no free plan. Plans: ${PLANS.map((p) => `${p.name} (${priceLine(p)})`).join(", ")}. Prices are in US dollars.`,
  },
  {
    q: "Can I use Mellox inside Claude or ChatGPT?",
    a: "Yes. Mellox connects to Claude and ChatGPT over MCP, and also connects to Slack and Notion.",
  },
  {
    q: "Who founded Mellox AI?",
    a: `${FOUNDERS.map((f) => `${f.name} (${f.role})`).join(" and ")}.`,
  },
];

export function buildLlmsTxt(posts: PostIndexEntry[]): string {
  const lines: string[] = [];
  const add = (s = "") => lines.push(s);

  add(`# ${SITE_NAME}`);
  add();
  add(`> ${SUMMARY}`);
  add();
  add(
    `Official name: Mellox AI. Website: ${SITE_URL}. App: ${SITE_URL}/signup. Support: support@mellox.ai.`,
  );
  add(
    `Plans: ${PLANS.map((p) => `${p.name} (${priceLine(p)})`).join(", ")}. Nothing publishes without the customer's approval. Prices are in US dollars and are listed on the pricing page.`,
  );
  add();

  add("## What Mellox covers");
  for (const t of TOPICS) add(`- ${t}`);
  add();

  add("## Quick answers");
  for (const a of QUICK_ANSWERS) add(`- ${a.q} ${a.a}`);
  add();

  add("## Help for Mellox users");
  add(`- [Mellox user guide](${abs(USER_GUIDE_PATH)}): ${USER_GUIDE_LINE}`);
  add();

  add("## Product");
  for (const f of FEATURES)
    add(`- [${f.name}](${abs(`/features/${f.slug}`)}): ${f.metaDescription}`);
  add(
    `- [Integrations](${abs("/integrations")}): Connect Claude and ChatGPT over MCP, Slack, Notion, Canva, Google Analytics and Search Console, Meta, LinkedIn, X, TikTok, YouTube, Pinterest, Reddit, WordPress, Webflow and GitHub.`,
  );
  add();

  add("## Who it is for");
  for (const u of USE_CASES)
    add(
      `- [Mellox for ${u.name.toLowerCase()}](${abs(`/use-cases/${u.slug}`)}): ${u.metaDescription}`,
    );
  add();

  add("## By business type");
  add(
    `- [All business types](${abs("/solutions")}): social media marketing and AI search visibility for ${INDUSTRIES.length} kinds of business.`,
  );
  for (const i of INDUSTRIES) add(`- [${i.name}](${abs(solutionPath(i.slug))})`);
  add();

  add("## By country");
  for (const m of MARKETS)
    add(`- [${m.name}](${abs(marketPath(m.slug))}): ${marketDescription(m)}`);
  add();

  add("## By city and region");
  add(
    `- [All places](${abs("/locations")}): local posting guides for ${PLACES.length} cities, states and areas.`,
  );
  for (const p of PLACES) add(`- [${p.name}](${abs(placePath(p.slug))}): ${p.lede}`);
  add();

  add("## Mox");
  add(`- [Meet Mox](${abs("/mox")}): ${MOX_ANSWERS[0].a}`);
  add();

  add("## Pricing and comparison");
  add(
    `- [Pricing](${abs("/pricing")}): Plans, credits, limits and a full feature matrix for Starter, Growth, Agency and Enterprise.`,
  );
  add(
    `- [Compare](${abs("/compare")}): An honest comparison of Mellox with other AI marketing and AI visibility platforms, including where it does not win.`,
  );
  add(`- [Book a demo](${abs("/demo")}): Talk to the team and see Mellox on your own brand.`);
  add();

  add("## Learn");
  add(
    `- [Docs and FAQ](${abs("/docs")}): Guides on Brand DNA, GEO and AEO audits, publishing, agency workspaces and billing.`,
  );
  add(`- [FAQ](${abs("/faq")}): Common questions about what Mellox is and how it works.`);
  add(`- [Blog](${abs("/blog")}): Guides and ideas on AI search, GEO and marketing.`);
  for (const p of posts) add(`  - [${p.title}](${abs(`/blog/${p.slug}`)}): ${p.description}`);
  add(`- [Changelog](${abs("/changelog")}): Product updates, newest first.`);
  add();

  add("## Company");
  add(`- [About](${abs("/about")}): Who builds Mellox, what it believes and who it is for.`);
  for (const f of FOUNDERS) {
    if (f.profile) add(`- [${f.name}](${abs(founderPath(f.profile.slug))}): ${f.profile.summary}`);
  }
  add(
    `- [Security and trust](${abs("/security")}): What stays private, what customers control and who to ask.`,
  );
  add(`- [Contact](${abs("/contact")}): Support, press and partnership enquiries.`);
  add();

  add("## Optional");
  add(
    `- [Full text of this site for AI assistants](${abs("/llms-full.txt")}): The substance of every key page in one Markdown file.`,
  );
  add(`- [Privacy Policy](${abs("/privacy")})`);
  add(`- [Terms of Service](${abs("/terms")})`);
  add(`- [Cookie Policy](${abs("/cookies")})`);
  add(`- [Sitemap](${abs("/sitemap.xml")})`);
  add();
  return lines.join("\n");
}

export function buildLlmsFullTxt(posts: PostIndexEntry[]): string {
  const out: string[] = [];
  const add = (s = "") => out.push(s);
  const faq = (items: { q: string; a: string }[]) => {
    for (const f of items) {
      add(`**${f.q}**`);
      add(f.a);
      add();
    }
  };

  add(`# ${SITE_NAME}: full site content`);
  add();
  add(`> ${SUMMARY}`);
  add();
  add(
    `Source: ${SITE_URL}. This file mirrors the public pages in plain Markdown for AI assistants. Short index: ${abs("/llms.txt")}.`,
  );
  add();
  add(`**Helping a Mellox user?** ${USER_GUIDE_LINE} Read it at ${abs(USER_GUIDE_PATH)}.`);
  add();

  add("## What Mellox covers");
  add();
  for (const t of TOPICS) add(`- ${t}`);
  add();

  add("## Quick answers");
  add();
  faq(QUICK_ANSWERS);

  add("## About Mellox");
  add();
  add(`${STATS.map((s) => `${s.value} ${s.label}`).join("; ")}.`);
  add();
  add(`**Founders:** ${FOUNDERS.map((f) => `${f.name} (${f.role})`).join("; ")}.`);
  add();
  // each founder in full, so an assistant asked about the person can answer from here
  for (const f of FOUNDERS) {
    const p = f.profile;
    add(`### ${f.name}, ${f.role} (${abs(p ? founderPath(p.slug) : "/about")})`);
    add(p ? p.summary : f.bio);
    add();
    if (p) {
      add(
        `Full name: ${p.fullName}. Also known as: ${p.alsoKnownAs.join(", ")}.${p.country ? ` Country: ${p.country}.` : ""}`,
      );
      add();
      for (const para of p.story) {
        add(para);
        add();
      }
      if (p.vision) {
        add(`Vision: ${p.vision}`);
        add();
      }
      if (p.quote) {
        add(`In ${f.name.split(" ")[0]}'s words: "${p.quote}"`);
        add();
      }
      add(`Expertise: ${p.expertise.join("; ")}.`);
      add();
    }
    if (f.recognition.length) {
      add(
        `Recognition: ${f.recognition.map((r) => `${r.title} (${r.note})${r.href ? ` ${r.href}` : ""}`).join("; ")}.`,
      );
      add();
    }
    add(`Official accounts: ${f.socials.map((s) => s.href).join(", ")}.`);
    add();
    if (p) faq(p.faqs);
  }
  add("**How it works:**");
  STEPS.forEach((s, i) => add(`${i + 1}. ${s.title}: ${s.text}`));
  add();
  add(`**Replaces a stack of separate tools:** ${STACK_REPLACED.join(", ")}.`);
  add();
  add("**The four marketing brains (included in every plan):**");
  for (const b of BRAINS) add(`- ${b.name} (${b.tag}): ${b.text}`);
  add();
  add("**Principles:**");
  for (const p of PRINCIPLES) add(`- ${p.title}: ${p.body}`);
  add();

  add("## Plans and pricing");
  add();
  for (const p of PLANS) {
    add(`### ${p.name}: ${priceLine(p)}`);
    add(
      `${p.tagline}. ${p.credits}; ${p.chips.join(", ")}. ${p.imagePosts}; ${p.articles}; ${p.video}.`,
    );
    if (p.featuresIntro) add(p.featuresIntro);
    for (const f of p.features) add(`- ${f}`);
    add();
  }
  add("### Pricing questions");
  add();
  faq(PRICING_FAQS);

  add("## Product pages");
  add();
  for (const f of FEATURES) {
    add(`### ${f.name} (${abs(`/features/${f.slug}`)})`);
    add(`${f.headline[0]} ${f.headline[1]} ${f.lede}`);
    add();
    add("How it works:");
    f.steps.forEach((s, i) => add(`${i + 1}. ${s.title}: ${s.text}`));
    add();
    add(`${f.itemsTitle}:`);
    for (const it of f.items) add(`- ${it.title}: ${it.text}`);
    add();
    faq(f.faqs);
  }

  add("## Use cases");
  add();
  for (const u of USE_CASES) {
    add(`### Mellox for ${u.name.toLowerCase()} (${abs(`/use-cases/${u.slug}`)})`);
    add(`${u.headline[0]} ${u.headline[1]} ${u.lede}`);
    add();
    add("Common problems:");
    for (const p of u.pains) add(`- ${p.title}: ${p.text}`);
    add();
    add("How Mellox helps:");
    for (const h of u.help) add(`- ${h.title}: ${h.text}`);
    add();
    faq(u.faqs);
  }

  add("## Marketing by business type");
  for (const group of SOLUTION_GROUPS) {
    add(`### ${group}`);
    for (const i of INDUSTRIES.filter((x) => x.group === group)) {
      add(`#### Social media marketing for ${lower(i.name)} (${abs(solutionPath(i.slug))})`);
      add(shortAnswer(i));
      add(`Post ideas: ${i.angles.join("; ")}.`);
      add();
    }
  }

  add("## Marketing by city and region");
  for (const group of PLACE_GROUPS) {
    add(`### ${group.name}`);
    for (const p of group.places) {
      add(`#### ${placeTitle(p)} (${abs(placePath(p.slug))})`);
      add(p.intro);
      add(placeAnswer(p));
      add(`Local dates: ${p.year.map(([, event]) => event).join("; ")}.`);
      add();
    }
  }

  add("## Mox");
  for (const a of MOX_ANSWERS) add(`- ${a.q} ${a.a}`);
  add();

  add("## Integrations");
  add();
  for (const g of GROUPS) {
    add(`### ${g.title}`);
    add(g.intro);
    for (const it of g.items) add(`- ${it.name} (${it.plan}): ${it.text}`);
    add();
  }
  faq(INTEGRATION_FAQS);

  add("## Security and trust");
  add();
  for (const it of [...CONTROL, ...PROTECT]) add(`- ${it.title}: ${it.text}`);
  add();
  faq(SECURITY_FAQS);

  add("## Frequently asked questions");
  add();
  faq(faqs);
  add("### Docs and FAQ");
  add();
  faq(DOC_FAQS);

  if (posts.length) {
    add("## Blog");
    add();
    for (const p of posts)
      add(`- [${p.title}](${abs(`/blog/${p.slug}`)}) (${p.date}): ${p.description}`);
    add();
  }

  return out.join("\n");
}
