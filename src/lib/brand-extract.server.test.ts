import { describe, expect, it, vi } from "vitest";
import {
  archiveUrl,
  hasReadableContent,
  looksLikeBlockPage,
  pickLogo,
  readSitePage,
} from "./brand-extract.server";
import { domainLabel, isAboutSite } from "@/lib/research/sources";

const PAGE = `<html><head><title>Brand</title></head><body>${"Real copy. ".repeat(50)}</body></html>`;
const WALL = "<html><body><h1>Access Denied</h1>You don't have permission.</body></html>";

type Opts = { headers?: Record<string, string> };
const fetcher = (answer: (url: string, ua: string) => string) =>
  vi.fn(async (url: string | URL, opts: Opts = {}) =>
    answer(String(url), opts.headers?.["User-Agent"] ?? ""),
  );

describe("looksLikeBlockPage", () => {
  it("treats empty and bot-wall pages as blocked, real pages as readable", () => {
    expect(looksLikeBlockPage("")).toBe(true);
    expect(looksLikeBlockPage(WALL)).toBe(true);
    expect(looksLikeBlockPage(PAGE)).toBe(false);
    // A big page that merely mentions a captcha is a real page.
    expect(looksLikeBlockPage(`${PAGE.repeat(60)} captcha`)).toBe(false);
  });
});

describe("readSitePage", () => {
  it("reads a normal site directly, once", async () => {
    const f = fetcher(() => PAGE);
    const read = await readSitePage("https://a.com/", { archive: true }, f as never);
    expect(read).toEqual({ html: PAGE, via: "direct" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("always reads as MelloxBrandBot, never as a disguised browser", async () => {
    const f = fetcher(() => "");
    await readSitePage("https://a.com/", { archive: true }, f as never);
    for (const call of f.mock.calls)
      expect((call[1] as Opts).headers?.["User-Agent"]).toContain("MelloxBrandBot");
  });

  it("falls back to the archive when every direct read is a wall (dove.com)", async () => {
    const f = fetcher((url) => (url.startsWith("https://web.archive.org/") ? PAGE : WALL));
    const read = await readSitePage("https://www.dove.com/", { archive: true }, f as never);
    expect(read).toEqual({ html: PAGE, via: "archive" });
    expect(f).toHaveBeenLastCalledWith(archiveUrl("https://www.dove.com/"), expect.anything());
  });

  it("does not use the archive unless asked", async () => {
    const f = fetcher(() => "");
    const read = await readSitePage("https://a.com/x", {}, f as never);
    expect(read).toEqual({ html: "", via: "none" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("keeps a short page that only looked like a wall when nothing better exists", async () => {
    const small = "<html><body>Contact us (protected by reCAPTCHA)</body></html>";
    const f = fetcher((url) => (url.startsWith("https://web.archive.org/") ? "" : small));
    const read = await readSitePage("https://a.com/contact", { archive: true }, f as never);
    expect(read).toEqual({ html: small, via: "direct" });
  });

  it("skips direct reads for a site already known to block", async () => {
    const f = fetcher(() => PAGE);
    const read = await readSitePage(
      "https://a.com/about",
      { archive: true, skipDirect: true },
      f as never,
    );
    expect(read.via).toBe("archive");
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("hasReadableContent", () => {
  const shell = '<html><head><title>Acme</title></head><body><div id="root"></div></body></html>';

  it("refuses an empty app shell, however many addresses answer with it", () => {
    expect(hasReadableContent([])).toBe(false);
    expect(hasReadableContent([""])).toBe(false);
    expect(hasReadableContent(Array(60).fill(shell))).toBe(false);
    const builder = '<meta name="description" content="Web site created using create-react-app">';
    expect(hasReadableContent([builder + shell])).toBe(false);
  });

  it("refuses a bot wall answered with 200, even a wordy one", () => {
    const wall = `<title>Just a moment...</title><p>${"Checking your browser before you go on. ".repeat(20)}</p>`;
    expect(hasReadableContent([wall])).toBe(false);
  });

  it("accepts real pages: ordinary, short but described, captcha-protected, unspaced", () => {
    expect(hasReadableContent([PAGE])).toBe(true);
    const described = `<meta name="description" content="Joe's Diner serves breakfast all day in Leeds">`;
    expect(hasReadableContent([described + shell])).toBe(true);
    expect(hasReadableContent([`${PAGE} protected by reCAPTCHA`])).toBe(true);
    expect(hasReadableContent([`<p>${"京都の小さな喫茶店です。".repeat(12)}</p>`])).toBe(true);
  });
});

describe("pickLogo", () => {
  const base = new URL("https://acme.com/");
  const banner =
    '<meta property="og:image" content="/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">';
  const ld = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
  const pick = (html: string) => pickLogo(html, base, { icon: "https://acme.com/icon.png" })?.url;

  it("takes the logo image first, then the structured data's, never the share banner", () => {
    const org = { "@type": "Organization", logo: "/ld.png" };
    expect(pick(`<img src="/a.png" alt="Acme logo">${ld(org)}${banner}`)).toBe(
      "https://acme.com/a.png",
    );
    expect(pick(ld(org) + banner)).toBe("https://acme.com/ld.png");
    expect(pick(banner)).toBe("https://acme.com/icon.png");
    expect(pickLogo(banner, base)).toBeNull();
  });

  it("reads an ImageObject, a @graph and a reference by id", () => {
    const image = { "@type": "ImageObject", "@id": "#logo", url: "https://acme.com/obj.png" };
    const graph = (logo: unknown, ...more: unknown[]) =>
      ld({ "@graph": [{ "@type": ["Organization", "Brand"], logo }, ...more] });
    expect(pick(graph(image) + banner)).toBe("https://acme.com/obj.png");
    expect(pick(graph({ "@id": "#logo" }, image) + banner)).toBe("https://acme.com/obj.png");
  });

  it("uses a share picture only when it is a logo by name and shape", () => {
    expect(pick('<meta property="og:image" content="/acme-logo.png">')).toBe(
      "https://acme.com/acme-logo.png",
    );
    expect(pick(banner.replace("share.jpg", "logo-banner.jpg"))).toBe("https://acme.com/icon.png");
  });
});

describe("a site that can't be read", () => {
  it("names the brand from its address", () => {
    expect(domainLabel("www.victoriassecret.com")).toBe("victoriassecret");
    expect(domainLabel("shop.acme.co.uk")).toBe("acme");
    expect(domainLabel("acme.pk")).toBe("acme");
  });

  it("keeps only search results about that site", () => {
    const about = (url: string, title = "", snippet = "") =>
      isAboutSite({ url, title, snippet }, "www.victoriassecret.com");
    expect(about("https://www.victoriassecret.com/us/")).toBe(true);
    expect(about("https://en.wikipedia.org/wiki/x", "Victoria's Secret - Wikipedia")).toBe(true);
    expect(about("https://other.com/", "Another shop", "Sells socks")).toBe(false);
  });
});
