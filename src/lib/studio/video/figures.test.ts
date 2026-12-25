import { describe, expect, it } from "vitest";
import { clipPlan } from "./lengths";
import { visualFailures, type VideoJudge } from "./checks";
import { StoryboardSchema, storyboardIssues } from "./storyboard";
import { clipWords, unknownNumbersIn } from "./text";

describe("figures are compared as values", () => {
  it.each([
    ["Now $19.99", "It costs $19.99"],
    ["Rated 4.5", "Rated 4.5 stars"],
    ["1,500 sold", "1500 sold"],
    ["1500 sold", "1,500 sold"],
    ["$20", "$20.00"],
    ["$20.00", "20 dollars"],
    ["19,99 €", "19.99 EUR"],
    ["1.500 €", "1,500 EUR"],
    ["1.500,50 €", "1,500.50 EUR"],
    ["1\u00a0500 €", "1500 EUR"],
    ["Rs 1,50,000", "Rs 150000"],
    ["1,500,000 users", "1500000 users"],
    ["10k followers", "10,000 followers"],
    ["2M users", "2 million users"],
    ["1.5M users", "1,500,000 users"],
    ["Only ١٩٫٩٩", "It costs 19.99"],
    ["12.05.2026", "On 12/05/2026"],
    ["Open 24/7", "Open 24 hours, 7 days"],
  ])("knows %s from %s", (line, known) => {
    expect(unknownNumbersIn(line, known)).toEqual([]);
  });

  it.each([
    ["Only 5 left", "since 2015", ["5"]],
    ["20% off", "since 2015 and 2020", ["20"]],
    ["Now $14.99", "It costs $19.99", ["14.99"]],
    ["Now $1.99", "It costs $199", ["1.99"]],
    ["1,500 sold", "150 sold in 500 shops", ["1,500"]],
    ["10k followers", "10 followers", ["10k"]],
    ["Only 19", "It costs 19.99", ["19"]],
  ])("refuses %s when the brand said %s", (line, known, unknown) => {
    expect(unknownNumbersIn(line, known)).toEqual(unknown);
  });
});

const board = (voices: string[]) =>
  StoryboardSchema.parse({
    logline: "A bottle's day",
    bible: { setting: "A bright kitchen", lighting: "Soft morning light" },
    clips: voices.map((voiceover) => ({ shots: [{ action: "pours" }], voiceover })),
  });

describe("no spoken line is lost", () => {
  it("never stores a line cut in the middle of a word", () => {
    const line = Array(37).fill("neighbours").join(" ");
    expect(board([line]).clips[0].voiceover).toBe(line);
    expect(clipWords("fresh bread every morning", 13)).toBe("fresh bread");
    expect(clipWords("fresh bread every", 11)).toBe("fresh bread");
    expect(clipWords("这是一个很好的产品", 4)).toBe("这是一个");
  });

  it("asks for shorter words when one voice could not say them all", () => {
    const ctx = { kind: "brand-story" as const, knownFacts: "" };
    const words = (n: number) => Array(n).fill("word").join(" ");
    const said = (each: number, clips: number, seconds: number) =>
      storyboardIssues(board(Array(clips).fill(words(each))), {
        ...ctx,
        plan: Array.from({ length: clips }, (_, i) => ({ start: i * seconds, seconds })),
      }).join(" ");
    expect(said(20, 3, 8)).not.toMatch(/voiceover/);
    expect(said(12, 1, 5)).toMatch(/11 words or fewer in all/);
  });
});

describe("what the judge's scores fail", () => {
  const plan = clipPlan(8, "standard");
  const judge = (over: Partial<VideoJudge>, framing = 9): VideoJudge => ({
    clips: [{ clip: 1, sameSubject: 9, clean: 9, followsPlan: 9, framing, problem: "" }],
    ending: 9,
    summary: "",
    ...over,
  });

  it("a product that doesn't match the photo the video opened on", () => {
    const wrong = judge({ sourceFaithful: 1 });
    expect(visualFailures(wrong, "product-showcase", plan)).toEqual([]);
    expect(visualFailures(wrong, "product-showcase", plan, { opensOnProduct: true })).toEqual([
      { clip: 0, reason: "The product doesn't match its own photo." },
    ]);
    expect(
      visualFailures(judge({ sourceFaithful: 8 }), "product-showcase", plan, {
        opensOnProduct: true,
      }),
    ).toEqual([]);
  });

  it("bars, unless the picture was shown whole on purpose", () => {
    expect(visualFailures(judge({}, 2), "living-picture", plan)).toHaveLength(1);
    expect(visualFailures(judge({}, 2), "living-picture", plan, { shownWhole: true })).toEqual([]);
  });
});
