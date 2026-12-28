import { describe, expect, it } from "vitest";
import { resolveEdit } from "./edit-chat";
import type { MediaOutput } from "./jobs";
import { studioJobRenders, studioPriceLabel, studioTextOnlyRevision } from "./billing";
import {
  canFinish,
  FINISH_TARGET,
  inSeriesOrder,
  namedSlide,
  sameRequest,
  seriesEditSlot,
  slideWordsAsked,
} from "./series-edit";

const slides = (n: number, failed: number[] = []): MediaOutput[] =>
  Array.from({ length: n }, (_, i) => ({
    slot: `slide:${i}`,
    kind: "image" as const,
    ratio: "4:5" as const,
    status: failed.includes(i) ? ("failed" as const) : ("ready" as const),
  }));
const controls = { platforms: ["instagram"], slideCount: 6 } as never;
const parentJobId = "00000000-0000-4000-8000-000000000002";

describe("one slide of a set", () => {
  it("reads the slide a message names", () => {
    expect(namedSlide("Make slide 3 darker", 6)).toBe(2);
    expect(namedSlide("the 2nd slide needs a dog", 6)).toBe(1);
    expect(namedSlide("bigger headline on the last slide", 6)).toBe(5);
    expect(namedSlide("change the cover", 6)).toBe(0);
    expect(namedSlide("third frame: warmer light", 4)).toBe(2);
  });

  it("leaves messages about the whole set, two slides or no real slide alone", () => {
    for (const text of [
      "make every slide darker",
      "swap slides 2 and 3",
      "slide 9 is dull",
      "darker",
    ])
      expect(namedSlide(text, 6)).toBeNull();
    expect(namedSlide("slide 2 like slide 4", 6)).toBeNull();
  });

  it("sends one slide, a caption, or the set", () => {
    const ctx = { type: "carousel" as const, media: slides(6), wordsTarget: "all" };
    expect(resolveEdit("slide 3 darker", "picture", ctx)).toMatchObject({
      target: "slide:2",
      slide: 3,
    });
    expect(resolveEdit("Shorter caption", "words", ctx).target).toBe("captions");
    expect(resolveEdit("Rewrite the slide headlines", "words", ctx).target).toBe("all");
    expect(resolveEdit("Warmer colours", "picture", ctx).target).toBe("media");
    // Drawn by code: there is no picture of its own to change.
    expect(resolveEdit("slide 3 darker", "picture", { ...ctx, media: [] }).target).toBe("media");
  });

  it("prices one slide as one picture and a caption as words", () => {
    const edit = (target: string) => ({
      type: "carousel" as const,
      controls,
      parentJobId,
      refine: { instruction: "x x", target },
    });
    expect(studioPriceLabel(edit("slide:2"))).toBe("1 credit");
    expect(studioPriceLabel(edit("media"))).toBe("5 credits");
    expect(studioPriceLabel(edit(FINISH_TARGET))).toBe("5 credits");
    expect(studioPriceLabel(edit("captions"))).toBe("Included");
    expect(studioJobRenders(edit("slide:2"))).toBe(true);
    expect(studioTextOnlyRevision(edit("captions"))).toBe(true);
    expect(seriesEditSlot({ ...edit("slide:2"), type: "image" })).toBeNull();
  });

  it("knows when words change and puts a slide back in its place", () => {
    expect(slideWordsAsked('change the headline to "Open now"')).toBe(true);
    expect(slideWordsAsked("use a darker background")).toBe(false);
    const [a, b, c] = slides(3);
    expect(inSeriesOrder([a, c, b]).map((m) => m.slot)).toEqual(["slide:0", "slide:1", "slide:2"]);
  });
});

describe("finishing a set that stopped halfway", () => {
  const job = (over: Record<string, unknown> = {}) =>
    ({
      type: "carousel",
      status: "failed",
      error: { category: "provider", message: "", retryable: true },
      input: { intent: { brief: "Five tips" }, controls },
      output: { slides: [{ heading: "a", body: "" }], media: slides(6, [4]) },
      ...over,
    }) as never;

  it("only finishes what a retry can fix", () => {
    expect(canFinish(job())).toBe(true);
    expect(canFinish(job({ error: { category: "safety", message: "", retryable: true } }))).toBe(
      false,
    );
    expect(canFinish(job({ status: "succeeded" }))).toBe(false);
    expect(canFinish(job({ output: {} }))).toBe(false);
    expect(
      canFinish(job({ input: { controls: { ...(controls as object), productId: "p" } } })),
    ).toBe(false);
  });

  it("starts afresh when the person changed something", () => {
    const now = { brief: "Five tips ", controls: { platforms: ["instagram"], slideCount: 6 } };
    expect(sameRequest(job(), now)).toBe(true);
    expect(sameRequest(job(), { ...now, brief: "Six tips" })).toBe(false);
    expect(sameRequest(job(), { ...now, controls: { ...now.controls, slideCount: 7 } })).toBe(
      false,
    );
  });
});
