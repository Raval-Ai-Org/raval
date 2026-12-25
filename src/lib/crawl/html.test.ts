import { describe, expect, it } from "vitest";
import { groundCatalog } from "@/lib/products/catalog";
import { decodeEntities, extractMeta, stripHtml } from "./html";

describe("decodeEntities", () => {
  it("decodes named, decimal and hex entities once, leaving unknown ones", () => {
    expect(decodeEntities("Caf&eacute; &#038; &Eacute;clair &#x2019; &AMP; &ndash;")).toBe(
      "Café & Éclair ’ & –",
    );
    expect(decodeEntities("&amp;lt; &nope; &#9999999; &#0;")).toBe("&lt; &nope; &#9999999; &#0;");
  });
});

describe("stripHtml", () => {
  it("removes tags before decoding, so written markup stays text", () => {
    expect(stripHtml("<p>A&nbsp;&lt;b&gt; tag</p><script>x</script>")).toBe("A <b> tag");
  });

  it("lets WordPress service names be found on the page", () => {
    const text = stripHtml(
      "<li>Men&#8217;s Haircut</li><li>Cut &#038; Colour</li><li>Beard Trim &#8211; $20</li>",
    );
    const claims = ["Men's Haircut", "Cut & Colour", "Beard Trim"].map((name) => ({ name }));
    const kept = groundCatalog(claims, { text, origin: "https://salon.test" });
    expect(kept.map((c) => c.name)).toEqual(["Men's Haircut", "Cut & Colour", "Beard Trim"]);
  });
});

describe("extractMeta", () => {
  it("ends a value at its own quote, in either attribute order", () => {
    const meta = extractMeta(`
      <meta property="og:site_name" content="Joe's Diner">
      <meta content="We're Leeds' oldest diner" name="description">
      <meta name='author' content='The "Joe" family'>
      <meta property="og:title" content="Fish &amp; Chips &#8211; Joe&#039;s">`);
    expect(meta).toEqual({
      "og:site_name": "Joe's Diner",
      description: "We're Leeds' oldest diner",
      author: 'The "Joe" family',
      "og:title": "Fish & Chips – Joe's",
    });
  });
});
