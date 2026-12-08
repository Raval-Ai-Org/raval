// storytelling.server.ts — Round 11 `stories` and `ads` packs: which story
// arc, Story recipe or persuasion levers this piece gets. Code picks from the
// pure library (src/lib/studio/storytelling/); the writer only gets one short
// line. With the packs off this returns nothing and prompts are unchanged.
import "server-only";
import type { CreativeSkills } from "@/lib/feature-flags";
import type { StudioContext } from "@/lib/studio/prompts";
import type { CreateJobInput } from "@/lib/studio/jobs";
import type { AdObjective } from "@/lib/studio/ad-objectives";
import type { StoryThemeId } from "@/lib/stories/frames";
import type { StudioType } from "@/lib/studio/formats";
import { businessKindOf } from "@/lib/studio/sectors/kinds";
import { designSchoolLine, videoSchoolLine } from "@/lib/studio/schools";
import { copyBankLine, nativeCopyIssues } from "@/lib/studio/copy-banks";
import { brandCountry } from "./skill-lines.server";
import { structureFromBrief } from "@/lib/studio/carousel/story";
import {
  adLeverLine,
  carouselArcLine,
  pickAdLevers,
  pickCarouselArc,
  pickStoryRecipe,
  storyRecipeLine,
} from "@/lib/studio/storytelling";

const text = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * The facts an ad lever may lean on: the brief and the brand's own statements.
 * Never the whole prompt context (rival notes and rules are not evidence).
 */
function adFacts(input: CreateJobInput, ctx: StudioContext): string {
  const dna = ((ctx as { brand?: Record<string, unknown> | null }).brand ?? {}) as Record<
    string,
    unknown
  >;
  return [
    input.intent.brief,
    input.controls.cta,
    text(dna.oneLiner),
    text(dna.about),
    text(dna.uniqueValueProp),
    text(dna.products),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}

/**
 * `schools` pack: the design (or video) habits of the brand's market, one line.
 * No country known means no line; the brand's own look still wins.
 */
export function schoolLineFor(
  skills: CreativeSkills,
  ctx: StudioContext,
  type: StudioType,
): string | null {
  if (!skills.schools || type === "article") return null;
  const country = brandCountry({ ctx });
  return type === "video" ? videoSchoolLine(country) : designSchoolLine(country);
}

/** `language` pack: how native copy reads in the brand's content language. */
export function languageLineFor(skills: CreativeSkills, ctx: StudioContext): string | null {
  return skills.language ? copyBankLine(ctx.style?.writing?.language) : null;
}

/**
 * `language` pack: wording that reads as machine translation, as one reason to
 * write again. The person's own words are theirs: a reason the brief itself
 * raises is dropped.
 */
export function nativeCopyIssue(args: {
  skills: CreativeSkills;
  ctx: StudioContext;
  brief: string;
  texts: (string | null | undefined)[];
}): string | null {
  if (!args.skills.language) return null;
  const language = args.ctx.style?.writing?.language;
  const own = new Set(nativeCopyIssues(args.brief, language));
  const found = nativeCopyIssues(args.texts.filter(Boolean).join("\n"), language).filter(
    (reason) => !own.has(reason),
  );
  return found.length ? found.join(" ") : null;
}

export function storytellingGuides(args: {
  type: StudioType;
  skills: CreativeSkills;
  input: CreateJobInput;
  ctx: StudioContext;
  theme?: StoryThemeId | null;
  adObjective?: AdObjective | null;
  seed: string;
}): { storyGuide: string | null; adGuide: string | null } {
  const none = { storyGuide: null, adGuide: null };
  const { type, skills, input, ctx, seed } = args;
  if (input.refine) return none;
  const kind = businessKindOf(ctx.industry, ctx.brandText);

  if (type === "carousel" && skills.stories) {
    // A template or a structure the brief names already decides the story.
    if (input.intent.template || structureFromBrief(input.intent.brief)) return none;
    const arc = pickCarouselArc({
      brief: input.intent.brief,
      goal: input.intent.goal,
      slideCount: input.controls.slideCount ?? 6,
      seed,
      kind,
    });
    return arc ? { ...none, storyGuide: carouselArcLine(arc) } : none;
  }
  if (type === "story" && skills.stories) {
    const recipe = pickStoryRecipe({
      brief: input.intent.brief,
      goal: input.intent.goal,
      theme: args.theme,
      frameCount: input.controls.frameCount ?? 3,
      seed,
      kind,
    });
    return recipe ? { ...none, storyGuide: storyRecipeLine(recipe) } : none;
  }
  if (type === "ad" && skills.ads && args.adObjective) {
    const line = adLeverLine(
      pickAdLevers({ objective: args.adObjective, facts: adFacts(input, ctx), seed }),
    );
    return line ? { ...none, adGuide: line } : none;
  }
  return none;
}
