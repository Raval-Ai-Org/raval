import { describe, expect, it } from "vitest";
import type { Memory } from "@/lib/memory/contracts";
import type { StudioJobOutput } from "@/lib/studio/jobs";
import {
  brandWarnings,
  checkPiece,
  pieceTexts,
  unknownClaims,
  usesWord,
  wordsToAvoid,
  wrongScript,
} from "./piece";

const memory = (body: string, over: Partial<Memory> = {}): Memory => ({
  id: "m1",
  body,
  kind: "rule",
  topic: "voice" as Memory["topic"],
  source: "manual" as Memory["source"],
  expiresAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
  ...over,
});

const caption = (body: string) =>
  ({
    variants: [{ platform: "instagram", title: "", body, hashtags: [], chars: 0 }],
  }) as StudioJobOutput;

const check = (output: StudioJobOutput, over: Partial<Parameters<typeof checkPiece>[0]> = {}) =>
  checkPiece({
    texts: pieceTexts(output),
    look: { writing: {} },
    memories: [],
    brief: "",
    knownFacts: "",
    ...over,
  });
const codes = (issues: ReturnType<typeof check>) => issues.map((i) => i.code);

describe("brand words", () => {
  const look = { writing: { bannedWords: ["cheap"] } };

  it("finds a banned word on a slide, a Story frame, an ad and in an article", () => {
    const outputs = [
      { slides: [{ heading: "Cheap flights", body: "" }] },
      {
        story: {
          mode: "frames",
          theme: "tip",
          frames: [{ role: "x", heading: "Cheap", body: "" }],
        },
      },
      { ads: [{ label: "", primaryText: "A cheap deal", headline: "", description: "", cta: "" }] },
      { article: { title: "T", dek: "", markdown: "So cheap.", takeaways: [] } },
    ] as unknown as StudioJobOutput[];
    for (const output of outputs) expect(codes(check(output, { look }))).toEqual(["banned_word"]);
  });

  it("leaves the person's own words, names, links and longer words alone", () => {
    expect(check(caption("So cheap"), { look, brief: "Say it is cheap" })).toEqual([]);
    expect(check(caption("Cheap Eats is open"), { look, names: ["Cheap Eats"] })).toEqual([]);
    expect(check(caption("https://a.com/cheap cheaper"), { look })).toEqual([]);
    expect(usesWord("करी", "कर")).toBe(false);
  });

  it("never reads art direction as copy", () => {
    const output = { slides: [{ heading: "Hi", body: "", visual: "cheap set" }], concept: "cheap" };
    expect(check(output as StudioJobOutput, { look })).toEqual([]);
  });

  it("flags only the word a memory says to avoid", () => {
    expect(wordsToAvoid(memory('Don\'t say "clients", say "guests"'))).toEqual(["clients"]);
    expect(wordsToAvoid(memory('Always say "guests", never "clients" or "users"'))).toEqual([
      "clients",
      "users",
    ]);
    expect(wordsToAvoid(memory('"Cheap" is a word we never use'))).toEqual(["Cheap"]);
    const memories = [memory('Never say "clients"')];
    expect(codes(check(caption("Our clients love it"), { memories }))).toEqual(["avoided_word"]);
    const past = [memory('Never say "clients"', { expiresAt: "2020-01-01T00:00:00Z" })];
    expect(check(caption("Our clients love it"), { memories: past })).toEqual([]);
  });
});

describe("language", () => {
  const english = "Fresh bread baked every morning in our shop";
  it("flags an English caption for an Arabic brand", () => {
    const look = { writing: { language: "Arabic" } };
    expect(codes(check(caption(english), { look }))).toEqual(["language"]);
    expect(check(caption(english), { look, brief: "Write about our fresh morning bread" })).toEqual(
      [],
    );
    expect(check(caption("خبز طازج كل صباح في متجرنا مع iPhone Pro Max"), { look })).toEqual([]);
  });

  it("never flags what letters can't tell", () => {
    for (const language of ["Roman Urdu", "Spanish", "Punjabi", "English", undefined])
      expect(wrongScript(english, language)).toBe(false);
    expect(wrongScript("ప్రతి ఉదయం తాజా రొట్టె మా దుకాణంలో లభిస్తుంది", "Telugu")).toBe(false);
    expect(wrongScript("AirPods Pro", "Japanese")).toBe(false);
  });
});

describe("figures on the picture", () => {
  it("flags a price or percentage nobody gave", () => {
    const issues = check({ onImageText: "40% off today" }, { knownFacts: "Sale: 50% off" });
    expect(issues).toMatchObject([{ code: "figure", quote: "40%" }]);
    expect(unknownClaims("Now $19.99", "costs 24.99")).toEqual(["$19.99"]);
  });

  it("knows the same figure in other digits and formats", () => {
    expect(unknownClaims("خصم ٤٠٪", "40% off")).toEqual([]);
    expect(unknownClaims("$19.99", "Price: 19,99 €")).toEqual([]);
    expect(unknownClaims("Rs. 1,200", "Rs 1200")).toEqual([]);
    expect(unknownClaims("$5k", "5,000 dollars")).toEqual([]);
    expect(unknownClaims("50% off", "Everything half price")).toEqual([]);
    expect(unknownClaims("Save 20%", "", "Was $50, now $40")).toEqual([]);
  });

  it("ignores counts, steps, years and sayings", () => {
    for (const line of ["5 mistakes", "1/6", "Step 2", "Since 2019", "24/7", "100% cotton"])
      expect(unknownClaims(line, "")).toEqual([]);
  });

  it("reads drawn words only", () => {
    expect(check(caption("Save 40% now"))).toEqual([]);
  });
});

describe("placeholders", () => {
  it("flags one nobody filled in, not a real link", () => {
    expect(codes(check(caption("Book at [your link]")))).toEqual(["link"]);
    expect(codes(check(caption("Go to www.yourwebsite.com")))).toEqual(["link"]);
    const real = "See [Website](https://a.com) and https://mellox.ai/l/abcd2345";
    expect(check(caption(real))).toEqual([]);
  });
});

describe("the whole piece", () => {
  it("is empty for a clean piece", () => {
    expect(check(caption("Fresh bread, every morning."))).toEqual([]);
  });

  it("returns warnings, and none when the check itself breaks", () => {
    const args = { look: null, memories: [memory('Never say "cheap"')], brief: "", knownFacts: "" };
    expect(brandWarnings(caption("So cheap"), args)).toEqual([
      'Uses "cheap", which your team asked Mellox to avoid',
    ]);
    expect(brandWarnings(caption("So cheap"), { ...args, memories: null as never })).toEqual([]);
  });
});
