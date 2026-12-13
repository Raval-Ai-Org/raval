import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { OUTPUT, build } from "../../scripts/build-night-pages.mjs";

describe("the website's night pages", () => {
  it("night-pages.css matches the pages' styles (run: node scripts/build-night-pages.mjs)", () => {
    expect(fs.readFileSync(OUTPUT, "utf8").replace(/\r\n/g, "\n")).toBe(build());
  });
});
