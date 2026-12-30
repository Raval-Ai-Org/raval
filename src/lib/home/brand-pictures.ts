// The pictures Home and Create show on their cards, chosen per brand: its own
// finished posts first, then its product photos, then examples Mellox made for
// the same kind of business. Pure and browser-safe; it only picks, it never
// reads or makes anything.
//
// The choice turns every day (seeded by workspace and date) and no picture is
// used twice on one screen while there are others to show.
import { suggestCreators, STOCK_CREATORS, creatorPhotoPath } from "@/lib/ugc/creators";
import { industryOf, type IndustryId } from "@/lib/studio/knowledge/industries";
import type { IdeaPicture } from "@/lib/studio/idea-visuals";

/** `name`: the product in the photo. */
export type OwnPicture = { url: string; from: "post" | "product"; name?: string };

/** `whole`: a finished post, shown uncropped over a soft copy of itself. */
export type CardPicture = { src: string; whole?: boolean; at?: string };

export type PictureFacts = {
  brandName?: string | null;
  industry?: string | null;
  products?: string | null;
  audience?: string | null;
  about?: string | null;
};

/** The cards whose picture follows the brand (the rest are drawn). */
export const PICTURE_CARDS = [
  "product",
  "animate",
  "carousel",
  "article",
  "post",
  "story",
  "photo",
  "ad",
  "motion",
  "more",
] as const;
export type PictureCard = (typeof PICTURE_CARDS)[number];
/** Always a filmed scene: a creator, someone's own clips, a phone video. */
export type SceneCard = "creator" | "clips" | "slideshow" | "idea";

export type BrandPictures = {
  /**
   * What the idea cards may use: product photos by name, a few of its own posts,
   * then filmed scenes that suit the trade (no other brand's words or logo).
   */
  ideas: IdeaPicture[];
  cards: Record<PictureCard | SceneCard, CardPicture>;
  /** The headline on the drawn article. */
  headline: string;
};

const wall = (name: string) => `/Home/wall/${name}.webp`;
const scene = (name: string) => `/ugc-formats/${name}.jpg`;

type Pool = {
  pictures: string[];
  reels: string[];
  headline: string;
};

const POOLS = {
  food: {
    pictures: ["burger-2", "burger-4", "burger-6", "burger-1", "burger-5", "burger-3"],
    reels: ["cook-with-me", "try-test", "asmr-hands", "walk-and-talk", "sidewalk-quiz"],
    headline: "What goes into every plate",
  },
  sweets: {
    pictures: ["wagashi-box-1", "wagashi-sweet-1", "burger-1", "burger-5", "burger-2", "burger-4"],
    reels: ["asmr-hands", "try-test", "cook-with-me", "subway-interview", "walk-and-talk"],
    headline: "Made by hand, every morning",
  },
  beauty: {
    pictures: [
      "sunscreen-5",
      "shampoo-1",
      "sunscreen-3",
      "nail-fit-1",
      "sunscreen-1",
      "sunscreen-6",
    ],
    reels: ["grwm", "mirror-routine", "ask-the-pro", "honest-review", "hot-take"],
    headline: "A simple routine that works",
  },
  style: {
    pictures: [
      "see-the-product",
      "sunscreen-2",
      "nail-fit-1",
      "shampoo-1",
      "sunscreen-4",
      "swim-1",
    ],
    reels: ["mirror-routine", "unboxing", "pack-order", "hot-take", "sidewalk-quiz"],
    headline: "How to wear it, three ways",
  },
  build: {
    pictures: ["build-1", "build-5", "build-3", "build-4", "build-2", "build-6"],
    reels: ["founder-story", "ask-the-pro", "expectation-reality", "two-roles", "news-desk"],
    headline: "From first plan to handover",
  },
  learn: {
    pictures: ["classes-2", "swim-1", "classes-1", "classes-4", "classes-3", "classes-6"],
    reels: ["news-desk", "three-reasons", "sidewalk-quiz", "podcast-clip", "day-in-life"],
    headline: "How to learn it faster",
  },
  active: {
    pictures: [
      "swim-1",
      "marketing-that-moves",
      "sunscreen-2",
      "see-the-product",
      "classes-3",
      "sunscreen-6",
    ],
    reels: ["day-in-life", "three-reasons", "hot-take", "before-after", "walk-and-talk"],
    headline: "Start small, keep going",
  },
  money: {
    pictures: ["wallet-3", "finance-2", "wallet-1", "finance-3", "wallet-4", "finance-6"],
    reels: ["news-desk", "office-skit", "car-confessional", "three-reasons", "podcast-clip"],
    headline: "Make better sense of your money",
  },
  tech: {
    pictures: ["wallet-3", "see-the-product", "finance-1", "finance-2", "wallet-1", "classes-1"],
    reels: ["office-skit", "news-desk", "podcast-clip", "call-skit", "pov-skit"],
    headline: "The faster way to get it done",
  },
  travel: {
    pictures: ["marketing-that-moves", "swim-1", "build-5", "sunscreen-6", "burger-4", "build-2"],
    reels: ["walk-and-talk", "day-in-life", "hot-take", "subway-interview", "car-confessional"],
    headline: "Three days, done properly",
  },
  service: {
    pictures: [
      "marketing-that-moves",
      "finance-3",
      "build-2",
      "see-the-product",
      "finance-6",
      "classes-1",
    ],
    reels: ["founder-story", "ask-the-pro", "podcast-clip", "call-skit", "office-skit"],
    headline: "What to ask before you start",
  },
} satisfies Record<string, Pool>;
export type PoolId = keyof typeof POOLS;

const BY_INDUSTRY: Partial<Record<IndustryId, PoolId>> = {
  ai: "tech",
  finance: "money",
  saas: "tech",
  fashion: "style",
  beauty: "beauty",
  restaurant: "food",
  cafe: "sweets",
  "real-estate": "build",
  education: "learn",
  fitness: "active",
  healthcare: "service",
  professional: "service",
  automotive: "service",
  travel: "travel",
  hospitality: "travel",
  agency: "service",
  b2b: "service",
  grocery: "sweets",
};

/** Kinds of business the industry playbooks don't name on their own. */
const BY_WORD: [RegExp, PoolId][] = [
  [
    /\b(construction|contractor|builder|architect\w*|interior\w*|plumb\w*|roofing|hvac)\b/i,
    "build",
  ],
  [/\b(nails?|barber|cosmetics?|perfumes?)\b/i, "beauty"],
  [/\b(jewel\w*|watch(es)?|shoes|sneakers|eyewear|accessories)\b/i, "style"],
  [/\b(restaurant|burgers?|pizza|food|catering|grill)\b/i, "food"],
  [/\b(coffee|bakery|cakes?|chocolate|desserts?|sweets)\b/i, "sweets"],
  [/\b(software|app|platform|electronics|gadgets?)\b/i, "tech"],
];

/** Which examples suit the brand; null when nothing says what it does. */
export function poolFor(facts: PictureFacts): PoolId | null {
  const line = (facts.industry ?? "").trim();
  const word = BY_WORD.find(([re]) => re.test(line));
  if (word) return word[1];
  const hit = industryOf(line, [facts.products, facts.about].filter(Boolean).join(" "));
  const pool = hit ? BY_INDUSTRY[hit.id] : undefined;
  if (pool) return pool;
  return BY_WORD.find(([re]) => re.test(facts.products ?? ""))?.[1] ?? null;
}

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The same list, starting somewhere else. */
function turn<T>(list: readonly T[], by: number): T[] {
  if (!list.length) return [];
  const n = by % list.length;
  return [...list.slice(n), ...list.slice(0, n)];
}

/** Two of each kind of business, for a brand Mellox knows nothing about yet. */
function mixed(seed: number): Pool {
  const ids = turn(Object.keys(POOLS) as PoolId[], seed);
  const pictures = [0, 1].flatMap((i) => ids.map((id) => POOLS[id].pictures[i]));
  return {
    pictures: [...new Set(pictures)],
    reels: turn(["cook-with-me", "storytime", "subway-interview", "unboxing", "grwm"], seed),
    headline: "The story behind what we make",
  };
}

/** Scenes cut into two or three frames are too busy behind a headline. */
const SPLIT_SCENES = new Set([
  "cook-with-me",
  "day-in-life",
  "expectation-reality",
  "before-after",
  "podcast-clip",
  "three-reasons",
  "unboxing",
  "pack-order",
  "call-skit",
  "honest-review",
  // A product close-up: it would pass for the brand's own.
  "asmr-hands",
]);

/** Where a filmed face or hand sits in its picture. */
const HEAD = "50% 20%";

export function brandPictures(input: {
  workspaceId: string;
  /** Local day, "2026-12-24": tomorrow shows others. */
  day: string;
  facts: PictureFacts;
  own?: readonly OwnPicture[] | null;
}): BrandPictures {
  // Days since 1970 turn the lists one step a day; the workspace sets where they start.
  const day = Math.floor(Date.parse(`${input.day}T00:00:00Z`) / 86_400_000) || 0;
  const seed = (hash(input.workspaceId) % 9973) + day;
  const id = poolFor(input.facts);
  const pool: Pool = id ? POOLS[id] : mixed(seed);

  const seen = new Set<string>();
  const own = (input.own ?? []).filter((p) => p.url && !seen.has(p.url) && seen.add(p.url));
  const posts = turn(
    own.filter((p) => p.from === "post"),
    seed,
  ).map((p) => p.url);
  const products = turn(
    own.filter((p) => p.from === "product"),
    seed,
  ).map((p) => p.url);
  const examples = turn(pool.pictures, seed).map(wall);

  const used = new Set<string>();
  const next = (...lists: string[][]): CardPicture => {
    const all = lists.flat();
    // Everything was shown once: start over rather than leave a card empty.
    const src = all.find((s) => !used.has(s)) ?? all[(used.size + seed) % all.length];
    used.add(src);
    return { src, whole: true };
  };

  const cards = {} as BrandPictures["cards"];
  for (const card of PICTURE_CARDS)
    cards[card] =
      card === "product" || card === "photo"
        ? next(products, posts, examples)
        : next(posts, products, examples);

  const faces = suggestCreators(
    {
      industry: input.facts.industry ?? undefined,
      audience: input.facts.audience ?? undefined,
      products: input.facts.products ? [input.facts.products] : undefined,
    },
    4,
  ).filter((c) => creatorPhotoPath(c));
  const anyone = STOCK_CREATORS.map((c) => c.id).filter((c) => creatorPhotoPath(c));
  const face = turn(faces.length ? faces : anyone, seed)[0];
  const reels = turn(pool.reels, seed).map(scene);

  cards.creator = {
    src: (face && creatorPhotoPath(face)) || "/creators/amara.jpg",
    at: "50% 15%",
  };
  cards.clips = { src: reels[0], at: HEAD };
  cards.idea = { src: reels[1], at: HEAD };
  cards.slideshow = { src: reels[2], at: HEAD };

  const brand = (input.facts.brandName ?? "").replace(/\s+/g, " ").trim();
  return {
    ideas: [
      ...own
        .filter((p) => p.from === "product")
        .map((p) => ({ src: p.url, from: "product" as const, name: p.name })),
      ...posts.slice(0, 4).map((src) => ({ src, from: "post" as const })),
      ...turn(
        pool.reels.filter((r) => !SPLIT_SCENES.has(r)),
        seed,
      ).map((r) => ({ src: scene(r), from: "scene" as const })),
    ],
    cards,
    headline:
      own.length && brand && brand.length <= 24 ? `The story behind ${brand}` : pool.headline,
  };
}
