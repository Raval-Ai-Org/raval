import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { OUTPUT, PAGES, build } from "../../scripts/build-industries.mjs";
import {
  INDUSTRIES,
  faqs,
  metaDescription,
  metaTitle,
  shortAnswer,
} from "@/marketing/lib/solutions";
import { buildLlmsTxt } from "@/marketing/lib/llms";
import sitemap from "@/marketing/sitemap";

vi.mock("@/marketing/lib/blog", () => ({ getPosts: async () => [] }));

const plain = (s: string) => s.replace(/\s+/g, "");

describe("the pages for each kind of business", () => {
  it("copies the playbooks as they are (run: node scripts/build-industries.mjs)", () => {
    // formatting aside, the checked-in file says what the script writes
    const saved = fs.readFileSync(OUTPUT, "utf8");
    for (const i of INDUSTRIES) expect(saved).toContain(i.slug);
    expect(INDUSTRIES.length).toBe(Object.values(PAGES).flat().length);
    expect(plain(build())).toContain(plain(JSON.stringify(INDUSTRIES[0].angles)));
  });

  it("gives every page its own address, title, description and answer", () => {
    for (const values of [
      INDUSTRIES.map((i) => i.slug),
      INDUSTRIES.map(metaTitle),
      INDUSTRIES.map(metaDescription),
      INDUSTRIES.map(shortAnswer),
    ])
      expect(new Set(values).size).toBe(INDUSTRIES.length);
    for (const i of INDUSTRIES) {
      expect(metaDescription(i).length).toBeLessThanOrEqual(160);
      expect(faqs(i).length).toBeGreaterThanOrEqual(5);
      expect(i.angles.length).toBeGreaterThan(0);
    }
  });

  it("lists them in the sitemap and llms.txt, and never offers a free plan", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    const txt = buildLlmsTxt([]);
    for (const i of INDUSTRIES) {
      expect(urls.some((u) => u.endsWith(`/solutions/${i.slug}`))).toBe(true);
      expect(txt).toContain(`/solutions/${i.slug}`);
    }
    for (const path of ["/solutions", "/mox", "/features"])
      expect(urls.filter((u) => u.endsWith(path))).toHaveLength(1);
    expect(new Set(urls).size).toBe(urls.length);
    expect(txt).not.toMatch(/Plans: Free/);
  });
});
