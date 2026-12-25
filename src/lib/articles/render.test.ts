import { describe, expect, it } from "vitest";
import {
  articleBodyHtml,
  articleJsonLd,
  geoGate,
  markdownToHtml,
  slugify,
  type PublishableArticle,
} from "./render";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i % 40}`).join(" ");

const article: PublishableArticle = {
  title: "How to choose a CRM for a small team",
  dek: "A practical guide to picking a CRM that your team will actually use.",
  metaDescription:
    "How to choose a CRM for a small team: the features that matter, what to skip, and how to test two tools in a week before you commit.",
  takeaways: ["Start from your sales process.", "Test two tools with real deals."],
  markdown: `Picking a CRM is mostly about habits.\n\n## What is a CRM for a small team?\n\nA CRM for a small team is a shared place to track every lead, deal and follow-up so nothing slips. ${words(120)}\n\n## Which features matter?\n\n- Pipeline view\n- Email sync\n\n${words(150)}\n\n## Next step\n\nPick two tools and test them this week. ${words(60)}`,
  faq: [
    {
      question: "How much should a small team pay for a CRM?",
      answer: "Most small teams pay per seat each month; start with a free tier.",
    },
    {
      question: "How long does setup take?",
      answer: "A basic pipeline can be ready in an afternoon if you import contacts first.",
    },
  ],
  slug: "choose-a-crm-small-team",
  category: "Sales",
  tags: ["crm", "small business"],
};

describe("article rendering", () => {
  it("slugifies titles", () => {
    expect(slugify("How to Choose a CRM — for Small Teams!")).toBe(
      "how-to-choose-a-crm-for-small-teams",
    );
    expect(slugify("Crème brûlée & you")).toBe("creme-brulee-and-you");
    expect(slugify("!!!")).toBe("article");
  });

  it("sanitizes markdown: no scripts, handlers or raw html", () => {
    const html = markdownToHtml(
      "Hi <script>alert(1)</script> [x](javascript:alert(1)) <img src=x onerror=alert(1)>\n\n## Head",
    );
    expect(html).not.toMatch(/<script|onerror|javascript:/i);
    expect(html).toContain("<h2>Head</h2>");
  });

  it("puts takeaways first and a visible FAQ last", () => {
    const html = articleBodyHtml(article);
    expect(html.indexOf("Key takeaways")).toBeLessThan(html.indexOf("What is a CRM"));
    expect(html).toMatch(
      /<h2>Frequently asked questions<\/h2>[\s\S]*<h3>How long does setup take\?<\/h3>/,
    );
  });

  it("builds BlogPosting, FAQPage and BreadcrumbList from real fields", () => {
    const ld = articleJsonLd({
      article,
      url: "https://acme.com/blog/choose-a-crm-small-team",
      origin: "https://acme.com",
      blogUrl: "https://acme.com/blog",
      brandName: "Acme",
      authorName: null,
      datePublished: "2026-09-24T10:00:00Z",
    });
    expect(ld.map((x) => x["@type"])).toEqual(["BlogPosting", "FAQPage", "BreadcrumbList"]);
    expect(ld[0].author).toEqual({
      "@type": "Organization",
      name: "Acme",
      url: "https://acme.com/",
    });
  });

  it("passes the GEO gate for a well-formed article and fails a thin one", () => {
    const url = "https://acme.com/blog/choose-a-crm-small-team";
    const ld = articleJsonLd({
      article,
      url,
      origin: "https://acme.com",
      blogUrl: null,
      brandName: "Acme",
      authorName: "Sam Lee",
      datePublished: "2026-09-24T10:00:00Z",
    });
    const gate = geoGate(article, url, ld);
    expect(gate.checks.filter((c) => !c.ok)).toEqual([]);
    const thin = geoGate({ ...article, markdown: "Too short.", faq: [] }, url, ld.slice(0, 1));
    expect(thin.ok).toBe(false);
    expect(thin.checks.find((c) => c.id === "substance")?.ok).toBe(false);
  });
});

describe("geoGate and other languages", () => {
  const gateFor = (question: string, answer: string, body: string, title: string) => {
    const a = {
      title,
      dek: "",
      metaDescription: "m".repeat(130),
      takeaways: [],
      markdown: `## ${question}\n\n${body}`,
      faq: [
        { question, answer },
        { question, answer },
      ],
      slug: "x",
      category: null,
      tags: [],
    };
    const url = "https://example.com/blog/x";
    const ld = articleJsonLd({
      article: a,
      url,
      origin: "https://example.com",
      blogUrl: null,
      brandName: "Brand",
      authorName: null,
      datePublished: "2026-01-01",
    });
    return geoGate(a, url, ld).checks;
  };
  const check = (checks: ReturnType<typeof gateFor>, id: string) =>
    checks.find((c) => c.id === id)!;

  it.each([
    [
      "¿Cada cuánto se revisa una caldera?",
      "Conviene revisarla una vez al año.",
      "Una caldera cuidada dura más. ".repeat(80),
      "Cómo cuidar una caldera en casa",
    ],
    [
      "كم مرة يجب فحص الغلاية؟",
      "مرة كل سنة.",
      "الغلاية تحتاج إلى عناية. ".repeat(100),
      "كيف تعتني بالغلاية في المنزل",
    ],
    [
      "锅炉多久检查一次？",
      "每年一次。",
      "定期检查锅炉可以让它用得更久。".repeat(60),
      "如何在家保养锅炉的完整指南",
    ],
  ])("does not block %s", (question, answer, body, title) => {
    const checks = gateFor(question, answer, body, title);
    for (const id of ["direct_answer", "substance", "title"]) {
      expect(check(checks, id).ok, id).toBe(true);
    }
  });

  it("still judges English answers", () => {
    const checks = gateFor(
      "How often should you check the boiler?",
      "Once a year, before the cold.",
      "You should look after the boiler and keep it clean for the winter. ".repeat(40),
      "How to look after your boiler",
    );
    expect(check(checks, "direct_answer").detail).toContain("answered directly");
    expect(check(checks, "direct_answer").ok).toBe(false);
  });
});
