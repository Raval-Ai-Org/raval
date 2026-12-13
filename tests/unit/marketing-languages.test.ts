import { describe, expect, it } from "vitest";
import { CONTENT_LANGUAGES } from "@/lib/brand-look/languages";
import { SAMPLE_POSTS, SITE_LANGUAGES } from "@/marketing/lib/languages";

describe("the website's language list", () => {
  it("is exactly the languages Mox writes in", () => {
    expect(SITE_LANGUAGES).toEqual(CONTENT_LANGUAGES);
  });

  it("only shows example posts in languages on that list", () => {
    const codes = new Set(SITE_LANGUAGES.map((l) => l.code));
    expect(SAMPLE_POSTS.filter((p) => !codes.has(p.code))).toEqual([]);
  });
});
