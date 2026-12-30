// How an idea looks before anything is made: which of the drawn layouts a card
// uses, in which tone, with which of the brand's pictures. Pure and free: the
// drawing is code (`IdeaVisual.tsx`), so a card costs no model call and no
// credits, and it is always in the brand's own colour.
import type { ComingUp } from "./moments";
import { comingUpLabel, momentBrief } from "./moments";
import type { StudioIdea } from "./ideas";

/** A picture a card may use. `scene`: a filmed scene with no brand or words in it. */
export type IdeaPicture = { src: string; from: "product" | "post" | "scene"; name?: string };

export const IDEA_LAYOUTS = [
  "cover",
  "split",
  "arch",
  "circle",
  "frame",
  "phone",
  "poster",
  "burst",
  "quote",
  "list",
  "stack",
  "calendar",
  "chart",
  "search",
  "chat",
  "versus",
  "page",
  "ticket",
] as const;
export type IdeaLayout = (typeof IDEA_LAYOUTS)[number];
export type IdeaTone = "solid" | "tint" | "night";

export type IdeaVisualPlan = { layout: IdeaLayout; tone: IdeaTone; picture?: IdeaPicture };

type VisualIdea = Pick<StudioIdea, "id" | "title" | "type" | "source" | "date">;

/** Layouts that are nothing without a picture. */
const NEEDS_PICTURE: readonly IdeaLayout[] = ["cover", "split", "arch", "circle", "frame"];
const PRODUCT: readonly IdeaLayout[] = ["arch", "split", "circle", "cover"];
const ANY: readonly IdeaLayout[] = ["poster", "burst", "quote", "stack"];
const COUNTED = /^(\d+|two|three|four|five|six|seven|top)\b/i;
const AGAINST = /\b(vs\.?|versus|instead of|myths?|before you|not just)\b/i;

/** Which layouts say what this idea is, best first. */
export function layoutsFor(idea: VisualIdea, picture?: IdeaPicture): IdeaLayout[] {
  const out: IdeaLayout[] = [];
  if (idea.source === "season") out.push(...(idea.date ? (["calendar"] as const) : []), "burst");
  if (idea.type === "video" || idea.type === "script" || idea.type === "story") out.push("phone");
  if (picture?.from === "product") out.push(...PRODUCT);
  if (/\?\s*$/.test(idea.title)) out.push("chat", "search");
  if (idea.source === "competitor" || AGAINST.test(idea.title)) out.push("versus");
  if (COUNTED.test(idea.title)) out.push("list");
  if (idea.type === "carousel") out.push("stack", "list");
  if (idea.source === "trend" || idea.source === "radar") out.push("chart", "search");
  if (idea.type === "article") out.push("page", "search");
  if (idea.type === "ad") out.push("ticket");
  if (picture?.from === "scene") out.push("cover", "split");
  if (picture?.from === "post") out.push("frame");
  out.push(...ANY);
  return [...new Set(out)].filter((l) => picture || !NEEDS_PICTURE.includes(l));
}

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2);

/** The idea names this product: every word of its name is in the title. */
function names(title: string, name?: string): boolean {
  const own = words(name ?? "");
  const said = new Set(words(title));
  return own.length > 0 && own.every((w) => said.has(w));
}

const TONES: Record<IdeaLayout, IdeaTone[]> = {
  cover: ["night"],
  split: ["solid", "night"],
  arch: ["tint"],
  circle: ["solid", "tint"],
  frame: ["tint", "night"],
  phone: ["night", "solid"],
  poster: ["solid", "night"],
  burst: ["solid", "tint"],
  quote: ["tint", "solid"],
  list: ["night", "tint"],
  stack: ["solid", "tint"],
  calendar: ["tint", "solid"],
  chart: ["tint", "night"],
  search: ["solid", "tint"],
  chat: ["tint", "solid"],
  versus: ["solid"],
  page: ["tint", "solid"],
  ticket: ["solid", "night"],
};

/** Ideas any business can use (`starterIdeas`). */
const GENERAL = "starter:any:";

/** No layout comes back within this many cards while there is another that fits. */
const APART = 5;

/**
 * A plan per idea, in order. Ideas already planned keep theirs, so a card never
 * changes under a finger when more ideas join. A product's photo goes only to
 * an idea that names it; the rest take turns, no picture twice in a row of cards.
 */
export function planIdeaVisuals(
  ideas: readonly VisualIdea[],
  pictures: readonly IdeaPicture[],
  before: ReadonlyMap<string, IdeaVisualPlan> = new Map(),
): Map<string, IdeaVisualPlan> {
  const plans = new Map(before);
  const used = new Set([...before.values()].flatMap((p) => (p.picture ? [p.picture.src] : [])));
  let last = [...before.values()];
  const free = (from: IdeaPicture["from"]) =>
    pictures.find((p) => p.from === from && !used.has(p.src));
  for (const idea of ideas) {
    if (plans.has(idea.id)) continue;
    const filmed = idea.type === "video" || idea.type === "script" || idea.type === "story";
    const picture =
      pictures.find((p) => p.from === "product" && names(idea.title, p.name)) ??
      // A scene shows people, not this brand's things: only on a filmed idea or a
      // general one, never where it could pass for the product or the subject.
      (filmed || idea.id.startsWith(GENERAL) ? free("scene") : undefined) ??
      (idea.source !== "season" && !idea.id.startsWith("starter:") && !last.at(-1)?.picture
        ? free("post")
        : undefined);
    const fits = layoutsFor(idea, picture);
    const recent = last.slice(-APART);
    const layout =
      fits.find((l) => !recent.some((p) => p.layout === l)) ??
      IDEA_LAYOUTS.find(
        (l) => ANY.includes(l) && l !== recent.at(-1)?.layout && l !== recent.at(-2)?.layout,
      )!;
    const tones = TONES[layout];
    const tone = tones.find((t) => t !== recent.at(-1)?.tone) ?? tones[0];
    const shown = layout === "phone" || NEEDS_PICTURE.includes(layout) ? picture : undefined;
    if (shown) used.add(shown.src);
    const plan: IdeaVisualPlan = { layout, tone, ...(shown ? { picture: shown } : {}) };
    plans.set(idea.id, plan);
    last = [...last, plan];
  }
  return plans;
}

/**
 * Ideas ready the moment the deck opens, with no model call: the brand's next
 * dates, its products, then what every business can truly show. They claim
 * nothing; a brief only says what to look at.
 */
export function starterIdeas(input: {
  brandName?: string | null;
  products?: readonly string[] | null;
  comingUp?: readonly ComingUp[] | null;
}): StudioIdea[] {
  const brand = input.brandName?.replace(/\s+/g, " ").trim() || "";
  const us = brand && brand.length <= 24 ? brand : "us";
  const idea = (
    id: string,
    type: StudioIdea["type"],
    source: StudioIdea["source"],
    title: string,
    why: string,
    brief: string,
    date?: string,
  ): StudioIdea => ({
    id: `starter:${id}`,
    type,
    source,
    title,
    why,
    brief,
    platforms: [],
    ...(date ? { date } : {}),
  });
  const moments = (input.comingUp ?? [])
    .slice(0, 2)
    .map((m) =>
      idea(
        `${m.id}:${m.date}`,
        "image",
        "season",
        comingUpLabel(m),
        "Coming up",
        momentBrief(m),
        m.date,
      ),
    );
  const products = [
    ...new Set((input.products ?? []).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)),
  ]
    .slice(0, 3)
    .map((p, i) =>
      idea(
        `product:${p.toLowerCase()}`,
        i === 1 ? "carousel" : "image",
        "pillar",
        [`A closer look at ${p}`, `Three things to know about ${p}`, `Why people pick ${p}`][i],
        "From your products",
        [
          `Show ${p} up close: the one detail people notice first, and what it is for. Use only the facts we have about it.`,
          `Three useful things to know about ${p} before choosing it, one per slide. Use only the facts we have about it.`,
          `One clear reason someone would choose ${p}, shown in a real moment of use. Use only the facts we have about it.`,
        ][i],
      ),
    );
  const always = [
    idea(
      "any:ask",
      "carousel",
      "pillar",
      "What do people ask us most?",
      "Answers sell quietly",
      `Answer the question customers ask ${brand || "the brand"} most often, plainly and usefully, one step per slide.`,
    ),
    idea(
      "any:behind",
      "video",
      "pillar",
      us === "us" ? "A day behind the scenes" : `Behind the scenes at ${us}`,
      "People like to see the work",
      `A short look at how the work is really done at ${brand || "the business"}: one real moment from the day, hands and faces, no staging.`,
    ),
    idea(
      "any:first-time",
      "image",
      "pillar",
      "New here? Start with this",
      "For first-time customers",
      `Tell someone who has just found ${brand || "the brand"} the one best place to start, and why.`,
    ),
    idea(
      "any:why",
      "image",
      "pillar",
      us === "us" ? "Why we do this" : `Why ${us} exists`,
      "Your story",
      `Say in one line why ${brand || "the brand"} does what it does, using only what the brand has said about itself.`,
    ),
    idea(
      "any:mistakes",
      "carousel",
      "pillar",
      "Three mistakes to avoid",
      "Worth saving",
      `Three common mistakes people make in ${brand ? `${brand}'s` : "this"} field and what to do instead, one per slide.`,
    ),
  ];
  // Dates and products take turns, so the deck never opens on three of a kind.
  const mixed: StudioIdea[] = [];
  for (let i = 0; i < Math.max(moments.length, products.length, always.length); i++)
    mixed.push(...[products[i], moments[i], always[i]].filter((x): x is StudioIdea => !!x));
  return mixed;
}
