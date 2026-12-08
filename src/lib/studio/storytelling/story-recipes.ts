// Story sequence recipes: what makes someone tap to the next frame. The Story
// theme (src/lib/stories/frames.ts) still decides each frame's role; a recipe
// is one short fact for the writer about the pull between them.
//
// Pure and browser-safe. Ids are stored: add, never rename.
import type { StoryThemeId } from "@/lib/stories/frames";
import type { GoalId } from "../jobs";
import type { BusinessKind } from "../sectors/kinds";
import { detectDeliverable, type DeliverableId } from "../creative-knowledge";
import { briefLaysOutParts, cut, hash } from "./shared";

export type StoryRecipe = {
  id: string;
  label: string;
  goals: GoalId[];
  themes: StoryThemeId[];
  /** Business kinds it suits; empty means any. */
  kinds: BusinessKind[];
  minFrames: number;
  /** The frames in order, as facts about what each does. */
  flow: string;
  /** Counts down: only with a real date in the brief. */
  needsDate?: boolean;
};

type Row = [
  id: string,
  label: string,
  goals: GoalId[],
  themes: StoryThemeId[],
  minFrames: number,
  flow: string,
];

const ROWS: Row[] = [
  [
    "open-loop",
    "Open loop",
    ["awareness", "engagement", "launch"],
    ["tip", "news", "behind", "repurpose"],
    2,
    "frame 1 opens a gap without answering it; each next frame gives one piece; the last closes it",
  ],
  [
    "problem-fix",
    "Problem then fix",
    ["education", "leads"],
    ["tip", "offer", "repurpose"],
    2,
    "first the problem in the viewer's words, then the fix in order, then one way to act",
  ],
  [
    "this-or-that",
    "Pick one",
    ["engagement"],
    ["question"],
    1,
    "an easy choice between real options the viewer has a view on; they answer by replying",
  ],
  [
    "guess-first",
    "Guess, then see",
    ["engagement", "education", "awareness"],
    ["question", "tip"],
    2,
    "ask them to guess, hold the answer one frame, then reveal it with the reason",
  ],
  [
    "myth-check",
    "Myth check",
    ["education", "engagement"],
    ["tip"],
    2,
    "state a common belief, say whether it holds, show why, then what to do instead",
  ],
  [
    "in-order",
    "Follow the job",
    ["awareness", "leads"],
    ["behind"],
    3,
    "one real job from start to finish, a moment per frame, the finished result last",
  ],
  [
    "before-after",
    "Before and after",
    ["leads", "awareness"],
    ["proof", "behind"],
    2,
    "the starting state first, what was done next, the finished state last; only changes the brand states",
  ],
  [
    "customer-words",
    "Their words",
    ["leads", "offer"],
    ["proof"],
    2,
    "the doubt a customer had, the supplied review or result word for word, then the same next step",
  ],
  [
    "offer-plain",
    "Offer, plainly",
    ["offer", "leads"],
    ["offer"],
    2,
    "what they get first, the real terms next, how to claim it last; no pressure the brief doesn't state",
  ],
  [
    "doubt-removed",
    "One doubt removed",
    ["offer", "leads"],
    ["offer", "proof"],
    3,
    "name the reason people hold back, answer it with a stated fact, then ask for the step",
  ],
  [
    "new-for-you",
    "New, for you",
    ["launch", "awareness"],
    ["news"],
    2,
    "what is new, what it changes in the viewer's day, then where to get it",
  ],
  [
    "teaser",
    "Coming soon",
    ["launch", "awareness", "engagement"],
    ["news", "countdown"],
    2,
    "a close detail first, one more clue next, what to watch for last; no date unless the brief gives one",
  ],
  [
    "countdown",
    "Count down",
    ["launch", "offer"],
    ["countdown", "news", "offer"],
    2,
    "name the brief's date first, what happens then next, how to be ready last; keep that exact date",
  ],
];

export const STORY_RECIPES: readonly StoryRecipe[] = ROWS.map(
  ([id, label, goals, themes, minFrames, flow]) => ({
    id,
    label,
    goals,
    themes,
    kinds: [],
    minFrames,
    flow,
    ...(id === "countdown" ? { needsDate: true } : {}),
  }),
);

const BY_ID = new Map(STORY_RECIPES.map((r) => [r.id, r]));

export function getStoryRecipe(id: string | null | undefined): StoryRecipe | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

const MONTH =
  "(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)";
const DATE = new RegExp(
  [
    `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b`,
    `\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`,
    "\\b\\d{4}-\\d{2}-\\d{2}\\b",
    "\\b\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4}\\b",
    "\\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\b",
  ].join("|"),
  "gi",
);

/** The brief names a day to count down to (not a founding date or a weekly habit). */
export function briefHasDate(brief: string): boolean {
  for (const m of brief.matchAll(DATE)) {
    const before = brief.slice(Math.max(0, m.index - 24), m.index);
    if (!/\b(since|founded|established|est\.?|every|each)\s+(?:\S+\s+){0,2}$/i.test(before))
      return true;
  }
  return false;
}

const NO_RECIPE: ReadonlySet<DeliverableId> = new Set([
  "hiring",
  "greeting",
  "collab",
  "milestone",
  "quote",
]);

export function pickStoryRecipe(args: {
  brief: string;
  goal?: GoalId | null;
  theme?: StoryThemeId | null;
  frameCount: number;
  /** Recipe ids of earlier Stories, newest first. */
  recent?: readonly (string | null | undefined)[];
  seed: string;
  kind?: BusinessKind | null;
}): StoryRecipe | null {
  const brief = args.brief.slice(0, 4000);
  if (briefLaysOutParts(brief)) return null;
  if (NO_RECIPE.has(detectDeliverable({ text: brief }).id)) return null;
  const dated = briefHasDate(brief);
  const used = new Set((args.recent ?? []).filter(Boolean).slice(0, 2));
  const eligible = STORY_RECIPES.filter(
    (r) =>
      args.frameCount >= r.minFrames &&
      !used.has(r.id) &&
      (!args.theme || r.themes.includes(args.theme)) &&
      (!r.kinds.length || !args.kind || r.kinds.includes(args.kind)) &&
      (!r.needsDate || dated),
  );
  // A countdown Story with a real date counts down.
  const countdown = eligible.find((r) => r.needsDate);
  if (args.theme === "countdown" && countdown) return countdown;
  const suited = args.goal ? eligible.filter((r) => r.goals.includes(args.goal!)) : eligible;
  const pool = suited.length ? suited : eligible;
  return pool.length ? pool[hash(`${args.seed}:story`) % pool.length] : null;
}

export function storyRecipeLine(recipe: StoryRecipe): string {
  return cut(`Story sequence "${recipe.label}": ${recipe.flow}.`);
}
