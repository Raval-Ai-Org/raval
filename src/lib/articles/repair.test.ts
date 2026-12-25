import { describe, expect, it } from "vitest";
import { fitHeadings, fitTitle, repairArticle, TITLE_MAX } from "./repair";
import { articleJsonLd, geoGate, type PublishableArticle } from "./render";

describe("fitTitle", () => {
  it("cuts at a word and leaves a short title alone", () => {
    const long = `${"Better boiler care ".repeat(5)}for every home: the full guide`;
    const cut = fitTitle(long);
    expect(cut.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(long.startsWith(cut)).toBe(true);
    expect(long[cut.length]).toMatch(/[ :]/);
    expect(fitTitle("A short title")).toBe("A short title");
  });
  it("cuts text without spaces at the limit", () => {
    expect(fitTitle("锅".repeat(130))).toHaveLength(TITLE_MAX);
  });
});

describe("fitHeadings", () => {
  it("turns a later H1 into H2 and closes skipped levels", () => {
    expect(fitHeadings("Intro\n\n## A\n\n#### B\n\n#### C\n\n# D\n\nText")).toBe(
      "Intro\n\n## A\n\n### B\n\n### C\n\n## D\n\nText",
    );
    expect(fitHeadings("Intro\n\nTitle\n=====\n\nText")).toBe("Intro\n\n## Title\n\nText");
  });
  it("leaves a good outline and code blocks as written", () => {
    const good = "## A\n\n### B\n\n```sh\n# not a heading\n```\n\n## C";
    expect(fitHeadings(good)).toBe(good);
  });
  it("makes an article pass the heading and title checks", () => {
    const article: PublishableArticle = repairArticle({
      title: `${"How to look after a boiler ".repeat(5)}well`,
      dek: "",
      metaDescription: "A".repeat(130),
      takeaways: [],
      markdown: `Intro.\n\n#### Deep\n\nText.\n\n# Again\n\n${"word ".repeat(400)}`,
      faq: [],
      slug: "x",
      category: null,
      tags: [],
    });
    const url = "https://example.com/blog/x";
    const ld = articleJsonLd({
      article,
      url,
      origin: "https://example.com",
      blogUrl: null,
      brandName: "Brand",
      authorName: null,
      datePublished: "2026-01-01",
    });
    const checks = geoGate(article, url, ld).checks;
    for (const id of ["title", "one_h1", "hierarchy"]) {
      expect(checks.find((c) => c.id === id)?.ok, id).toBe(true);
    }
  });
});
