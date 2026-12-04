// Seasonal campaign kinds (Round 10): the big dates of the year, each run the
// way a senior social media manager runs it in the markets that mark it.
// Sales go teaser → launch → last chance → thanks; Ramadan, Eid and national
// days lead with the greeting. Suggested from the moments calendar
// (suggest.ts, `seasonalKindFor`). Ids are stored: add, never rename.
// Pure and browser-safe.
import type { Playbook, PlaybookPhase } from "./playbooks";

const NO_INVENTED =
  "Use only the offer, prices, dates, names and facts the brief gives. Never invent a discount, a deadline, a quote or a number.";
const REAL_URGENCY = "Only say it ends when the brief gives an end. No fake countdowns.";

type PhaseDraft = Omit<PlaybookPhase, "media"> & { media?: PlaybookPhase["media"] };
const ph = (p: PhaseDraft): PlaybookPhase => ({ media: ["any"], ...p });

/** A sale around a date: teaser → launch → last chance → thanks. */
function saleKind(args: {
  id: string;
  label: string;
  line: string;
  icon: string;
  weeks?: number;
  afterDays?: number;
  teaser: string;
  launch: string;
  rules?: string[];
}): Playbook {
  return {
    id: args.id,
    label: args.label,
    line: args.line,
    icon: args.icon,
    group: "season",
    defaultWeeks: args.weeks ?? 3,
    afterDays: args.afterDays ?? 4,
    pace: "push",
    goal: "sales",
    needs: { keyDate: true, link: true, product: false, media: false },
    phases: [
      ph({
        id: "teaser",
        label: "Teaser",
        when: "before",
        share: 2,
        purpose: args.teaser,
        aims: ["send", "reply", "save"],
        formats: ["image", "story", "social"],
        deliverable: "teaser",
        hooks: ["curiosity", "callout", "question"],
        story: "countdown",
        media: ["detail", "hero"],
        cta: "soft",
      }),
      ph({
        id: "launch",
        label: "Launch",
        when: "day",
        share: 1,
        purpose: args.launch,
        aims: ["act", "send"],
        formats: ["image", "carousel", "video"],
        deliverable: "promo-offer",
        hooks: ["claim", "result", "right-now"],
        story: "offer",
        media: ["hero"],
        cta: "link",
      }),
      ph({
        id: "last-chance",
        label: "Last chance",
        when: "after",
        share: 2,
        purpose:
          "The real end of the offer from the brief: what's left, best picks, the link. No fake urgency.",
        aims: ["act", "save"],
        formats: ["carousel", "image", "story"],
        deliverable: "feature-board",
        hooks: ["callout", "howto"],
        story: "countdown",
        media: ["hero", "detail"],
        cta: "link",
      }),
      ph({
        id: "thanks",
        label: "Thanks",
        when: "after",
        share: 1,
        purpose: "Thank the people who came, show what the community loved, close it warmly.",
        aims: ["relate"],
        formats: ["image", "social"],
        deliverable: "brand-moment",
        hooks: ["lesson", "scene"],
        story: null,
        media: ["people", "any"],
        cta: "none",
      }),
    ],
    rules: [NO_INVENTED, REAL_URGENCY, ...(args.rules ?? [])],
  };
}

/** A greeting-first season: prepare → greeting on the day → the season → thanks. */
function greetingKind(args: {
  id: string;
  label: string;
  line: string;
  icon: string;
  weeks: number;
  afterDays: number;
  goal: Playbook["goal"];
  prepare: string;
  day: string;
  season: string;
  seasonCta: PlaybookPhase["cta"];
  rules: string[];
}): Playbook {
  return {
    id: args.id,
    label: args.label,
    line: args.line,
    icon: args.icon,
    group: "season",
    defaultWeeks: args.weeks,
    afterDays: args.afterDays,
    pace: "steady",
    goal: args.goal,
    needs: { keyDate: true, link: false, product: false, media: false },
    phases: [
      ph({
        id: "prepare",
        label: "Getting ready",
        when: "before",
        share: 2,
        purpose: args.prepare,
        aims: ["save", "send", "relate"],
        formats: ["carousel", "image", "story"],
        deliverable: "tips",
        hooks: ["howto", "scene", "question"],
        story: "tip",
        media: ["place", "people", "detail"],
        cta: "soft",
      }),
      ph({
        id: "greeting",
        label: "The greeting",
        when: "day",
        share: 1,
        purpose: args.day,
        aims: ["relate", "send"],
        formats: ["image", "video"],
        deliverable: "greeting",
        hooks: ["scene"],
        story: "behind",
        media: ["people", "place", "any"],
        cta: "none",
      }),
      ph({
        id: "season",
        label: "The season",
        when: "after",
        share: 2,
        purpose: args.season,
        aims: ["save", "act", "relate"],
        formats: ["carousel", "image", "video"],
        deliverable: args.seasonCta === "link" ? "promo-offer" : "tips",
        hooks: ["howto", "callout", "scene"],
        story: args.seasonCta === "link" ? "offer" : "question",
        media: ["hero", "people", "any"],
        cta: args.seasonCta,
      }),
      ph({
        id: "thanks",
        label: "Thanks",
        when: "after",
        share: 1,
        purpose: "Thank the community gently and close the season.",
        aims: ["relate"],
        formats: ["image", "social"],
        deliverable: "brand-moment",
        hooks: ["lesson", "scene"],
        story: null,
        media: ["people", "any"],
        cta: "none",
      }),
    ],
    rules: [NO_INVENTED, ...args.rules],
  };
}

export const SEASONAL_PLAYBOOKS: readonly Playbook[] = [
  saleKind({
    id: "black-friday",
    label: "Black Friday",
    line: "Announce early, open strong, end on the real date.",
    icon: "Tag",
    teaser:
      "Tell followers first that the Black Friday offer is coming and when; let them save the date. Never show a price the brief doesn't give.",
    launch: "It's on: the exact offer and terms from the brief, the products it covers, the link.",
    rules: ["Never call it 'the biggest sale ever' unless the brief says so."],
  }),
  saleKind({
    id: "white-friday",
    label: "White Friday",
    line: "The Gulf's big November sale week, done right.",
    icon: "Tag",
    teaser:
      "White Friday (Yellow Friday) is coming: when it starts and what to watch for. Never show a price the brief doesn't give.",
    launch: "The White Friday offer is live: exact terms, the products, the link.",
    rules: [
      "Call it White Friday, never Black Friday.",
      "Modest imagery; never the national flag on a sale graphic.",
    ],
  }),
  greetingKind({
    id: "ramadan",
    label: "Ramadan",
    line: "Be useful through the month, greet with care.",
    icon: "Moon",
    weeks: 2,
    afterDays: 28,
    goal: "engagement",
    prepare:
      "Help people get ready: Ramadan opening hours, iftar or suhoor ideas, what changes in the service, gift sets for later. Calm, useful, no hard sell.",
    day: "A respectful 'Ramadan Kareem' from the brand. A greeting only, no offer.",
    season:
      "Through the month: useful content for changed routines (late hours, iftar, giving, family time). An offer only if the brief gives one, framed as service.",
    seasonCta: "soft",
    rules: [
      "Ramadan is reflective: never a discount by default, never party visuals or music.",
      "Food and drink only after sunset (iftar or suhoor), never shown as daytime fun.",
      "Modest dress; never depict a prophet in any form.",
    ],
  }),
  greetingKind({
    id: "eid",
    label: "Eid",
    line: "Gift guides before, a warm greeting on the day.",
    icon: "Moon",
    weeks: 2,
    afterDays: 3,
    goal: "sales",
    prepare:
      "Before Eid: gift ideas, outfits, sweets, order-by dates and opening hours from the brief. Joyful and practical.",
    day: "Eid Mubarak from the brand: family, generosity, celebration. The greeting first, no offer on the day's art.",
    season: "The days after: the Eid offer from the brief (if any), visits, gifts, thanks.",
    seasonCta: "link",
    rules: [
      "Modest imagery, no alcohol.",
      "Use the local name the brief gives (Hari Raya, Lebaran, Bayram).",
    ],
  }),
  {
    ...saleKind({
      id: "christmas",
      label: "Christmas",
      line: "Gift guides, delivery dates, a warm greeting.",
      icon: "Gift",
      weeks: 5,
      afterDays: 6,
      teaser:
        "Gift guides and ideas from the brand's own products, with the last order dates the brief gives.",
      launch: "A warm Christmas greeting with the offer from the brief, if any; mostly a wish.",
      rules: ["Where it's summer at Christmas (AU, NZ, ZA, South America), show summer, not snow."],
    }),
    pace: "steady",
  },
  greetingKind({
    id: "new-year",
    label: "New Year",
    line: "Look back, wish well, start fresh.",
    icon: "Sparkles",
    weeks: 2,
    afterDays: 10,
    goal: "engagement",
    prepare:
      "Look back at the brand's year with the facts the brief gives: what was made, who was served, thanks.",
    day: "A happy new year from the brand: short, warm, with the new year's number.",
    season:
      "Fresh starts: goals, routines and how the brand helps with them. The offer only if the brief gives one.",
    seasonCta: "soft",
    rules: ["No numbers about the year the brief doesn't give."],
  }),
  {
    ...saleKind({
      id: "back-to-school",
      label: "Back to school",
      line: "Checklists, routines and the offer before term starts.",
      icon: "GraduationCap",
      weeks: 4,
      afterDays: 7,
      teaser: "A practical back-to-school checklist with the brand's products or services in it.",
      launch:
        "The first week of school: the back-to-school offer from the brief, routines that help.",
      rules: ["Use the country's own school start the brief gives."],
    }),
    pace: "steady",
  },
  {
    ...saleKind({
      id: "valentines",
      label: "Valentine's",
      line: "Gift ideas for couples, friends and yourself.",
      icon: "Heart",
      weeks: 2,
      afterDays: 1,
      teaser:
        "Gift ideas from the brand: for a partner, friends (Galentine's) or yourself. Order-by dates from the brief.",
      launch: "Valentine's Day: a warm wish and the offer from the brief, if any.",
      rules: ["Don't assume everyone is in a couple; keep it inclusive."],
    }),
    pace: "steady",
  },
  greetingKind({
    id: "national-day",
    label: "National day",
    line: "Pride in the place you serve, done respectfully.",
    icon: "Flag",
    weeks: 2,
    afterDays: 3,
    goal: "engagement",
    prepare: "The brand's own story in the country: its people, customers, places and craft.",
    day: "A national-day greeting in the day's colours, from the brand's own people.",
    season: "A thank-you to customers here; a national-day offer only if the brief gives one.",
    seasonCta: "soft",
    rules: [
      "Never alter, crop or recolour the flag; never print it on a product or a sale graphic.",
      "The Saudi flag carries the Shahada: never in a sale post or on a product.",
    ],
  }),
  saleKind({
    id: "singles-day",
    label: "11.11 / 12.12",
    line: "The marketplace mega-sale days, planned early.",
    icon: "Tag",
    weeks: 3,
    afterDays: 2,
    teaser:
      "11.11 is coming: what will be on offer and when; ask people to add to cart or follow the store.",
    launch: "11.11 is live: the exact offer from the brief, best sellers, the link.",
  }),
  saleKind({
    id: "summer-sale",
    label: "Summer sale",
    line: "The season's sale, from first notice to final hours.",
    icon: "Sun",
    weeks: 2,
    afterDays: 10,
    teaser: "The summer sale starts soon: when, and what kind of things will be in it.",
    launch: "The summer sale is on: exact terms from the brief, best picks, the link.",
    rules: [
      "Where sale dates are set by law (France, Belgium, Italy), use the brief's dates only.",
    ],
  }),
];
