import { describe, expect, it } from "vitest";
import { stripHtml } from "./html";
import { pagesText } from "./page-text";

const nav = "<nav><a>Home</a><a>Our story</a><a>Contact us</a></nav>";
const page = (label: string, body: string) => ({
  label: `[PAGE ${label}]`,
  html: `${nav}<p>${body}</p>`,
});

describe("the website text a brand scan reads", () => {
  it("keeps a repeated menu once", () => {
    const text = pagesText(
      [page("a", "Bread baked daily."), page("b", "Cakes to order.")],
      stripHtml,
      5000,
    );
    expect(text.match(/Our story/g)).toHaveLength(1);
    expect(text).toContain("Bread baked daily.");
    expect(text).toContain("Cakes to order.");
  });

  it("gives the last page its share when the first ones are long", () => {
    const long = (word: string) => Array.from({ length: 900 }, (_, i) => `${word}${i}`).join(" ");
    const text = pagesText(
      [
        page("one", long("alpha")),
        page("two", long("beta")),
        page("pricing", "Plans start at $49."),
      ],
      stripHtml,
      6000,
    );
    expect(text.length).toBeLessThanOrEqual(6000);
    expect(text).toContain("Plans start at $49.");
    expect(text).toContain("beta0");
  });

  it("never reads a script as words", () => {
    const text = pagesText(
      [{ label: "[P]", html: "<script>var a = '<p>secret</p>';</script><p>Hello there</p>" }],
      stripHtml,
      500,
    );
    expect(text).toBe("[P]\nHello there");
  });
});
