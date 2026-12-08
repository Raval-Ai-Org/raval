import { describe, expect, it } from "vitest";
import { MARKET_COUNTRIES, MARKET_GROUPS } from "../markets";
import { DESIGN_SCHOOLS } from "./design";
import { designSchoolLine, SCHOOL_LINE_MAX, videoSchoolLine } from "./index";
import { VIDEO_SCHOOLS } from "./video";

describe("market schools", () => {
  it("gives every market a design and a video line within the limit", () => {
    for (const code of MARKET_COUNTRIES) {
      for (const line of [designSchoolLine(code), videoSchoolLine(code)]) {
        expect(line, code).toBeTruthy();
        expect(line!.length, `${code} (${line!.length}): ${line}`).toBeLessThanOrEqual(
          SCHOOL_LINE_MAX,
        );
        expect(line, code).toMatch(/Brand look wins\.$/);
      }
    }
  });

  it("covers exactly the market groups and their countries", () => {
    const ids = MARKET_GROUPS.map((g) => g.id).sort();
    for (const schools of [DESIGN_SCHOOLS, VIDEO_SCHOOLS]) {
      expect(Object.keys(schools).sort()).toEqual(ids);
      for (const group of MARKET_GROUPS) {
        for (const code of Object.keys(schools[group.id]!.countries ?? {})) {
          expect(group.countries, `${group.id}: ${code}`).toContain(code);
        }
      }
    }
  });

  it("tells neighbouring markets apart", () => {
    for (const [a, b] of [
      ["SA", "AE"],
      ["JP", "KR"],
      ["FR", "DE"],
      ["BR", "MX"],
    ]) {
      expect(designSchoolLine(a)!.split(": ")[1]).not.toBe(designSchoolLine(b)!.split(": ")[1]);
    }
  });

  it("reads codes in any case and says nothing for an unknown country", () => {
    expect(designSchoolLine("jp")).toBe(designSchoolLine("JP"));
    for (const code of [null, undefined, "", "ZZ", "RU"]) {
      expect(designSchoolLine(code)).toBeNull();
      expect(videoSchoolLine(code)).toBeNull();
    }
  });
});
