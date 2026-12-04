import { describe, expect, it } from "vitest";
import { clipRoles } from "./structure";
import { hooksFor } from "./hooks";
import { kindForTemplate, pickVideoKind, usableKind, VIDEO_KINDS, videoKind } from "./kinds";
import { clipPlan, maxVideoSeconds, MAX_VIDEO_CLIPS } from "./lengths";
import { mapBounded } from "./parallel";
import { openingPhotoFor, reframePrompt } from "./opening-frame";
import { settleVideoControls } from "./settle";
import {
  allDrawable,
  drawPlan,
  foldDigits,
  normalText,
  unknownNumbersIn,
  unspacedScript,
  wordUnits,
} from "./text";
import { storyboardIssues, unknownClaims, type VideoStoryboard } from "./storyboard";

describe("unboxing and hands-on close-up kinds", () => {
  it("are listed once, with beats and openings", () => {
    for (const id of ["unboxing", "demo-hands-closeup"] as const) {
      expect(VIDEO_KINDS.filter((k) => k.id === id)).toHaveLength(1);
      expect(videoKind(id).people).toBe("hands");
      expect(clipRoles(id, 3)).toHaveLength(3);
      expect(hooksFor(id, "hands").length).toBeGreaterThan(0);
    }
    expect(hooksFor("unboxing", "hands").map((h) => h.id)).toContain("first-tear");
  });

  it("the Unboxing template makes an unboxing", () => {
    expect(kindForTemplate("video-unboxing")).toBe("unboxing");
    expect(pickVideoKind("Unboxing our new headphones")).toBe("unboxing");
    expect(pickVideoKind("ASMR close-up of our keyboard")).toBe("demo-hands-closeup");
  });

  it("a service with no product never gets them", () => {
    expect(pickVideoKind("Unboxing day", { service: true })).toBe("how-it-works");
    expect(usableKind("demo-hands-closeup", { service: true })).toBe("how-it-works");
    expect(pickVideoKind("Unboxing day", { service: true, product: true })).toBe("unboxing");
  });
});

describe("kind from the brief read and other languages", () => {
  it("reads the deliverable first", () => {
    expect(pickVideoKind("anything", { read: { deliverable: "promo-offer" } })).toBe(
      "offer-teaser",
    );
    expect(pickVideoKind("anything", { read: { deliverable: "greeting" } })).toBe("mood-broll");
    expect(pickVideoKind("How to fold it", { read: { deliverable: "tips" } })).toBe("how-it-works");
  });

  it.each([
    ["خصم ٢٠٪ على كل العطور", "offer-teaser"],
    ["فتح العلبة لساعتنا الجديدة", "unboxing"],
    ["کیسے استعمال کریں", "how-it-works"],
    ["Oferta de verano en toda la tienda", "offer-teaser"],
    ["Déballage de notre nouveau parfum", "unboxing"],
    ["Passo a passo para usar o creme", "how-it-works"],
    ["Lançamento da nova coleção", "product-showcase"],
  ] as const)("%s → %s", (brief, kind) => {
    expect(pickVideoKind(brief)).toBe(kind);
  });

  it("settle passes the brief read to the pick", () => {
    const settled = settleVideoControls({
      type: "video",
      controls: {} as never,
      brief: "Introducing our new candle range",
    });
    expect(settled.videoKind).toBe("product-showcase");
  });
});

describe("text in every script", () => {
  it("folds Arabic-Indic, Persian and Devanagari digits", () => {
    expect(foldDigits("٢٠٪ و ۱۵ و १२")).toBe("20٪ و 15 و 12");
    expect(unknownNumbersIn("خصم ٢٠٪", "Summer sale 20% off")).toEqual([]);
    expect(unknownNumbersIn("خصم ٣٠٪", "Summer sale 20% off")).toEqual(["30"]);
  });

  it("keeps letters of every alphabet", () => {
    expect(normalText("عضويّة 100%")).toBe("عضوية 100");
    expect(normalText("Orgánico!")).toBe("orgánico");
  });

  it("counts CJK and Thai by characters", () => {
    expect(wordUnits("three plain words")).toBe(3);
    expect(wordUnits("这是一个很好的产品")).toBe(5);
    expect(wordUnits("สินค้าดีมาก")).toBe(3);
    expect(unspacedScript("新品上市")).toBe(true);
    expect(unspacedScript("새로운 제품")).toBe(false);
  });

  it("draws Latin as written, Arabic right to left, and leaves the rest out", () => {
    expect(drawPlan("Summer sale")).toEqual({ draw: true, rtl: false });
    expect(drawPlan("عرض الصيف")).toMatchObject({ draw: true, rtl: true, font: "Vazirmatn" });
    expect(drawPlan("آج کا آفر")).toMatchObject({ draw: true, rtl: true });
    expect(drawPlan("מבצע קיץ")).toEqual({ draw: false, rtl: true });
    expect(drawPlan("新品上市").draw).toBe(false);
    expect(drawPlan("नया ऑफ़र").draw).toBe(false);
    expect(allDrawable(["Sale", "新品"]).draw).toBe(false);
  });
});

describe("storyboard checks in other languages", () => {
  const sb = (voiceover: string, onScreen = ""): VideoStoryboard => ({
    logline: "x",
    bible: { cast: [], product: "p", setting: "s", lighting: "l", palette: "", camera: "" },
    clips: [
      {
        opensOn: "the box on a table",
        shots: [{ start: 0, end: 3, camera: "", action: "hands open the box", cast: [] }],
        endsOn: "the product held up",
        sound: "",
        onScreen,
        voiceover,
      },
    ],
  });
  const ctx = {
    kind: "unboxing" as const,
    plan: [{ start: 0, seconds: 8 }],
    knownFacts: "Our new perfume",
  };

  it("finds an unknown Arabic-Indic number and an Arabic claim", () => {
    const issues = storyboardIssues(sb("خصم ٥٠٪ اليوم"), ctx);
    expect(issues.some((i) => i.includes('"50"'))).toBe(true);
    expect(unknownClaims("عطر عضوي مضمون", "Our perfume")).toEqual(
      expect.arrayContaining(["عضوي", "مضمون"]),
    );
    expect(unknownClaims("100% orgánico y garantizado", "")).toEqual(
      expect.arrayContaining(["orgánico", "garantizado"]),
    );
    expect(unknownClaims("Certifié bio", "certifié")).toEqual([]);
  });

  it("measures a Chinese voiceover by characters", () => {
    const long = "这".repeat(60);
    expect(storyboardIssues(sb(long), ctx).some((i) => i.includes("words or fewer"))).toBe(true);
    expect(
      storyboardIssues(sb("这是一个很好的产品"), ctx).some((i) => i.includes("words or fewer")),
    ).toBe(false);
  });
});

describe("product videos open on the product's own photo", () => {
  it("decides the opening photo", () => {
    const product = { referenceAssetIds: ["a"], productId: "p" };
    expect(openingPhotoFor("product-demo", product)).toBe("product");
    expect(openingPhotoFor("product-showcase", product)).toBe("product");
    expect(openingPhotoFor("product-motion", product)).toBe("product");
    // An unboxing opens on the closed box; the product is its reveal.
    expect(openingPhotoFor("unboxing", product)).toBeNull();
    expect(openingPhotoFor("product-motion", { referenceAssetIds: ["a"] })).toBe("chosen");
    expect(openingPhotoFor("living-picture", { referenceAssetIds: ["a"] })).toBe("chosen");
    expect(openingPhotoFor("product-demo", { productId: "p" })).toBeNull();
  });

  it("a product reframe only extends the background", () => {
    const prompt = reframePrompt({
      ratio: "9:16",
      brandName: "Acme",
      keepLogo: false,
      subject: "product",
    });
    expect(prompt).toMatch(/kept exactly as photographed/);
    expect(prompt).not.toMatch(/headline/);
  });
});

describe("lengths and parallel work", () => {
  it("a storyboard never plans more clips than it can hold", () => {
    expect(clipPlan(60, "standard")).toHaveLength(MAX_VIDEO_CLIPS);
    expect(maxVideoSeconds("standard")).toBe(32);
    expect(maxVideoSeconds("long")).toBe(60);
  });

  it("runs a few at a time and keeps the order", async () => {
    let running = 0;
    let most = 0;
    const out = await mapBounded([5, 1, 4, 2, 3], 3, async (n) => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((r) => setTimeout(r, n));
      running -= 1;
      return n * 10;
    });
    expect(out).toEqual([50, 10, 40, 20, 30]);
    expect(most).toBe(3);
    await expect(
      mapBounded([1, 2], 2, async (n) => {
        if (n === 2) throw new Error("no");
        return n;
      }),
    ).rejects.toThrow("no");
  });
});
