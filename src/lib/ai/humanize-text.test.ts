import { describe, expect, it } from "vitest";
import { humanizeDeep, humanizeText } from "./humanize-text";

describe("humanizeText", () => {
  it("converts a clause-break em dash to a comma", () => {
    expect(humanizeText("not charity — quality control")).toBe("not charity, quality control");
  });

  it("leaves plain text with no dash untouched", () => {
    const text = "Ship the update Monday. No blockers.";
    expect(humanizeText(text)).toBe(text);
  });

  it("keeps digit ranges as hyphenated, not comma'd", () => {
    expect(humanizeText("open 9—5 daily")).toBe("open 9-5 daily");
  });

  it.each([
    // times
    ["Open 9 am – 5 pm", "Open 9 am - 5 pm"],
    ["Open 9am—5pm", "Open 9am-5pm"],
    ["Mon – Fri, 10:00 – 18:00", "Mon - Fri, 10:00-18:00"],
    ["Mon 9 am – Fri 5 pm", "Mon 9 am - Fri 5 pm"],
    ["Brunch 10:00 – late", "Brunch 10:00 - late"],
    ["8 Uhr – 17 Uhr", "8 Uhr - 17 Uhr"],
    ["من ٩ ص – ٥ م", "من ٩ ص - ٥ م"],
    // days, months and dates
    ["Monday — Friday", "Monday - Friday"],
    ["Mondays – Fridays", "Mondays - Fridays"],
    ["Понедельник – пятница", "Понедельник - пятница"],
    ["Montag – Freitag geöffnet", "Montag - Freitag geöffnet"],
    ["Abierto lunes – viernes", "Abierto lunes - viernes"],
    ["Ouvert du lundi – samedi", "Ouvert du lundi - samedi"],
    ["الأحد – الخميس", "الأحد - الخميس"],
    ["پیر – جمعہ", "پیر - جمعہ"],
    ["सोमवार – शुक्रवार", "सोमवार - शुक्रवार"],
    ["营业周一 – 周五", "营业周一 - 周五"],
    ["Sale runs 5 Dec – 10 Dec", "Sale runs 5 Dec - 10 Dec"],
    ["Dec 28, 2025 – Jan 3, 2026", "Dec 28, 2025 - Jan 3, 2026"],
    ["5 de diciembre – 10 de enero", "5 de diciembre - 10 de enero"],
    ["5 – 10 December", "5-10 December"],
    // prices, numbers, years
    ["Tickets £20 – £50", "Tickets £20 - £50"],
    ["Rooms AED 200 – AED 500", "Rooms AED 200 - AED 500"],
    ["20 € – 50 €", "20 € - 50 €"],
    ["Save 20% – 50%", "Save 20% - 50%"],
    ["Ready in 30 min – 2 hours", "Ready in 30 min - 2 hours"],
    ["Season 2024 – 25", "Season 2024-25"],
    ["Harbour Cafe, 2019 – present", "Harbour Cafe, 2019 - present"],
    ["Call 0300–1–22", "Call 0300-1-22"],
    // minus signs
    ["Stored at –18°C", "Stored at -18°C"],
    ["From –5°C – 10°C", "From -5°C - 10°C"],
    // names
    ["Jean–Luc at Coca–Cola", "Jean-Luc at Coca-Cola"],
    ["Model X–Y–Z", "Model X-Y-Z"],
  ])("keeps the fact in %s", (input, expected) => {
    expect(humanizeText(input)).toBe(expected);
  });

  it.each([
    ["Closed Monday — we need the rest", "Closed Monday, we need the rest"],
    ["Save 20% – 3 days only", "Save 20%, 3 days only"],
    ["Opens 9 am – 3 spots left", "Opens 9 am, 3 spots left"],
    ["Baking since 2019 — 3 shops today", "Baking since 2019, 3 shops today"],
    ["Rated 4.9 — 300 reviews", "Rated 4.9, 300 reviews"],
    ["Now $49 — $20 less than before", "Now $49, $20 less than before"],
    ["We opened in 2019 — today we are 40", "We opened in 2019, today we are 40"],
    ["Fresh bread — baked daily — for you", "Fresh bread, baked daily, for you"],
    ["Frisch – jeden Tag", "Frisch, jeden Tag"],
    ["القهوة — كل صباح", "القهوة، كل صباح"],
    ["تازہ کافی—ہر صبح", "تازہ کافی، ہر صبح"],
    ["— Maria", "Maria"],
    ["Good coffee —.", "Good coffee."],
  ])("still removes the clause dash in %s", (input, expected) => {
    expect(humanizeText(input)).toBe(expected);
  });

  it("keeps ranges and valid JSON when it cleans a raw JSON answer", () => {
    const raw = JSON.stringify({ hours: "Mon – Fri", low: "–18°C", line: "Fresh — daily" });
    expect(JSON.parse(humanizeText(raw))).toEqual({
      hours: "Mon - Fri",
      low: "-18°C",
      line: "Fresh, daily",
    });
  });
});

describe("humanizeDeep", () => {
  it("cleans string values at every depth of a nested structure", () => {
    const input = {
      title: "Big news — for real this time",
      variants: [
        { body: "Save 20% — today only", hashtags: ["#sale"] },
        { body: "No dash here", hashtags: [] },
      ],
    };
    const out = humanizeDeep(input);
    expect(out.title).toBe("Big news, for real this time");
    expect(out.variants[0].body).toBe("Save 20%, today only");
    expect(out.variants[1].body).toBe("No dash here");
  });

  it("skips known non-prose keys (url, href, id, ...) so links/ids stay byte-exact", () => {
    const input = {
      description: "Read more — it's worth it",
      url: "https://example.com/a—b",
      id: "id—with—dash",
    };
    const out = humanizeDeep(input);
    expect(out.description).toBe("Read more, it's worth it");
    expect(out.url).toBe("https://example.com/a—b");
    expect(out.id).toBe("id—with—dash");
  });

  it("passes through non-string primitives unchanged", () => {
    expect(humanizeDeep(42)).toBe(42);
    expect(humanizeDeep(true)).toBe(true);
    expect(humanizeDeep(null)).toBe(null);
  });
});
