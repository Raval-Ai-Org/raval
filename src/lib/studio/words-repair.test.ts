import { describe, expect, it } from "vitest";
import type { StudioJobOutput } from "./jobs";
import { applyLines, canRepairWords, draftLines } from "./words-repair";

const draft = {
  concept: "A baker's hands dusting flour",
  onImageText: "Unlock the magic of bread",
  onImageLines: ["Baked at 5am"],
  variants: [
    {
      platform: "instagram",
      title: "Bread",
      body: "Fresh today.\n\n#bread",
      chars: 20,
      hashtags: ["#bread"],
    },
  ],
} as unknown as StudioJobOutput;

describe("correcting only the words", () => {
  it("sends the lines people read, never the picture idea", () => {
    expect(draftLines(draft)).toEqual({
      headline: "Unlock the magic of bread",
      "line.0": "Baked at 5am",
      "caption.instagram": "Fresh today.",
    });
    expect(Object.keys(draftLines(draft, "caption"))).toEqual(["caption.instagram"]);
  });

  it("puts corrected lines back and keeps everything else", () => {
    const next = applyLines(draft, draftLines(draft), [
      { name: "headline", text: "Bread, out at 7" },
      { name: "concept", text: "Something else" },
      { name: "line.0", text: " " },
      { name: "caption.instagram", text: "Out of the oven at seven." },
    ]);
    expect(next.onImageText).toBe("Bread, out at 7");
    expect(next.onImageLines).toEqual(["Baked at 5am"]);
    expect(next.concept).toBe(draft.concept);
    expect(next.variants?.[0].body).toBe("Out of the oven at seven.\n\n#bread");
  });

  it("drops a highlight that is no longer in the slide's heading", () => {
    const carousel = {
      slides: [{ heading: "Grind fresh", body: "b", emphasis: "fresh" }],
    } as unknown as StudioJobOutput;
    const next = applyLines(carousel, draftLines(carousel), [
      { name: "slide.0.heading", text: "Grind it now" },
    ]);
    expect(next.slides?.[0]).toMatchObject({ heading: "Grind it now", emphasis: undefined });
  });

  it("leaves a meme's joke to a new take", () => {
    expect(canRepairWords("image", draft)).toBe(true);
    expect(canRepairWords("image", { ...draft, memeFormat: "drake" })).toBe(false);
    expect(canRepairWords("ad", draft)).toBe(false);
  });
});
