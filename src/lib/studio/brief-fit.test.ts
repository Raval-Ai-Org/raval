import { describe, expect, it } from "vitest";
import { readBrief } from "./brief-read";
import { briefFitIssues, figuresIn } from "./brief-fit";

const values = (text: string) => figuresIn(text).map((f) => f.value);
const fit = (
  brief: string,
  copy: { headline?: string; lines?: string[]; visual?: string; known?: string },
) =>
  briefFitIssues({
    read: readBrief(brief),
    headline: copy.headline,
    lines: copy.lines,
    visual: copy.visual,
    knownFacts: `${brief}\n${copy.known ?? ""}`,
  }).join(" ");

describe("figuresIn", () => {
  it("reads one number however it is written", () => {
    for (const same of ["1,000", "1.000", "1000", "1k", "١٠٠٠", "١٬٠٠٠", "۱۰۰۰"])
      expect(values(same)).toEqual(["1000"]);
    expect(values("1,00,000")).toEqual(["100000"]);
    expect(values("$1,299.50 and 19.90")).toEqual(["1299.5", "19.9"]);
    expect(values("0.125 and 1.5")).toEqual(["0.125", "1.5"]);
  });
});

describe("briefFitIssues: good copy costs no rewrite", () => {
  const plants = "mistakes people make when watering houseplants";

  it("lets a list count and number itself", () => {
    for (const copy of [
      {
        headline: "5 watering mistakes",
        lines: ["1. Too often", "2) Cold water", "Step 3: Drain"],
      },
      { headline: "3 ways to stop watering wrong" },
      { headline: "Houseplants: 7 common winter mistakes" },
    ])
      expect(fit(plants, copy)).toBe("");
    expect(fit("نصائح لتخزين القهوة", { headline: "٥ نصائح لتخزين القهوة" })).toBe("");
    expect(fit("errores al regar plantas", { headline: "5 errores al regar" })).toBe("");
  });

  it("compares figures, not how they are written", () => {
    expect(fit("Our stadium has 1,000 seats", { headline: "1000 seats in the stadium" })).toBe("");
    expect(fit("Sofa now $2000", { headline: "Sofa, $2,000" })).toBe("");
    expect(fit("خصم 20% على القهوة", { headline: "خصم ٢٠٪ على القهوة" })).toBe("");
  });

  it("doesn't call copy in another language off the subject", () => {
    const brief = "announce our winter sale on coats";
    expect(fit(brief, { headline: "تخفيضات الشتاء", lines: ["معاطف دافئة لكل العائلة"] })).toBe("");
    expect(
      fit(brief, {
        headline: "Warm durch die Kälte",
        lines: ["Jetzt reduziert: Mäntel für dich und die Familie"],
      }),
    ).toBe("");
  });

  it("still catches drift in the same language, and in a described picture", () => {
    const brief = "announce our winter sale on coats";
    expect(fit(brief, { headline: "Glow for you and your skin" })).toMatch(/drifted/);
    expect(
      fit(brief, {
        headline: "بشرة مشرقة",
        visual:
          "A glass serum bottle stands on wet stone in the soft morning light, with small drops of water around it and a pale green leaf that casts a long shadow",
      }),
    ).toMatch(/drifted/);
  });

  it("reads quoted words whatever the quote marks, and skips them with no copy to read", () => {
    const brief = "Coffee post that says “Don’t rush.”";
    expect(fit(brief, { headline: "Don't rush", lines: ["Slow coffee"] })).toBe("");
    expect(fit(brief, { headline: "Hurry up", lines: ["Fast coffee"] })).toMatch(/exact words/);
    // An ad reaches this check with its title only.
    expect(fit(brief, { visual: "Slow morning ad" })).toBe("");
  });
});

describe("briefFitIssues: invented figures are still caught", () => {
  it("in any digits, for prices, percentages, counts and claims", () => {
    const brief = "mistakes people make when watering houseplants";
    for (const [headline, figure] of [
      ["Watering mistakes: 50% off", "50"],
      ["Watering kit for $5", "5"],
      ["5% fewer watering mistakes", "5"],
      ["10 years of watering tips", "10"],
      ["Houseplants: only 5 left", "5"],
      ["The #1 houseplants shop", "1"],
      ["Houseplants for 10k homes", "10k"],
      ["50 houseplants mistakes", "50"],
    ])
      expect(fit(brief, { headline }), headline).toContain(`brand's facts: ${figure}.`);
  });

  it("in Arabic and Persian digits", () => {
    const issue = fit("عرض على القهوة هذا الأسبوع", {
      headline: "خصم ٥٠٪ على القهوة",
      lines: ["حتى ۳۰ يناير"],
    });
    expect(issue).toContain("50, 30");
  });

  it("does not take a German date for a list marker", () => {
    expect(fit("Winterfest im Laden", { headline: "Winterfest", lines: ["5. Dezember"] })).toMatch(
      /: 5\./,
    );
  });

  it("does not let 10 stand for 10k", () => {
    expect(fit("10 houseplants", { headline: "10k houseplants" })).toMatch(/10k/);
  });
});

describe("quoted words", () => {
  it("asks for the first quote and only what fits beside it", () => {
    const brief =
      'Post saying "Fresh bread every single morning", "Baked by hand in our kitchen", "Open from seven until noon" and "Ask us about our birthday cakes"';
    const issues = fit(brief, { headline: "Bread" });
    expect(issues).toContain("Fresh bread every single morning");
    expect(issues).toContain("Baked by hand in our kitchen");
    expect(issues).not.toContain("birthday cakes");
  });
});
