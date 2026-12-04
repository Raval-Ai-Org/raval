import { describe, expect, it } from "vitest";
import {
  creatorLanguages,
  creatorRegion,
  regionForCountry,
  STOCK_CREATORS,
  suggestCreators,
} from "./creators";
import { LANGUAGES, ugcLanguageFor } from "./options";

describe("creators for every market", () => {
  it("ids are unique and every creator has a market and languages", () => {
    const ids = STOCK_CREATORS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of STOCK_CREATORS) {
      expect(creatorRegion(c)).toBeTruthy();
      expect(creatorLanguages(c).length).toBeGreaterThan(0);
    }
  });

  it("maps a country to its market", () => {
    expect(regionForCountry("sa")).toBe("gulf");
    expect(regionForCountry("PK")).toBe("south-asia");
    expect(regionForCountry("BR")).toBe("latam");
    expect(regionForCountry("ZZ")).toBeNull();
    expect(regionForCountry(null)).toBeNull();
  });

  it("a Saudi brand writing in Arabic meets Arabic-speaking Gulf creators first", () => {
    const picks = suggestCreators({ industry: "fragrance", country: "SA", language: "ar" });
    expect(picks.length).toBeGreaterThan(0);
    const first = STOCK_CREATORS.find((c) => c.id === picks[0])!;
    expect(creatorLanguages(first)).toContain("ar");
  });

  it("a market alone is enough to suggest someone", () => {
    expect(suggestCreators({ country: "ID" }).length).toBeGreaterThan(0);
    expect(suggestCreators({})).toEqual([]);
  });
});

describe("the brief language from the brand's content language", () => {
  it("maps labels to creator language ids", () => {
    expect(ugcLanguageFor("Arabic")).toBe("ar");
    expect(ugcLanguageFor("Hebrew")).toBe("he");
    expect(ugcLanguageFor("Persian")).toBe("fa");
    expect(ugcLanguageFor("Chinese (Simplified)")).toBe("zh");
    expect(ugcLanguageFor("Klingon")).toBeNull();
    expect(ugcLanguageFor(null)).toBeNull();
  });

  it("language ids stay unique", () => {
    const ids = LANGUAGES.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
