// Carousel story arcs: why a reader swipes from one slide to the next.
//
// An arc is not a layout and not a second structure system: it is a short fact
// for the writer about how the story pulls (ADR-0051). A brief that already
// says how it wants to be told gets no arc.
//
// Pure and browser-safe. Ids are stored: add, never rename.
import type { GoalId } from "../jobs";
import type { BusinessKind } from "../sectors/kinds";
import { structureFromBrief } from "../carousel/story";
import { detectDeliverable, type DeliverableId } from "../creative-knowledge";
import { briefLaysOutParts, cut, hash } from "./shared";

export type Arc = {
  id: string;
  label: string;
  goals: GoalId[];
  /** Business kinds it suits; empty means any. */
  kinds: BusinessKind[];
  minSlides: number;
  /** What slide 1 does. */
  cover: string;
  /** What the middle slides do. */
  middle: string;
  /** What the last slide does. */
  close: string;
  /** Why people swipe. */
  swipe: string;
  /** The arc is only honest when the brief carries this kind of material. */
  needs?: RegExp;
};

type Row = [
  id: string,
  label: string,
  goals: GoalId[],
  minSlides: number,
  cover: string,
  middle: string,
  close: string,
  swipe: string,
  extra?: { kinds?: BusinessKind[]; needs?: RegExp },
];

const ROWS: Row[] = [
  [
    "myth-truth",
    "Myth to truth",
    ["education", "engagement", "awareness"],
    3,
    "states a belief the reader holds",
    "shows why it fails and what is true",
    "gives what to do now it's clear",
    "they want to know if they were wrong",
  ],
  [
    "mistake-fix",
    "Mistake to fix",
    ["education", "leads", "engagement"],
    3,
    "names a costly, common mistake",
    "shows how it happens, then the fix",
    "pays off with the habit that prevents it",
    "they check whether they do it",
  ],
  [
    "list-payoff",
    "List with a payoff",
    ["education", "engagement", "awareness"],
    4,
    "promises a list and hints the last item matters most",
    "gives one distinct item each, rising in value",
    "delivers the strongest item",
    "the best one is held back",
  ],
  [
    "mini-case",
    "Mini case study",
    ["leads", "awareness"],
    4,
    "names one real customer situation",
    "tells the problem, what was done and the snag",
    "shows the outcome as supplied, then how to get the same",
    "they want to know how it ended",
    { needs: /\b(client|customer|patient|project|case study|we (helped|built|fixed|did|made))\b/i },
  ],
  [
    "before-process-after",
    "Before, process, after",
    ["leads", "awareness", "offer"],
    3,
    "shows the starting state",
    "walks through the work in order",
    "reveals the finished state",
    "they want to see the result",
    {
      needs:
        /\b(before|after|transform\w*|makeover|renovat\w*|restor\w*|repair\w*|redesign\w*|clean(ing|ed)?|install\w*)\b/i,
    },
  ],
  [
    "problem-cost-fix",
    "Problem, cost, fix",
    ["leads", "offer", "launch"],
    3,
    "names a moment the reader recognises",
    "shows what it costs to leave it, then the fix",
    "offers the first small step",
    "it is their problem and they want it gone",
  ],
  [
    "big-question",
    "One big question",
    ["education", "engagement", "awareness"],
    3,
    "asks one question the audience really asks",
    "answers it layer by layer, each raising the next",
    "gives the plain answer",
    "an open question wants closing",
  ],
  [
    "doubts-answered",
    "Doubts answered",
    ["leads", "offer", "launch"],
    4,
    "says the hesitation out loud",
    "answers one real doubt each with a supplied fact",
    "asks for the step that now feels safe",
    "one of the doubts is theirs",
  ],
  [
    "how-its-made",
    "How it's really done",
    ["awareness", "engagement"],
    4,
    "teases a part of the work people never see",
    "follows the work in order with one real detail each",
    "shows what that care means for the buyer",
    "they want to see behind the door",
  ],
  [
    "which-for-you",
    "Which one is for you",
    ["leads", "education", "offer"],
    4,
    "puts the choice the reader is stuck on",
    "gives one 'choose this if' case each",
    "says how to decide or whom to ask",
    "they look for their own case",
  ],
  [
    "warning-signs",
    "Signs it's time",
    ["leads", "education"],
    4,
    "asks whether it is time to act",
    "gives one sign the reader can check each",
    "says what to do if they saw one",
    "they are checking themselves",
    { kinds: ["service", "venue", "hybrid", "product"] },
  ],
  [
    "expected-vs-real",
    "Expected vs real",
    ["engagement", "education", "awareness"],
    3,
    "states what people expect",
    "sets what really happens beside it, point by point",
    "gives the honest takeaway",
    "the gap is surprising",
  ],
  [
    "one-thing-apart",
    "One thing, taken apart",
    ["education", "launch", "awareness"],
    4,
    "puts one thing in focus and says there is more in it",
    "examines one part each and what it does",
    "puts it back together as one benefit",
    "each part answers 'what is that for'",
  ],
  [
    "first-visit",
    "Your first time",
    ["leads", "offer"],
    4,
    "speaks to someone who has never tried it",
    "tells what happens first, next and after",
    "invites them to start",
    "knowing what happens removes the worry",
    { kinds: ["service", "venue", "hybrid", "digital"] },
  ],
  [
    "whats-in-the-price",
    "What's in the price",
    ["leads", "offer", "education"],
    4,
    "asks why it costs what it costs",
    "explains one thing the money pays for each",
    "says how to get an exact price",
    "money questions are rarely answered openly",
    { needs: /\b(price[sd]?|pricing|costs?|quote|fees?|worth)\b|[$€£₹]\s?\d/i },
  ],
  [
    "over-time",
    "What changes over time",
    ["education", "leads", "awareness"],
    4,
    "starts the clock on one change",
    "moves forward one stage each, only stages supplied or certain",
    "shows where it ends up and how to begin",
    "they want the next stage",
    { needs: /\b(days?|weeks?|months?|years?|over time|stages?|timeline|journey|progress)\b/i },
  ],
  [
    "pro-eye",
    "What a pro looks at",
    ["education", "awareness", "leads"],
    3,
    "says an expert sees something the reader misses",
    "shows one thing to look for each",
    "lets the reader judge it, or ask the brand to",
    "they gain a skill in seconds",
  ],
  [
    "one-change",
    "One change",
    ["education", "engagement", "offer"],
    3,
    "promises one change, not many",
    "shows why the usual way falls short and how to switch",
    "asks them to try it",
    "one change feels doable",
  ],
  [
    "why-we-started",
    "Why this exists",
    ["awareness", "engagement", "launch"],
    3,
    "opens on the moment that started it",
    "tells what was missing and what was built",
    "says who it is for now",
    "a true beginning wants its ending",
    { needs: /\b(we started|our story|founded|why we|began|launch\w*|new)\b/i },
  ],
  [
    "self-check",
    "Check yourself",
    ["engagement", "leads"],
    4,
    "invites a quick self-test",
    "asks one yes or no question each",
    "reads the result and the next step",
    "they are keeping score",
  ],
];

export const CAROUSEL_ARCS: readonly Arc[] = ROWS.map(
  ([id, label, goals, minSlides, cover, middle, close, swipe, extra]) => ({
    id,
    label,
    goals,
    kinds: extra?.kinds ?? [],
    minSlides,
    cover,
    middle,
    close,
    swipe,
    ...(extra?.needs ? { needs: extra.needs } : {}),
  }),
);

const BY_ID = new Map(CAROUSEL_ARCS.map((a) => [a.id, a]));

export function getCarouselArc(id: string | null | undefined): Arc | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

/** Posts whose message is the announcement itself: no persuasion arc. */
const NO_ARC: ReadonlySet<DeliverableId> = new Set([
  "hiring",
  "greeting",
  "event",
  "collab",
  "milestone",
  "teaser",
  "quote",
]);

export function pickCarouselArc(args: {
  brief: string;
  goal?: GoalId | null;
  slideCount: number;
  /** Arc ids of earlier carousels, newest first. */
  recent?: readonly (string | null | undefined)[];
  seed: string;
  kind?: BusinessKind | null;
}): Arc | null {
  const brief = args.brief.slice(0, 4000);
  if (structureFromBrief(brief) || briefLaysOutParts(brief)) return null;
  if (NO_ARC.has(detectDeliverable({ text: brief }).id)) return null;
  const used = new Set((args.recent ?? []).filter(Boolean).slice(0, 2));
  const eligible = CAROUSEL_ARCS.filter(
    (a) =>
      args.slideCount >= a.minSlides &&
      !used.has(a.id) &&
      (!a.kinds.length || !args.kind || a.kinds.includes(args.kind)) &&
      (!a.needs || a.needs.test(brief)),
  );
  const suited = args.goal ? eligible.filter((a) => a.goals.includes(args.goal!)) : eligible;
  const pool = suited.length ? suited : eligible;
  return pool.length ? pool[hash(`${args.seed}:arc`) % pool.length] : null;
}

export function carouselArcLine(arc: Arc): string {
  return cut(
    `Story arc "${arc.label}": slide 1 ${arc.cover}; the middle ${arc.middle}; the last ${arc.close}. People swipe because ${arc.swipe}.`,
  );
}
