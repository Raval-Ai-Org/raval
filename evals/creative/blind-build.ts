// blind-build.ts — how one blind-benchmark case becomes the writer prompt and
// the picture prompt, following Studio's own path (runner.server.ts). No model
// call here: the paid harness (tests/live/creative-blind.live.ts) and the free
// check (tests/bench/blind-build.bench.ts) both build through this file, so
// what is checked for free is what a paid run sends.
import type { CreativeSkills } from "@/lib/feature-flags";
import { resolveLook } from "@/lib/brand-look/resolve";
import { imageStyleInput } from "@/lib/brand-look/prompt";
import * as prompts from "@/lib/studio/prompts";
import { buildPostPlanPrompt } from "@/lib/studio/post-plan";
import { readBrief } from "@/lib/studio/brief-read";
import { momentPlaybookLine, upcomingMoments } from "@/lib/studio/moments";
import { normalizeSlides, pickCarouselStructure } from "@/lib/studio/carousel/story";
import { normalizeFrames, pickStoryTheme } from "@/lib/stories/frames";
import { getAdFormat, pickAdFormat } from "@/lib/studio/ad-formats";
import { resolveAdObjective } from "@/lib/studio/ad-objectives";
import { carouselStyleById, pickCarouselStyle } from "@/lib/studio/post-styles";
import { sellsPhysicalProduct } from "@/lib/studio/art-direction";
import { carouselNarrativeIssues } from "@/lib/studio/storytelling";
import {
  adImagePrompt,
  carouselSlidePrompt,
  postImagePrompt,
  storyFramePrompt,
} from "@/server/studio/visual-prompts.server";
import { skillLinesFor } from "@/server/studio/skill-lines.server";
import {
  languageLineFor,
  nativeCopyIssue,
  schoolLineFor,
  storytellingGuides,
} from "@/server/studio/storytelling.server";
import type { BenchBrand, BenchCase } from "./cases";

export const BLIND_TODAY = "2026-11-24";

export type BlindFormat = "picture" | "carousel" | "story" | "ad";

export function blindFormat(c: BenchCase): BlindFormat {
  return c.kind === "carousel" || c.kind === "story" || c.kind === "ad" ? c.kind : "picture";
}

/** The brand as Studio would see it, with the arm's skills applied. */
export function blindContext(brand: BenchBrand, skills: CreativeSkills) {
  const ctx = {
    ...prompts.emptyContext(brand.name),
    brandText: brand.dna,
    visualBrandText: brand.dna,
    industry: brand.industry,
    audience: brand.audience,
    website: brand.website,
    today: BLIND_TODAY,
    // The stored Brand DNA, as loadStudioContext hands it on: the ad levers are
    // picked from these facts.
    brand: { about: brand.dna, products: brand.products.join(", ") },
  };
  // A regional brand reaches the writer as in Studio: its content language and
  // main market are its look (ctx.style), and the moments ahead are its
  // country's with `culture` on, else the global list.
  if (brand.country) {
    const look = resolveLook({
      brandName: brand.name,
      industry: brand.industry,
      look: { writing: { language: brand.language }, market: { country: brand.country } },
    } as never);
    Object.assign(ctx, {
      style: look.customized ? look : null,
      chosenCountry: brand.country,
    });
  }
  const moments = upcomingMoments(new Date(`${BLIND_TODAY}T00:00:00Z`), {
    limit: 4,
    ...(skills.culture && brand.country ? { country: brand.country } : {}),
  });
  Object.assign(ctx, {
    moments,
    ...(skills.culture ? { momentNotes: moments.slice(0, 3).map(momentPlaybookLine) } : {}),
  });
  return ctx as unknown as prompts.StudioContext;
}

type BuildInput = { c: BenchCase; brand: BenchBrand; skills: CreativeSkills; workspaceId: string };

/**
 * The writer's prompt for a case. Every seeded pick (structure, theme, layout,
 * arc, recipe, levers) uses the case id, so both arms differ only by skills.
 */
export function blindWriter({ c, brand, skills, workspaceId }: BuildInput) {
  const format = blindFormat(c);
  const ctx = blindContext(brand, skills);
  const type = format === "picture" ? "image" : format;
  const pick = skillLinesFor({
    workspaceId,
    ctx,
    skills,
    country: brand.country ?? null,
    visual: true,
    format: type,
    seed: c.id,
  });
  const briefRead = readBrief(c.brief, { physicalProduct: sellsPhysicalProduct(ctx.brandText) });
  const intent = { brief: c.brief, goal: c.goal };
  const controls = { platforms: c.platforms };
  const shared = {
    ctx,
    intent,
    controls,
    briefRead,
    angle: prompts.BRIEF_ANGLE,
    skills,
    skillLines: pick.lines,
    schoolLine: schoolLineFor(skills, ctx, type),
    languageLine: languageLineFor(skills, ctx),
  };
  if (format === "picture") {
    const built = buildPostPlanPrompt(shared as never);
    return { format, ctx, built, storyTheme: undefined, adObjective: null, adFormat: null };
  }
  const platform = c.platforms[0];
  const storyTheme = format === "story" ? pickStoryTheme({ seed: c.id }) : undefined;
  const adObjective =
    format === "ad"
      ? resolveAdObjective({ chosen: c.adObjective, goal: c.goal, brief: c.brief } as never)
      : null;
  const adFormat =
    format === "ad"
      ? pickAdFormat({
          goal: c.goal,
          objective: adObjective,
          hasProduct: false,
          seed: c.id,
        } as never)
      : null;
  const built = prompts.buildTextPrompt(format, {
    ...shared,
    carouselStructure:
      format === "carousel"
        ? pickCarouselStructure({ seed: c.id, angleId: prompts.BRIEF_ANGLE.id, brief: c.brief })
        : undefined,
    carouselStyle:
      format === "carousel"
        ? pickCarouselStyle({
            deliverable: briefRead.deliverable,
            platform,
            physicalProduct: sellsPhysicalProduct(ctx.brandText),
            productAsked: briefRead.productAsked,
            brief: c.brief,
            seed: c.id,
          })
        : undefined,
    storyTheme,
    adFormat,
    adObjective,
    ...storytellingGuides({
      type: format,
      skills,
      input: { intent, controls } as never,
      ctx,
      theme: storyTheme?.id,
      adObjective,
      seed: c.id,
    }),
  } as never) as {
    route: string;
    system: string;
    user: string;
    schema: unknown;
    maxTokens: number;
  };
  return { format, ctx, built, storyTheme, adObjective, adFormat };
}

export type BlindWriter = ReturnType<typeof blindWriter>;

type Parsed = Record<string, unknown>;

/**
 * Whether two arms would send anything different for a case: another image
 * model, or another writer prompt.
 */
export function armsDiffer(
  c: BenchCase,
  brand: BenchBrand,
  workspaceId: string,
  [a, b]: { skills: CreativeSkills; model?: string }[],
): boolean {
  if ((a.model ?? "") !== (b.model ?? "")) return true;
  const sent = (skills: CreativeSkills) => {
    const { built } = blindWriter({ c, brand, skills, workspaceId });
    return `${built.system}
${built.user}`;
  };
  return sent(a.skills) !== sent(b.skills);
}

/** The free checks that give Studio's writer one more take, for the arm's packs. */
export function blindRetryReason(
  c: BenchCase,
  writer: BlindWriter,
  skills: CreativeSkills,
  plan: Parsed,
): string | null {
  const slides = (plan.slides ?? []) as { heading?: string; body?: string }[];
  const flat =
    skills.stories && slides.length
      ? carouselNarrativeIssues(slides.map((s) => ({ title: s.heading, body: s.body }))).join(" ")
      : "";
  if (flat) return flat;
  return nativeCopyIssue({
    skills,
    ctx: writer.ctx,
    brief: c.brief,
    texts: [
      plan.onImageText as string,
      ...((plan.onImageLines as string[]) ?? []),
      ...slides.flatMap((s) => [s.heading, s.body]),
    ],
  });
}

/**
 * The picture judged for a case (the post, the carousel cover, the first Story
 * frame, the ad) and all of its words, since arcs and levers change the words
 * far beyond that one picture.
 */
export function blindPicture(c: BenchCase, brand: BenchBrand, writer: BlindWriter, plan: Parsed) {
  const { format, ctx } = writer;
  const brandContext = ctx.visualBrandText ?? ctx.brandText;
  const style = ctx.style ? imageStyleInput(ctx.style) : null;
  const words = (parts: unknown[]) => parts.map((p) => String(p ?? "").trim()).filter(Boolean);

  if (format === "carousel") {
    const slides = normalizeSlides(plan.slides, 6);
    const prompt = carouselSlidePrompt({
      slide: slides[0],
      slides,
      index: 0,
      brandName: brand.name,
      brandContext,
      ratio: "4:5",
      style,
      seed: c.id,
      carouselStyle: carouselStyleById(
        pickCarouselStyle({
          deliverable: readBrief(c.brief).deliverable,
          platform: c.platforms[0],
          physicalProduct: sellsPhysicalProduct(ctx.brandText),
          productAsked: readBrief(c.brief).productAsked,
          brief: c.brief,
          seed: c.id,
        })?.id,
      ),
      look:
        String(plan.look ?? "")
          .trim()
          .slice(0, 1200) || undefined,
    });
    return {
      prompt,
      size: "1024x1280" as const,
      quality: "high" as const,
      headline: slides[0]?.heading ?? "",
      text: words([
        ...slides.map(
          (s, i) => `Slide ${i + 1}: ${words([s.kicker, s.heading, s.body]).join(" | ")}`,
        ),
        plan.caption ? `Caption: ${String(plan.caption)}` : "",
      ]).join("\n"),
    };
  }
  if (format === "story") {
    const frames = normalizeFrames(plan.frames, { theme: writer.storyTheme, count: 3 });
    const prompt = storyFramePrompt({
      frame: frames[0],
      frames,
      index: 0,
      brandName: brand.name,
      brandContext,
      style,
    });
    return {
      prompt,
      size: "1024x1792" as const,
      quality: "medium" as const,
      headline: frames[0]?.heading ?? "",
      text: frames
        .map((f, i) => `Frame ${i + 1}: ${words([f.kicker, f.heading, f.body]).join(" | ")}`)
        .join("\n"),
    };
  }
  if (format === "ad") {
    const variants = (plan.variants ?? []) as Record<string, string>[];
    const onImage = plan.onImage as Record<string, unknown> | undefined;
    const adFormat = getAdFormat(writer.adFormat?.id);
    const concept = String(plan.visualConcept ?? "");
    const prompt =
      adFormat && onImage
        ? adImagePrompt({
            format: adFormat,
            objective: writer.adObjective,
            copy: {
              points: [],
              ...onImage,
              cta: String(onImage.cta || variants[0]?.cta || ""),
            } as never,
            scene: concept,
            brandName: brand.name,
            brandContext,
            palette: [],
            fonts: [],
            ratio: "4:5",
            style,
          })
        : postImagePrompt({
            brandName: brand.name,
            concept,
            noText: true,
            ratio: "4:5",
            logoCorner: null,
          } as never);
    return {
      prompt,
      size: "1024x1280" as const,
      quality: "high" as const,
      headline: String(onImage?.headline ?? ""),
      text: variants
        .map(
          (v, i) =>
            `Ad ${i + 1} (${v.label ?? ""}): ${words([v.primaryText, v.headline, v.description, v.cta]).join(" | ")}`,
        )
        .join("\n"),
    };
  }
  const headline = String(plan.onImageText ?? "");
  const lines = ((plan.onImageLines as string[]) ?? []).slice(0, 2);
  return {
    prompt: postImagePrompt({
      brandName: brand.name,
      concept: String(plan.concept ?? ""),
      headline,
      lines,
      ratio: "4:5",
      logoCorner: null,
    }),
    size: "1024x1280" as const,
    quality: "medium" as const,
    headline,
    text: "",
  };
}
