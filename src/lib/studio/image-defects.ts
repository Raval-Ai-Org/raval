// image-defects.ts — which visual-review results are worth a second picture (pure).
//
// The review (`studio.image.review`) returns free-text issues and, since
// Round 5, a creative rubric (0-10 per dimension) with specific fixes. A
// re-render costs a full picture plus another review, paid by Mellox, so a
// piece gets at most one, and only for:
//   - a defect a person can't publish (wrong or misspelled words, a wrong,
//     invented or missing product, a covered face, broken anatomy, an
//     unreadable result), or
//   - a picture that scores clearly below the bar on the rubric for its kind
//     (a meme whose joke doesn't read, a sale whose offer is lost, a design
//     with no hierarchy or an obvious generic-AI look), with fixes to apply.
// Everything else stays a note on the piece; a person can still ask for a
// change in the edit chat. The better-scoring of the two pictures is kept.

// A re-render costs real money, so a rule names the defect AND what it is on:
// "too much blank space", "the typography feels generic" or "wrong text colour"
// are taste. Quoted copy is read as one word (QQ), so a post's own words never
// trigger a rule, and "no missing words" is taken out before the rules run.

/** Words that are always on the picture because the brief sent them. */
const WORDS =
  "(?:sub-?)?(?:headlines?|headings?|titles?|taglines?|slogans?|words?|wording|text|copy|captions?|lettering|letters?|phrases?|lines?)";
/** Parts a reviewer may merely wish for: only a defect when quoted or called required. */
const PARTS =
  "(?:cta|call[- ]to[- ]action|button(?: text| label)?|offer|price|date|time|url|web address|phone number|hashtag)";
const REQUIRED = "(?:exact|required|requested|supplied|given|specified|mandatory|brief's)";
/** "wrong text colour", "missing headline contrast": about styling, not the words. */
const NOT_STYLE =
  "(?![- ]?(?:colou?rs?|siz\\w+|weights?|align\\w*|plac\\w+|position\\w*|hierarchy|contrast|spac\\w+|treatments?|styl\\w+|fonts?|case|layouts?|balance|scale|emphasis|height|impact|legibility)\\b)";
const END = "(?=\\s*(?:$|[,:()]|(?:from|in|on|at|entirely|completely|altogether|and|QQ|here)\\b))";
/** The photo behind the headline is not the headline. */
const NOT_BEHIND = "(?<!\\b(?:behind|beneath|under|above|below|near|around|beside) (?:the )?)";

const HARD = [
  // Spelling and broken letters.
  /\bmis-?spel|\btypos?\b(?!-free)|\bspelling (error|mistake|issue|problem)|\b(wrong|incorrect|bad) spelling|\bspelling\b[^,]{0,30}\b(wrong|incorrect)|\bspell(ed|ing|s|t)? (wrong|incorrect)|\bnot spell(ed|t) (correctly|right)/i,
  /garbled|gibberish|nonsense (text|words|letters)|illegible|unreadable|scrambled|jumbled (text|words|letters)/i,
  /\b(text|words?|headline|title|copy|caption|print)\b[^,]{0,30}\b(not (legible|readable)|(cannot|can't|can’t) be read|impossible to read)/i,
  /\bletters?\b[^,]{0,20}\b(swapped|transposed|dropped|merged|distorted|warped)\b/i,
  // The wrong words.
  new RegExp(`\\b(?:wrong|incorrect|inaccurate) (?:\\w+ )?${WORDS}\\b${NOT_STYLE}`, "i"),
  new RegExp(
    `\\b${WORDS} (?:QQ )?(?:is|are|was|were) (?:\\w+ly )?(?:wrong|incorrect|inaccurate|misquoted|not correct)\\b(?! (?:colou?r|size|font|weight|place|position))`,
    "i",
  ),
  /\b(reads?|says?|spell(s|ed|t)?|written|rendered|appears?|shows?|displays?)\b (as )?QQ,? (instead of|rather than|not|but (it )?should|when it should|where it should)\b/i,
  /\bshould (read|say) (as )?QQ|\breplaced (with|by) QQ/i,
  /QQ (is |are |appears )?(rendered|shown|written|spelled|displayed|printed) as QQ/i,
  new RegExp(`\\b${PARTS} (?:QQ )?(?:is|are) (?:wrong|incorrect)\\b`, "i"),
  /\b(reads|says|spells) [A-Z0-9][^,]{0,40} (instead of|rather than) /,
  new RegExp(
    `\\b${WORDS}\\b[^,]{0,30}\\b(?:(?:does not|doesn['’]t|do not|don['’]t|fails? to) (?:exactly )?match|differs? from|deviates? from) (?:the |what )?(?:\\w+ )?(?:brief|copy|text|words|wording|headline|supplied|QQ)\\b(?! (?:colou?r|style|font|mood))`,
    "i",
  ),
  // Words that are not there.
  new RegExp(
    `${NOT_BEHIND}\\b(?:${WORDS}|QQ|${REQUIRED} ${PARTS})(?: QQ)? (?:(?:is|are|was|were|has been|have been|seems?|appears?)(?: to be)? )?(?:\\w+ly )?(?:missing|omitted|absent|left out|incomplete|truncated)${END}`,
    "i",
  ),
  new RegExp(
    `\\b(?:${WORDS}|QQ|${REQUIRED} ${PARTS})(?: QQ)? (?:is|are|was|were|does|do)(?: not|n['’]t) (?:present|shown|included|rendered|there|appear|on the (?:image|picture|artwork))\\b(?! to\\b)`,
    "i",
  ),
  new RegExp(
    `\\b(?:missing|omits?|omitted|omitting|lacks|lacking|leaves out|drops) (?!(?:the |any )?leading lines?\\b)(?:the |a |its |any |some |part of the )?(?:(?:\\w+ ){0,2}${WORDS}\\b${NOT_STYLE}|QQ|${REQUIRED} ${PARTS}\\b)`,
    "i",
  ),
  new RegExp(
    `\\bno (?:\\w+ )?${WORDS} (?:(?:is|are) (?:visible|present|shown|rendered|included)|appears?\\b|at all|on the (?:image|picture|artwork))`,
    "i",
  ),
  new RegExp(`\\bthere (?:is|are) no (?:\\w+ )?${WORDS}${END}`, "i"),
  /\b(headline|title|text|words|QQ) (is|are) not (fully|completely|entirely) visible/i,
  /\bnone of the (\w+ )?(words|text|copy|lines) (is|are|appears?)\b/i,
  // Words or marks nobody asked for.
  new RegExp(
    `\\b(?:extra|unrequested|unexpected|unwanted|unsupplied|invented|hallucinated|fabricated|made-up|stray|random) (?!lines?\\b)(?:\\w+ )?(?:${WORDS}\\b${NOT_STYLE}|logos?\\b|watermarks?\\b)`,
    "i",
  ),
  new RegExp(
    `\\b(?:${WORDS}|logos?)(?: QQ)? (?:that |which )?(?:(?:is|are|was|were) )?not (?:in|part of|requested|supplied|asked)\\b`,
    "i",
  ),
  new RegExp(
    `\\b${WORDS}(?: QQ)? (?:is |are )?(?:duplicated|(?:appears?|rendered|repeated|shown|printed) twice)\\b|\\bduplicated? ${WORDS}\\b${NOT_STYLE}`,
    "i",
  ),
  // The product, people and brand marks.
  /(wrong|different|invented|second|extra|missing|altered|distorted) product/i,
  /product('s)? (shape|colou?r|label|logo)s? (differ|changed|wrong|altered)/i,
  /\b(product|bottle|packshot|item)\b[^,]{0,60}\b(inside|within|in) an? (\w+ )?(frame|card|box|window)\b/i,
  /face (is )?(covered|hidden|cut off|obscured)|cover(s|ing)? (a |the )?(person's )?face/i,
  /(extra|missing|fused|deformed|malformed) (finger|hand|limb|arm|leg|eye)s?\b(?! (contact|room))|deformed|malformed/i,
  /\b(six|seven|eight|nine|[6-9]|too many|too few|only (three|four)) fingers\b/i,
  /fake (logo|brand)|invented (logo|brand|badge|claim|price|offer)/i,
  // Nothing was drawn (not "too much blank space").
  /\b(blank|empty) (image|picture|canvas|render|output)\b(?! (area|space))|(?<!\b(side|half|third|part|corner|area|edge) of the )\b(image|picture|canvas|render|output|button|label) (is|are|appears|looks) (\w+ly )?(blank|empty)\b(?! (at|on|in|around|near|toward|space|area))|corrupt/i,
  // Elements on top of each other: a logo or badge over the headline, words
  // over the product, a headline cut at the edge.
  /\b(logo|badge|watermark|button|cta|text|words?|headline|caption|title)\b[^,]{0,50}\b(overlap|overlaps|overlapping|collid\w*|clash\w*\b(?! with (the |its )?(\w+ )?(background|colou?rs?|palette|mood|brand|tone|style)\b)|runs? into|cover(s|ing)? (the )?(text|words|headline|product|logo))/i,
  new RegExp(
    `${NOT_BEHIND}\\b(?:${WORDS})\\b(?: QQ)? (?:(?:is|are|gets?|runs?) )?(?:\\w+ly )?(?:cut off|cropped|clipped)(?= *(?:$|[,:()])| (?:at|by|on|off|along|against) (?:the )?(?:\\w+ )?(?:edges?|top|bottom|left|right|sides?|frame|canvas|margins?)\\b)`,
    "i",
  ),
  // A picture in another medium or world than the brand's learned style
  // (ADR-0048): the reviewer says "off-style" only for a clear departure.
  /\boff[- ]style\b/i,
  // A picture about something else than the post can't go out with it.
  /off[- ]topic|unrelated to the (post|topic|brief|message)|(does not|doesn't|fails to) (show|match|reflect) the (post|topic|brief)/i,
  /^(?!.*\b(mood|palette|colou?rs?|light(ing)?|tone|fonts?|typography)\b[^,]*contradict).*\bcontradict\w* the (post|topic|brief|message)/i,
];

const DEFECT =
  "(?:missing|omitted|absent|left out|mis-?spel\\w*|typos?|spelling|wrong|incorrect|extra|unrequested|unexpected|unwanted|invented|stray|random|garbled|gibberish|nonsense|scrambled|illegible|unreadable|duplicated?|fake|cut off|cropped|clipped|truncated|overlap\\w*|collid\\w*|collisions?|clash\\w*|cover(?:s|ed|ing)|deformed|malformed|distorted|altered|fused|hidden|obscured|blank|corrupt\\w*|off[- ]style|off[- ]topic|unrelated)";
const STEP = "(?:(?!(?:and|but|or|because|due|as|since|with|so)\\b)[\\w'’-]+ )";
/** Up to the next comma, or an "and the ..." that starts another statement. */
const REST = "(?:(?! and (?:the|a|an|its)\\b)[^,])*";
/** Statements that a defect is NOT there, or only nearly there. */
const CLEARED = [
  /\b(typo|error)-free\b/gi,
  new RegExp(
    `\\b(?:no|without|zero|nothing|none of|free (?:of|from)|not a single) ${STEP}{0,5}${DEFECT}\\b${REST}`,
    "gi",
  ),
  new RegExp(
    `\\b(?:not|never|(?:is|are|was|were|do|does|did|has|have)n['’]t) ${STEP}{0,2}${DEFECT}\\b${REST}`,
    "gi",
  ),
  /\b(nearly|almost|close to|risks?) (overlap\w*|collid\w*|cover(s|ing)|cut off|cropped|clipped)\b/gi,
  /\b(needs?|could use|would benefit from) (some |an? )?(extra|additional|more)\b[^,]*/gi,
];

const QUOTED = /"[^"]*"|“[^”]*”|(?<![\w])['‘](?:[^'’]|['’](?=\w))*['’](?!\w)/g;

function isHard(issue: string): boolean {
  return issue
    .replace(QUOTED, "QQ")
    .replace(/\s+/g, " ")
    .split(/[.;!?]+(?:\s|$)|,? (?:but|however|although|though|while|yet) /i)
    .some((clause) => {
      const said = CLEARED.reduce((text, rule) => text.replace(rule, " "), clause)
        .replace(/\s+/g, " ")
        .trim();
      return HARD.some((rule) => rule.test(said));
    });
}

/** The issues that justify one automatic re-render (all others stay notes). */
export function hardImageDefects(issues: readonly string[]): string[] {
  return issues.filter(isHard);
}

/* ───────────────────────────── the creative rubric ───────────────────────────── */

/** What the picture is, for the rubric: each kind is judged on what it must do. */
export type ReviewKind = "designed" | "native" | "meme" | "sales";

export const RUBRIC_KEYS = [
  "brief",
  "hierarchy",
  "legibility",
  "brand",
  "craft",
  "joke",
  "offer",
  "style",
  "idea",
] as const;
export type RubricKey = (typeof RUBRIC_KEYS)[number];
export type RubricScores = Partial<Record<RubricKey, number>>;

/** What each dimension means, told to the reviewer (short, so the call stays cheap). */
export const RUBRIC_LINES: Record<RubricKey, string> = {
  brief: "brief: shows the brief's subject, product and message",
  hierarchy: "hierarchy: one focal point and a clear reading order at phone size",
  legibility: "legibility: every word reads at a glance, with contrast and clear space",
  brand: "brand: colours, type and mood fit this brand and its industry",
  craft:
    "craft: looks made by a professional, not generic AI (no plastic skin, random glow, floating objects, purple-blue gradients, sparkles, clutter)",
  joke: "joke: the meme reads in two seconds, the picture supports the punchline, the text sits where this format puts it",
  offer:
    "offer: the offer, who it is for and the action are clear in the first glance, with the action visible",
  idea: "idea: built on one clear, memorable idea a top brand would post; stops the thumb (not a generic template or stock photo with a caption)",
  style:
    "style: painted in the brand's own world from its examples and style bible: same medium, rendering, palette, lighting and type treatment (composition may differ)",
};

/** The dimensions each kind is judged on, with their weights. */
// `style` is only asked for (and so only counted) when the brand has a learned
// style with examples; creativeScore skips a dimension that wasn't scored.
const WEIGHTS: Record<ReviewKind, Partial<Record<RubricKey, number>>> = {
  designed: { brief: 2, hierarchy: 2, legibility: 1.5, brand: 1.5, craft: 2, idea: 1.5, style: 2 },
  native: { brief: 2, legibility: 1, brand: 1, craft: 2, style: 1 },
  meme: { brief: 1, legibility: 2, craft: 1, joke: 3, style: 0.5 },
  sales: {
    brief: 1.5,
    hierarchy: 2,
    legibility: 2,
    brand: 1,
    craft: 1.5,
    offer: 3,
    idea: 1,
    style: 1.5,
  },
};

export function rubricFor(kind: ReviewKind, opts: { style?: boolean } = {}): RubricKey[] {
  return RUBRIC_KEYS.filter(
    (key) => WEIGHTS[kind][key] !== undefined && (key !== "style" || !!opts.style),
  );
}

/** Pick the kind from what the piece is (category register, its group, the format). */
export function reviewKindOf(args: {
  category?: { id: string; group: string; register: string } | null;
  type?: string | null;
  goal?: string | null;
}): ReviewKind {
  if (args.category?.id === "meme") return "meme";
  if (args.type === "ad" || args.category?.group === "sell" || args.goal === "offer")
    return "sales";
  if (args.category?.register === "native") return "native";
  return "designed";
}

/** Below this weighted score (0-10) a picture is made once more, with the fixes. */
export const REDO_BELOW = 6.5;

/** The weighted score over the dimensions the reviewer actually scored; null if none. */
export function creativeScore(scores: RubricScores | undefined, kind: ReviewKind): number | null {
  if (!scores) return null;
  let total = 0;
  let weight = 0;
  for (const [key, w] of Object.entries(WEIGHTS[kind]) as [RubricKey, number][]) {
    const value = scores[key];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    total += Math.min(10, Math.max(0, value)) * w;
    weight += w;
  }
  return weight ? Math.round((total / weight) * 10) / 10 : null;
}

/** Best of two only when the first take scores under this (out of 10). */
export const BEST_OF_TWO_BELOW = 8;

export type RedoDecision = {
  redo: boolean;
  /** "best": a second take for a new brand's first posts (Round 9, flag `besttwo`). */
  reason: "hard" | "score" | "best" | null;
  /** What the next render must fix, most important first. */
  fixes: string[];
  score: number | null;
};

/**
 * One redo at most: a hard defect always earns it; a below-bar score earns it
 * only when the reviewer said what to fix (no blind re-roll).
 */
export function creativeRedo(
  review: { issues: readonly string[]; scores?: RubricScores; fixes?: readonly string[] } | null,
  kind: ReviewKind,
  attempts: number,
  opts: { bestOfTwo?: boolean } = {},
): RedoDecision {
  const score = creativeScore(review?.scores, kind);
  if (!review || attempts >= 1) return { redo: false, reason: null, fixes: [], score };
  const hard = hardImageDefects(review.issues);
  if (hard.length)
    return {
      redo: true,
      reason: "hard",
      fixes: [...hard, ...(review.fixes ?? [])].slice(0, 5),
      score,
    };
  const fixes = (review.fixes ?? []).filter((f) => f.trim().length >= 4).slice(0, 4);
  if (score !== null && score < REDO_BELOW && fixes.length)
    return { redo: true, reason: "score", fixes, score };
  // A new brand's first posts: one more take, and the better of the two is
  // kept. Only with a score, so the two can be compared.
  // A first take that already scores well is kept: no second render, no cost.
  if (opts.bestOfTwo && score !== null && score < BEST_OF_TWO_BELOW)
    return { redo: true, reason: "best", fixes, score };
  return { redo: false, reason: null, fixes: [], score };
}

/**
 * After a redo: keep the first picture when it is clearly the better one. A
 * picture without a hard defect beats one with; between two of the same kind
 * the first stays only when it scored at least half a point higher, so a redo
 * that isn't better never replaces it.
 */
export function keepFirstRender(
  first: { score: number | null; hard: boolean; best?: boolean } | null | undefined,
  second: { score: number | null; hard: boolean },
): boolean {
  if (!first || first.score === null) return false;
  if (first.hard !== second.hard) return second.hard;
  // Best of two: two equal takes, the higher score wins (the first on a tie).
  if (first.best) return second.score === null || first.score >= second.score;
  return second.score !== null && first.score - second.score >= 0.5;
}
