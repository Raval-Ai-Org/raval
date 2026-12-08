// Content for /about. Grounded in what the site already says about the product. No invented people, customers or milestones.

export const STATS = [
  { value: "4", label: "marketing brains in every plan" },
  { value: "3", label: "AI engines tracked: ChatGPT, Gemini, Perplexity" },
  { value: "1", label: "workspace from brand scan to published post" },
];

export const BRAINS = [
  {
    name: "Brand Brain",
    tag: "Never off-voice",
    icon: "/brains/brand.svg",
    text: "Holds your voice, positioning and the rules you never want broken, so everything Mellox makes still sounds like you.",
  },
  {
    name: "Customer Brain",
    tag: "Never generic",
    icon: "/brains/customer.svg",
    text: "Reads real intent and buying signal, so every draft is written for an actual person, not a stand-in for one.",
  },
  {
    name: "Competitor Brain",
    tag: "Never blindsided",
    icon: "/brains/competitor.svg",
    text: "Tracks how rivals show up in AI answers and points at the gap most worth closing next.",
  },
  {
    name: "Market Brain",
    tag: "Never stale",
    icon: "/brains/market.svg",
    text: "Scans the wider category for shifts and openings, so your strategy keeps moving instead of quietly going stale.",
  },
];

export const PRINCIPLES = [
  {
    n: "01",
    title: "Be recommended, not just ranked",
    body: "People now ask an AI instead of scrolling a results page. We build for being named in the answer, not only for a blue link.",
  },
  {
    n: "02",
    title: "Close the loop",
    body: "Seeing a problem is only half the job. Mellox turns every visibility gap into a drafted fix you can approve and publish in the same place.",
  },
  {
    n: "03",
    title: "You stay in control",
    body: "Every draft lands in an approval queue. Nothing is scheduled or published until a person reviews and confirms it.",
  },
  {
    n: "04",
    title: "Honest by default",
    body: "Prices are on the page, the price of every job shows before you run it, and our comparison tells you where we do not win.",
  },
];

export const STEPS = [
  { title: "Learn", text: "Paste a link and Mellox extracts your positioning, tone and audience into a living Brand DNA." },
  { title: "Plan and create", text: "Describe your goals once. Mellox maps weeks of content and drafts each piece in your voice." },
  { title: "Publish", text: "Native posts for LinkedIn, X, Instagram, TikTok and more, on your schedule, after your approval." },
  { title: "Get cited", text: "AEO articles and technical fixes help AI engines quote your site, then every metric is unified in one snapshot." },
];

export const STACK_REPLACED = [
  "Strategy doc",
  "Content tool",
  "Scheduler",
  "SEO checker",
  "Analytics dashboard",
];

export const AUDIENCES = [
  {
    title: "Startups and founders",
    body: "A full marketing function without hiring one. Strategy, content and distribution from day one.",
    cta: { label: "Get started", href: "https://app.mellox.ai" },
  },
  {
    title: "Marketing agencies",
    body: "Run every client brand from one command deck instead of a login per client, per tool.",
    cta: { label: "See agency plan", href: "/pricing" },
  },
  {
    title: "Businesses",
    body: "A shared workspace that keeps strategy, drafts and approvals in one place for the whole team.",
    cta: { label: "Compare tools", href: "/compare" },
  },
  {
    title: "Personal brands and creators",
    body: "Content and visibility tools sized for one consistent voice, not a corporate content calendar.",
    cta: { label: "Get started", href: "https://app.mellox.ai" },
  },
];

/** A piece of bio text: plain, or a link. */
export type BioPart = string | { text: string; href: string };

export type Award = { title: string; sub: string; href?: string; /** shows the Claude mark and the Claude Partner Badge label */ claude?: boolean };

export type SocialKind = "linkedin" | "x" | "instagram" | "youtube" | "tiktok" | "facebook" | "github" | "web";
/** A social icon. An icon with no address yet is left out of the page until one is added. */
export type Social = { kind: SocialKind; href?: string };

export type Founder = {
  name: string;
  /** their role at Mellox */
  role: string;
  photo: string;
  /** width of the photo in px; the CEO's is a little larger */
  photoSize: number;
  accent: string;
  bio: BioPart[];
  socials: Social[];
  awards: Award[];
};

export const FOUNDERS: Founder[] = [
  {
    name: "Zain Mudassar Iqbal",
    role: "Founder and CEO",
    photo: "/about/zain-new.webp",
    photoSize: 400,
    accent: "#cbe960",
    bio: [
      "AI and machine learning engineer and product builder. Zain founded Mellox to build the marketing intelligence layer for the AI era, and leads the company's vision, product direction and partnerships.",
    ],
    // These point at the Mellox company accounts until Zain's own profile addresses are added. GitHub has no address yet.
    socials: [
      { kind: "linkedin", href: "https://www.linkedin.com/company/mellox/" },
      { kind: "x", href: "https://x.com/mellox_ai" },
      { kind: "instagram", href: "https://www.instagram.com/mellox.ai/" },
      { kind: "youtube", href: "https://www.youtube.com/channel/UCUc41UqAxB9j4JZRqpqrETQ" },
      { kind: "tiktok", href: "https://www.tiktok.com/@mellox.ai" },
      { kind: "facebook", href: "https://www.facebook.com/melloxai" },
      { kind: "web", href: "https://mellox.ai" },
      { kind: "github" },
    ],
    awards: [
      { title: "30 Under 30", sub: "Connected Pakistan, awardee" },
      { title: "Spark Tank", sub: "Incubated" },
      { title: "P@SHA ICT Awards", sub: "Finalist" },
    ],
  },
  {
    name: "Muhammad Umar Riaz",
    role: "Co-Founder and CTO",
    photo: "/about/umar.webp",
    photoSize: 350,
    accent: "#4f8bff",
    bio: [
      "A great AI engineer and designer who has worked with clients across the USA, Australia and Bahrain. Founder and CEO of ",
      { text: "AntroSys", href: "https://www.antrosys.com" },
      ", and co-founder and CTO of Mellox, where he leads product and platform engineering.",
    ],
    socials: [
      { kind: "linkedin", href: "https://www.linkedin.com/in/uncodedumar/" },
      { kind: "instagram", href: "https://www.instagram.com/umar.dominus/" },
      { kind: "web", href: "https://www.antrosys.com" },
    ],
    awards: [
      { title: "Claude Partner Network", sub: "AntroSys, Anthropic partner", claude: true },
      { title: "P@SHA ICT Awards", sub: "Finalist" },
    ],
  },
];
