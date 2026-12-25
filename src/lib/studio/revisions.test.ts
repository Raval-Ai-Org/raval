import { describe, expect, it } from "vitest";
import type { StudioJobOutput } from "./jobs";
import { retainStudioMedia } from "./revisions";

const onImage = (headline: string) => ({
  headline,
  support: "",
  badge: "",
  points: [],
  cta: "Shop now",
});

describe("a words-only edit", () => {
  it("keeps the words drawn on the ad's picture, and takes the new copy", () => {
    const previous = { adOnImage: onImage("Dry all winter") } as StudioJobOutput;
    const revised = {
      adOnImage: onImage("Words nobody saw"),
      ads: [{ label: "A", primaryText: "New", headline: "New", description: "", cta: "Shop now" }],
    } as StudioJobOutput;
    const kept = retainStudioMedia(previous, revised, "captions");
    expect(kept.adOnImage?.headline).toBe("Dry all winter");
    expect(kept.ads?.[0].primaryText).toBe("New");
  });

  it("keeps a post's drawn line, and adds none to a picture without words", () => {
    const revised = { onImageText: "New line", onImageLines: ["new"] } as StudioJobOutput;
    const drawn = { onImageText: "Old line", onImageLines: ["old"] } as StudioJobOutput;
    expect(retainStudioMedia(drawn, revised, "captions")).toMatchObject(drawn);
    expect(retainStudioMedia({}, revised, "captions").onImageText).toBeUndefined();
  });
});
