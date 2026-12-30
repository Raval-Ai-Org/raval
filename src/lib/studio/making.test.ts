import { describe, expect, it } from "vitest";
import { isTextPiece, jobPicture, makingCount, makingPictures, makingRatio } from "./making";
import type { MediaOutput, StudioJob } from "./jobs";

const media = (slot: string, over: Partial<MediaOutput> = {}): MediaOutput => ({
  slot,
  kind: "image",
  ratio: "4:5",
  status: "ready",
  url: `https://x.test/${slot}.jpg`,
  ...over,
});

describe("making", () => {
  it("takes the shape from the picture, then the person's choice, then the format", () => {
    expect(makingRatio("image", { ratio: "16:9" }, [media("main", { ratio: "1:1" })])).toBe("1:1");
    expect(makingRatio("image", { ratio: "16:9" })).toBe("16:9");
    expect(makingRatio("video")).toBeTruthy();
    expect(makingRatio("article", { ratio: "16:9" })).toBe("4:5");
  });

  it("knows which pieces are read rather than looked at", () => {
    expect(isTextPiece("social", { includeImage: false })).toBe(true);
    expect(isTextPiece("social", { includeImage: true })).toBe(false);
    expect(isTextPiece("script")).toBe(true);
    expect(isTextPiece("image")).toBe(false);
  });

  it("gives a set one place per slide, filled as each is ready", () => {
    const pictures = makingPictures("carousel", { slideCount: 4 }, [
      media("slide:0"),
      media("slide:2"),
      media("slide:1", { status: "pending", url: undefined }),
    ]);
    expect(pictures.map((p) => !!p.url)).toEqual([true, false, true, false]);
  });

  it("counts a video Story as one piece", () => {
    expect(makingCount("story", { storyMode: "video", frameCount: 3 })).toBe(1);
    expect(makingCount("story", { storyMode: "frames", frameCount: 3 })).toBe(3);
  });

  it("shows a job's main picture, and nothing before there is one", () => {
    const job = (m: MediaOutput[]) =>
      ({ type: "image", input: { controls: {} }, output: { media: m } }) as unknown as StudioJob;
    expect(jobPicture(job([media("option:1"), media("main")])).url).toContain("main");
    expect(jobPicture(job([])).url).toBeNull();
  });
});
