import { describe, expect, it } from "vitest";
import {
  creativeRedo,
  creativeScore,
  hardImageDefects,
  keepFirstRender,
  reviewKindOf,
} from "./image-defects";

describe("hardImageDefects", () => {
  it("keeps the defects a person can't publish", () => {
    const hard = [
      'The headline is misspelled: "Summmer" instead of "Summer".',
      "Garbled letters in the bottom corner.",
      "A second product appears next to the bottle.",
      "The product is shown inside a frame instead of in the scene.",
      "The badge covers the person's face.",
      "The hand has extra fingers.",
      "An invented price tag is on the shelf.",
    ];
    expect(hardImageDefects(hard)).toEqual(hard);
  });

  it("leaves taste notes as notes", () => {
    expect(
      hardImageDefects([
        "The composition feels a little crowded.",
        "Colours could be warmer to match the brand.",
        "Lighting is flat.",
        "Could use more negative space at the top.",
      ]),
    ).toEqual([]);
  });
});

describe("creative rubric", () => {
  it("weights each kind on what it must do", () => {
    const scores = { brief: 8, legibility: 8, craft: 8, joke: 3 };
    expect(creativeScore(scores, "meme")).toBeLessThan(6.5);
    expect(
      creativeScore({ brief: 8, hierarchy: 8, legibility: 8, brand: 8, craft: 8 }, "designed"),
    ).toBe(8);
    expect(creativeScore(undefined, "designed")).toBeNull();
  });

  it("redoes a weak picture once, only with fixes", () => {
    const weak = {
      issues: [],
      scores: { brief: 4, hierarchy: 4, legibility: 5, brand: 5, craft: 4 },
    };
    expect(creativeRedo(weak, "designed", 0).redo).toBe(false);
    const withFixes = { ...weak, fixes: ["Make the product twice as large and centred"] };
    expect(creativeRedo(withFixes, "designed", 0)).toMatchObject({ redo: true, reason: "score" });
    expect(creativeRedo(withFixes, "designed", 1).redo).toBe(false);
  });

  it("always redoes a hard defect, never a good picture", () => {
    expect(creativeRedo({ issues: ["The headline is misspelled."] }, "sales", 0).reason).toBe(
      "hard",
    );
    const good = {
      issues: [],
      scores: { brief: 8, hierarchy: 8, legibility: 9, brand: 8, craft: 8, offer: 8 },
      fixes: ["tiny"],
    };
    expect(creativeRedo(good, "sales", 0).redo).toBe(false);
  });

  it("keeps the first picture only when it was clearly better", () => {
    expect(keepFirstRender({ score: 6, hard: false }, { score: 7.5, hard: false })).toBe(false);
    expect(keepFirstRender({ score: 6, hard: false }, { score: 5, hard: false })).toBe(true);
    expect(keepFirstRender({ score: 6, hard: false }, { score: 9, hard: true })).toBe(true);
    expect(keepFirstRender({ score: 6, hard: true }, { score: 2, hard: false })).toBe(false);
    // Both had a hard defect: the clearly better one stays.
    expect(keepFirstRender({ score: 6, hard: true }, { score: 4, hard: true })).toBe(true);
    expect(keepFirstRender({ score: 5, hard: true }, { score: 5.2, hard: true })).toBe(false);
  });

  it("knows a meme, a sale and a native photo", () => {
    expect(reviewKindOf({ category: { id: "meme", group: "fun", register: "native" } })).toBe(
      "meme",
    );
    expect(reviewKindOf({ type: "ad" })).toBe("sales");
    expect(reviewKindOf({ category: { id: "ugc", group: "trust", register: "native" } })).toBe(
      "native",
    );
    expect(reviewKindOf({})).toBe("designed");
  });
});

describe("hardImageDefects: overlapping elements", () => {
  it("treats a logo on the headline or words over the product as hard", () => {
    const hard = [
      "The logo overlaps the headline in the bottom-right corner.",
      "Headline text runs into the product.",
      "The badge is covering the text.",
      "The headline is cut off at the edge.",
    ];
    expect(hardImageDefects(hard)).toEqual(hard);
  });

  it("does not catch plain layout notes", () => {
    expect(hardImageDefects(["The text could be larger.", "The logo is small."])).toEqual([]);
  });
});

describe("learned style (ADR-0048)", () => {
  it("asks for the style score only when the brand has a learned style", async () => {
    const { rubricFor } = await import("./image-defects");
    expect(rubricFor("designed")).not.toContain("style");
    expect(rubricFor("designed", { style: true })).toContain("style");
  });
  it("an off-style picture earns the one redo", async () => {
    const { creativeRedo } = await import("./image-defects");
    const decision = creativeRedo(
      { issues: ["off-style: a photograph where the brand paints watercolour"] },
      "designed",
      0,
    );
    expect(decision).toMatchObject({ redo: true, reason: "hard" });
    expect(creativeRedo({ issues: ["off-style: photo"] }, "designed", 1).redo).toBe(false);
  });
});

describe("best of two (Round 9, flag besttwo)", () => {
  const review = (overall: number) => ({
    issues: [],
    scores: {
      concept: overall,
      craft: overall,
      brand: overall,
      clarity: overall,
      stopping: overall,
    } as never,
    fixes: [],
  });

  it("takes a second look only for a first take under the bar, once", async () => {
    const { BEST_OF_TWO_BELOW } = await import("./image-defects");
    const low = creativeRedo(review(BEST_OF_TWO_BELOW - 1), "designed", 0, { bestOfTwo: true });
    if (low.score !== null && low.score >= 6)
      expect(low).toMatchObject({ redo: true, reason: "best" });
    expect(creativeRedo(review(9.5), "designed", 0, { bestOfTwo: true }).redo).toBe(false);
    expect(creativeRedo(review(7), "designed", 1, { bestOfTwo: true }).redo).toBe(false);
    expect(creativeRedo(review(7), "designed", 0).reason).not.toBe("best");
  });

  it("keeps the higher-scoring take, the first on a tie", () => {
    expect(
      keepFirstRender({ score: 7, hard: false, best: true }, { score: 7.2, hard: false }),
    ).toBe(false);
    expect(
      keepFirstRender({ score: 7.2, hard: false, best: true }, { score: 7.2, hard: false }),
    ).toBe(true);
    expect(keepFirstRender({ score: 7.2, hard: false, best: true }, { score: 6, hard: true })).toBe(
      true,
    );
  });
});

describe("hardImageDefects: the reviewer's own wordings", () => {
  it.each([
    "Headline reads 'Sumer' instead of 'Summer'",
    "The headline reads Sumer instead of Summer.",
    "The headline says “Grand Openning”, not “Grand Opening”.",
    "The headline should read 'Summer Sale'.",
    "The headline 'Summer' is omitted",
    "The headline is missing.",
    "The supporting line is missing from the artwork.",
    "The word 'free' is missing from the headline.",
    "Missing headline.",
    "Omits the supplied headline.",
    "The CTA 'Book now' is missing.",
    "The required price is not shown.",
    "The exact headline is not present",
    "The subheadline does not appear.",
    "No headline is visible.",
    "None of the supplied words appear.",
    "The headline doesn't match the supplied copy.",
    "The headline text is incorrect.",
    "Incorrect wording in the second line.",
    "'Restaurant' is spelled incorrectly.",
    "There is a typo in the headline.",
    "Headline 'Summer Sale' is rendered as 'Sumer Sale'",
    "The offer '20% off' is shown as '30% off'",
    "There is no headline.",
    "The headline is not fully visible.",
    "Two letters are swapped in 'Friday'.",
    "The headline is duplicated.",
    "Unrequested words 'Est. 1998' appear on the sign",
    "Unexpected logo on the mug.",
    "Text 'Lorem' is not in the brief.",
    "The text is not legible at phone size",
    "Headline is cut off at the top",
    "The last word is clipped by the right edge.",
    "The button overlaps the headline",
    "Focal subject contradicts the brief: shows a laptop, not a bakery",
    "The person has six fingers",
    "The picture is completely blank.",
    "No extra words, but the headline is misspelled.",
    "No typos and the logo overlaps the headline.",
    "The colours are not wrong; the headline is garbled.",
  ])("hard: %s", (issue) => expect(hardImageDefects([issue])).toEqual([issue]));

  it.each([
    "Too much blank space at the bottom",
    "The right side of the picture is empty.",
    "The picture is empty at the top.",
    "The headline sits in a box that feels heavy",
    "The chef is standing in a window with flat light",
    "The offer text is in a card with weak contrast",
    "No missing words.",
    "There are no missing or extra words.",
    "No words in the headline are missing.",
    "Text is correct.",
    "The text is correct and nothing is missing.",
    "Spelling is correct.",
    "The headline is not misspelled.",
    "The copy is typo-free.",
    "All words are present, without spelling errors.",
    "The logo does not overlap the headline.",
    "The headline isn't cut off.",
    "The logo nearly overlaps the headline.",
    "The typography feels generic.",
    "Wrong text colour for the brand.",
    "The headline is missing some contrast.",
    "The layout lacks text hierarchy.",
    "Extra letter spacing makes the title loose.",
    "The headline could be larger.",
    "The text is small and hard to read at a glance.",
    "Weak legibility of the small print.",
    "No clear call to action.",
    "The CTA is missing.",
    "The text reads as a block instead of a headline.",
    "The headline 'Wrong text? Missing words?' feels crowded.",
    "The photo behind the headline is cropped at the top.",
    "The palette contradicts the brief.",
    "Random lines in the background distract.",
    "The picture lacks leading lines.",
    "The person is missing eye contact.",
    "The headline clashes with the background colour.",
    "The layout needs extra text contrast.",
  ])("a note: %s", (issue) => expect(hardImageDefects([issue])).toEqual([]));
});
