import { describe, expect, it } from "vitest";
import { copyIssue, genericPhrases } from "./copy-qa";

describe("copy QA", () => {
  it("finds generic AI phrasing", () => {
    expect(genericPhrases("Elevate your mornings. Say goodbye to bad coffee")).toEqual([
      "elevate",
      "say goodbye to",
    ]);
  });

  it("passes specific copy", () => {
    expect(
      copyIssue({
        onImageText: "Baked while you sleep",
        variants: [{ platform: "instagram", body: "Our sourdough is on the shelf by 7am." }],
      } as never),
    ).toBeNull();
  });

  it("flags generic captions, but keeps the person's own words", () => {
    const out = {
      variants: [{ platform: "instagram", body: "Unlock your best skin this winter." }],
    } as never;
    expect(copyIssue(out)).toMatch(/unlock/);
    expect(copyIssue(out, "a post: unlock your best skin")).toBeNull();
  });

  it("flags on-picture text too long to read", () => {
    expect(
      copyIssue({
        onImageText:
          "Our brand new winter collection is finally here and you will absolutely love every piece",
      } as never),
    ).toMatch(/too long/);
  });

  it.each([
    "Unlocked phones, any SIM",
    "Your bike unlocks from the app",
    "Unlock your bike from the app",
    "Seamless gutters, fitted in a day",
    "Seamless leggings that stay put",
    "Seamless socks for sensitive feet",
    "Embarkation starts at 8:15",
    "Elevated garden beds",
    "Elevate your injured leg for 20 minutes",
    "Fresh in today's bake",
    "Unleash the dogs at our fenced park",
    "A fast-paced card game for four",
    "A one-stop flight to Lahore",
    "A handwoven tapestry from Hunza",
    "No busques más de una talla",
  ])("leaves a literal use alone: %s", (text) => {
    expect(genericPhrases(text)).toEqual([]);
  });

  it.each([
    "Unlock your full potential",
    "A seamless experience from start to finish",
    "In today's fast-paced world, coffee matters",
    "Take your kitchen to the next level",
    "Embark on a flavour journey",
    "Unleash your inner chef",
    "Seamless comfort. Unlock more.",
    "Lleva tu negocio al siguiente nivel",
    "En el mundo acelerado de hoy, respira",
    "Desbloquea tu potencial",
    "No busques más: tu café",
    "In der heutigen schnelllebigen Welt",
    "Bring dein Geschäft auf das nächste Level",
    "ارتقِ بعملك إلى المستوى التالي",
    "أطلق العنان لإبداعك",
    "آج کی تیز رفتار دنیا میں",
    "اپنے کاروبار کو اگلے درجے پر لے جائیں",
  ])("flags the cliché: %s", (text) => {
    expect(genericPhrases(text).length).toBeGreaterThan(0);
  });

  it("reads Story frames, scripts and the words on an ad", () => {
    const line = "Elevate your mornings";
    expect(copyIssue({ story: { frames: [{ heading: line }] } } as never)).toMatch(/elevate/);
    expect(copyIssue({ script: { hook: line, beats: [] } } as never)).toMatch(/elevate/);
    expect(copyIssue({ adOnImage: { headline: line, points: [] } } as never)).toMatch(/elevate/);
  });

  it("doesn't count a word the person wrote towards a second signal", () => {
    const out = { onImageText: "Seamless comfort, fast-paced days" } as never;
    expect(copyIssue(out)).toMatch(/seamless/);
    expect(copyIssue(out, "our seamless range")).toBeNull();
  });
});
