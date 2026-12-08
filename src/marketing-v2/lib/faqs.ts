export type Faq = { q: string; a: string };

/** The first FEATURED questions are shown on the home page; the full list lives on /faq. */
export const FEATURED = 8;

export const faqs: Faq[] = [
  {
    q: "What is Mellox?",
    a: "Mellox is an AI marketing platform for businesses and agencies that turns your website into a full growth workflow: it learns your brand, plans and creates on-brand content, publishes it to your channels, and works to get your brand cited by AI assistants like ChatGPT and Gemini.",
  },
  {
    q: "Why connect Google Analytics and Google Search Console?",
    a: "Connecting is optional. With your permission, Mellox uses read-only reports from your selected property and site to show traffic and search performance in your own marketing dashboards. Relevant signals and summaries are processed by AI to explain changes and suggest next steps. You can disconnect at any time. Our Privacy Policy explains the data accessed, AI providers, storage and deletion.",
  },
  {
    q: "How does Mellox learn my brand?",
    a: "Paste a link to your website and Mellox extracts your positioning, tone, voice and audience into a living Brand DNA in seconds. Everything it creates afterwards is checked against that profile, so it keeps sounding like you.",
  },
  {
    q: "What are the four brains?",
    a: "Mellox runs four specialist brains in parallel: Brand Brain (your voice and rules), Customer Brain (audience intent), Competitor Brain (how rivals show up in AI answers) and Market Brain (shifts across your category). They weigh in on every decision before anything reaches you.",
  },
  {
    q: "How does Mellox get my brand cited by AI?",
    a: "It publishes answer-engine (AEO / GEO) articles written to be quoted, scores your site on the technical signals AI engines look at, and gives you ranked fixes such as llms.txt, schema and crawlability, so assistants have a clear reason to cite you.",
  },
  {
    q: "Which platforms can Mellox publish to?",
    a: "Mellox creates a native version of each post for LinkedIn, X, Instagram, TikTok, Facebook, YouTube, Pinterest and Threads, then publishes instantly or on the schedule you set.",
  },
  {
    q: "What is Autopilot mode?",
    a: "Autopilot is a mode where Mellox does the work for you while you sit back and watch. It runs the workflow from planning to creating to publishing, instead of you driving each step.",
  },
  {
    q: "Does Mellox work with Claude, ChatGPT, Slack, Notion and Canva?",
    a: "Yes. Mellox connects to Claude and ChatGPT over MCP so you can use it from inside those assistants, connects to Slack and Notion, and every generated image can be fully edited in Canva.",
  },
  {
    q: "Can I manage multiple clients or brands?",
    a: "Yes. Agency Mode gives you one command deck for every client: switch brands, review a unified approval queue, share roles with clients and track activity across the whole roster.",
  },
  {
    q: "Do I stay in control of what gets published?",
    a: "Always. Drafts wait for your approval, and you can edit, reschedule or reject anything. Approvals can also be shared with clients or teammates through roles.",
  },
  {
    q: "Is my data secure?",
    a: "Your brand data and content are private to your workspace and are not shared with other customers. Access is controlled through roles, and you decide which accounts Mellox connects to. You can read the details on our Security page.",
  },
  {
    q: "How quickly can I get started?",
    a: "Most teams are up and running the same day: paste your website, review the Brand DNA Mellox generates, set your goals and your first calendar is ready to review.",
  },
  {
    q: "How does pricing work?",
    a: "Mellox is offered on paid plans for growing teams and agencies. Plans and pricing are listed on the pricing page.",
  },
  {
    q: "What is AEO or GEO?",
    a: "Answer Engine Optimization (AEO) and Generative Engine Optimization (GEO) are the practice of making your content easy for AI assistants to understand, trust and quote, the way SEO does for search results.",
  },
  {
    q: "Can Mellox replace my marketing team?",
    a: "Mellox is built to remove the busywork, not the people. It handles research, drafting, formatting and publishing so your team can spend its time on strategy, creative direction and relationships.",
  },
  {
    q: "Does Mellox connect to the tools I already use?",
    a: "Mellox syncs analytics from Google and Meta, tracks mentions across major AI assistants, connects to your social accounts, works with Claude and ChatGPT over MCP, connects to Slack and Notion, and opens generated images in Canva, so everything lives in one workspace.",
  },
  {
    q: "Do I need technical skills to use it?",
    a: "No. You work in plain English: describe your goals, chat with the AI coach, and approve what you like. Technical fixes for AI visibility are explained in plain language and ranked by impact.",
  },
  {
    q: "How is Mellox different from a generic AI writing tool?",
    a: "A generic model drafts one good post and then forgets. Mellox keeps a shared memory of your brand, customers, competitors and market, so every new piece builds on everything before it.",
  },
  {
    q: "Can I cancel at any time?",
    a: "Yes. There is no lock-in, and you can export your Brand DNA and content whenever you like.",
  },
  {
    q: "Can Mox reply to comments and messages for me?",
    a: "Yes. Mox answers comments and messages on Instagram and Facebook in your brand voice, day and night, and shows you every reply it sent.",
  },
  {
    q: "Which AI assistants does Mellox track?",
    a: "Mellox checks how ChatGPT, Gemini and Perplexity talk about your brand, shows which pages and fixes matter, and lets you re-check after you make changes. The assistants covered grow with your plan.",
  },
  {
    q: "Can my team and clients approve posts?",
    a: "Yes. Plans include team seats, and nothing publishes until someone with approval rights says yes. Agencies can work across many client brands from one command center.",
  },
  {
    q: "What do I need to get started?",
    a: "Just your website address. Mellox reads your site to build your Brand DNA, then you connect the channels you want to publish to and review the first drafts.",
  },
  {
    q: "Can I see Mellox before I commit?",
    a: "Yes. Book a live demo and the team will walk you through Mellox using your own brand, then help you pick the plan that fits.",
  },
];

/** The questions shown on the home page, in the order a visitor tends to ask them (also what its FAQ structured data lists). */
const HOME_FAQ_ORDER = [
  "What is Mellox?",
  "How does Mellox learn my brand?",
  "How does Mellox get my brand cited by AI?",
  "Which platforms can Mellox publish to?",
  "Do I stay in control of what gets published?",
  "How does pricing work?",
];

export const HOME_FAQS: Faq[] = HOME_FAQ_ORDER.map((q) => faqs.find((f) => f.q === q)).filter(
  (f): f is Faq => Boolean(f),
);
