import { describe, expect, it } from "vitest";
import { resolveLook } from "@/lib/brand-look/resolve";
import { withOwnDesign } from "@/lib/brand-visuals/apply";
import { DirectionSchema } from "@/lib/brand-visuals/contracts";
import { buildPostPlanPrompt, followsOwnDesign, lookGuidance } from "./post-plan";
import {
  ANGLES,
  VisualBriefSchema,
  buildCaptionPrompt,
  buildCarouselPrompt,
  countWords,
  emptyContext,
  type BuildArgs,
} from "./prompts";

const args = (ctx: Partial<BuildArgs["ctx"]> = {}, more: Partial<BuildArgs> = {}): BuildArgs => ({
  ctx: { ...emptyContext("Acme"), ...ctx },
  intent: { brief: "A post about our new bakery" } as never,
  controls: { platforms: ["instagram"] } as never,
  angle: ANGLES[0],
  ...more,
});
const taste = (rules: string, profileId = "p") => ({
  profileId,
  direction: DirectionSchema.parse({ name: "Site", summary: "Warm", visual: {} }),
  rules,
  references: [],
  warnings: [],
});
const saved = {
  look: { visual: { mood: "slow mornings", avoid: ["neon"], notes: "linen textures" } },
};
const inferred = Array.from({ length: 40 }, (_, i) => `Inferred rule number ${i}, quite long.`);

describe("what the person saved reaches the director", () => {
  it("puts it first and stays inside the same cap", () => {
    const rules = [
      ...inferred,
      'User\'s visual preference: "more bread, less table"',
      "User's avoid instruction: no stock hands",
    ].join("\n");
    const text = lookGuidance(args({ brand: saved, visualTaste: taste(rules) }))!;
    for (const said of ["neon", "linen textures", "slow mornings", "more bread", "no stock hands"])
      expect(text).toContain(said);
    expect(text).toContain("Inferred rule number 0,");
    expect(text.length).toBeLessThanOrEqual(700);
  });

  it("works with no learned style, and adds nothing when nothing was saved", () => {
    expect(lookGuidance(args({ brand: saved }))).toContain("Avoid: neon");
    expect(lookGuidance(args({ brand: { colors: [{ hex: "#112233" }] } }))).toBeNull();
    expect(lookGuidance(args({ visualTaste: taste("One rule.") }))).toBe("One rule.");
  });

  it("keeps the brand's colours and fonts when a full Brand DNA is cut", () => {
    const about = Array.from({ length: 12 }, (_, i) => `- Field ${i}: ${"word ".repeat(60)}`);
    const dna = ["## Brand DNA", ...about, "- Colors: Primary #112233", "- Fonts: Lora"].join("\n");
    const { user } = buildPostPlanPrompt(args({ visualBrandText: dna }));
    expect(user).toContain("#112233");
    expect(user).toContain("Fonts: Lora");
  });
});

describe("the brand's own word limit and logo", () => {
  const withLimit = (visual: object) =>
    buildPostPlanPrompt(args({ style: resolveLook({ look: { visual } }) })).system;

  it("asks for a headline the look allows", () => {
    expect(withLimit({ textOnImage: { maxWords: 4 } })).toContain("winning headline, 2 to 4 words");
    expect(withLimit({ mood: "calm" })).toContain("winning headline, 2 to 8 words");
    const none = withLimit({ textOnImage: { maxWords: 0 } });
    expect(none).toContain("carry no words");
    expect(none).not.toContain("exactly where the headline");
  });

  it("asks for logo space only where the logo goes", () => {
    const system = (more: Partial<BuildArgs>) => buildPostPlanPrompt(args({}, more)).system;
    expect(system({})).toContain("small logo at the top");
    expect(system({ logoCorner: null })).not.toMatch(/clear space is left|clear, calm space for/);
    const right = system({ logoCorner: "bottom-right" });
    expect(right).toContain("small logo in the bottom-right corner");
    expect(right).not.toContain("small logo at the top");
  });
});

describe("one picture style per brand", () => {
  it("counts saved Inspo references as the brand's own design, unless styles were picked", () => {
    const board = taste("Board", "board");
    expect(followsOwnDesign(args({ visualTaste: board }))).toBe(true);
    const picked = resolveLook({ look: { visual: { styles: ["flat-lay"], stylesAuto: false } } });
    expect(followsOwnDesign(args({ visualTaste: board, style: picked }))).toBe(false);
    expect(withOwnDesign(picked, board).pictureStyles).toEqual(picked.pictureStyles);
    const auto = withOwnDesign(resolveLook({ voice: "Warm" }), board);
    expect(auto.pictureStyles.ids).toEqual(["custom"]);
    expect(auto.ownDesign).toContain("Inspo references");
  });
});

describe("words and writers", () => {
  it("never cuts a drawn line inside a word", () => {
    const parse = (onImageText: string, line = "") =>
      VisualBriefSchema.parse({
        title: "t",
        concept: "c",
        onImageText,
        onImageLines: [line],
        altText: "",
      });
    const long = "Professional emergency plumbing repairs throughout Greater Manchester tonight";
    expect(parse(long).onImageText).toBe(long);
    const more = `${long} and every night of the week`;
    const cut = parse(more).onImageText;
    expect(cut.length).toBeLessThanOrEqual(90);
    expect(more.split(" ")).toContain(cut.split(" ").pop());
    expect(parse("", "word ".repeat(40)).onImageLines[0]).toMatch(/word$/);
  });

  it("gives picture rules to the carousel writer, not to the caption writer", () => {
    const a = args({ visualTaste: taste("Only square crops") });
    expect(buildCaptionPrompt({ ...a, visual: "v" }).user).not.toContain("Only square crops");
    expect(buildCarouselPrompt(a).user).toContain("Only square crops");
  });

  it.each([
    ["English", "Don't skip the well-made bread, it's 20% off.", 8],
    ["Spanish", "El pan de mañana está aquí", 6],
    ["Arabic", "خبز طازج كل صباح", 4],
    ["Urdu", "ہر صبح تازہ روٹی ملتی ہے", 6],
    ["Persian with a joiner", "نان تازه می‌پزیم", 3],
    ["Hindi", "हर सुबह ताज़ी रोटी मिलती है", 6],
    ["Russian", "Свежий хлеб каждое утро", 4],
  ])("counts words in %s", (_, text, count) => {
    expect(countWords(text)).toBe(count);
  });

  it("counts words where the script has no spaces, and none in punctuation", () => {
    for (const text of [
      "我们每天早上烤新鲜面包",
      "毎朝焼きたてのパンをお届けします",
      "เราอบขนมปังสดทุกเช้า",
    ]) {
      expect(countWords(text)).toBeGreaterThanOrEqual(4);
      expect(countWords(text)).toBeLessThan(text.length);
    }
    expect(countWords("- ' --- ** #")).toBe(0);
  });
});
