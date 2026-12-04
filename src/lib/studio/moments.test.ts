import { describe, expect, it } from "vitest";
import {
  calendarCountries,
  comingUp,
  comingUpLabel,
  countryOf,
  momentBrief,
  momentFitsSector,
  momentKey,
  momentPlaybook,
  momentPlaybookLine,
  momentsBetween,
  sectorMomentKeys,
  upcomingMoments,
} from "./moments";
import {
  chineseDates,
  easter,
  hebrewDates,
  hijriDates,
  hinduDate,
  koreanDates,
  lunarNewYear,
  orthodoxEaster,
  zodiacAnimal,
} from "./moment-dates";
import {
  COUNTRY_NAMES,
  MARKET_COUNTRIES,
  MARKET_GROUPS,
  countryOfLanguage,
  countryOfPhone,
  marketNorms,
  marketNormsLines,
  phonesInDna,
} from "./markets";

const keys = (list: { id: string }[]) => list.map((m) => momentKey(m.id));

describe("culture calendar per country (Round 9)", () => {
  it("leaves the global calendar unchanged when no country is known", () => {
    const day = new Date("2026-10-20T00:00:00Z");
    expect(upcomingMoments(day, { limit: 10, country: null })).toEqual(
      upcomingMoments(day, { limit: 10 }),
    );
    expect(momentsBetween("2026-01-01", "2026-12-31", null)).toEqual(
      momentsBetween("2026-01-01", "2026-12-31"),
    );
  });

  it("keeps the original global dates for 2026-2028", () => {
    const find = (key: string, y: number) =>
      momentsBetween(`${y}-01-01`, `${y}-12-31`).find((m) => momentKey(m.id) === key)?.date;
    expect(find("ramadan", 2027)).toBe("2027-02-08");
    expect(find("eid-al-fitr", 2027)).toBe("2027-03-10");
    expect(find("eid-al-fitr", 2028)).toBe("2028-02-27");
    expect(find("eid-al-adha", 2028)).toBe("2028-05-05");
    expect(find("easter", 2028)).toBe("2028-04-16");
    expect(find("diwali", 2027)).toBe("2027-10-29");
    expect(find("black-friday", 2026)).toBe("2026-11-27");
  });

  it("adds a country's own national days", () => {
    const pk = keys(momentsBetween("2026-08-01", "2026-08-31", "PK"));
    expect(pk).toContain("pk-independence");
    expect(pk).not.toContain("in-independence");
    const inn = keys(momentsBetween("2026-08-01", "2026-08-31", "in"));
    expect(inn).toContain("in-independence");
    expect(keys(momentsBetween("2026-08-01", "2026-08-31"))).not.toContain("pk-independence");
  });

  it("keeps a market-only date to its markets", () => {
    expect(keys(momentsBetween("2026-10-01", "2026-11-05", "US"))).toContain("halloween");
    expect(keys(momentsBetween("2026-10-01", "2026-11-05", "PK"))).not.toContain("halloween");
    expect(keys(momentsBetween("2026-10-01", "2026-11-05"))).toContain("halloween");
  });

  it("computes rule-based dates correctly", () => {
    const find = (country: string, key: string, from: string, to: string) =>
      momentsBetween(from, to, country).find((m) => momentKey(m.id) === key)?.date;
    expect(find("GB", "gb-mothering-sunday", "2026-01-01", "2026-12-31")).toBe("2026-03-15");
    expect(find("US", "us-memorial-day", "2026-01-01", "2026-12-31")).toBe("2026-05-25");
    expect(find("US", "us-labor-day", "2026-01-01", "2026-12-31")).toBe("2026-09-07");
    expect(find("CA", "ca-thanksgiving", "2026-01-01", "2026-12-31")).toBe("2026-10-12");
    expect(find("BR", "br-carnaval", "2026-01-01", "2026-12-31")).toBe("2026-02-17");
    expect(find("US", "us-thanksgiving", "2026-01-01", "2026-12-31")).toBe("2026-11-26");
    expect(find("DE", "de-oktoberfest", "2026-01-01", "2026-12-31")).toBe("2026-09-19");
    expect(find("FR", "mothers-day-local", "2026-01-01", "2026-12-31")).toBe("2026-05-31");
    expect(find("AE", "mothers-day-local", "2026-01-01", "2026-12-31")).toBe("2026-03-21");
    expect(find("MX", "mx-buen-fin", "2026-01-01", "2026-12-31")).toBe("2026-11-13");
    expect(find("SE", "midsummer", "2026-01-01", "2026-12-31")).toBe("2026-06-19");
  });

  it("lists the countries it has dates for", () => {
    const list = calendarCountries();
    for (const c of ["PK", "IN", "AE", "SA", "GB", "US", "BR"]) expect(list).toContain(c);
    for (const c of MARKET_COUNTRIES) expect(list, c).toContain(c);
  });
});

describe("calendar maths (Round 10)", () => {
  it("reads Hijri dates from the Umm al-Qura calendar", () => {
    expect(hijriDates(2026, 9, 1)).toEqual(["2026-02-18"]);
    expect(hijriDates(2026, 10, 1)).toEqual(["2026-03-20"]);
    expect(hijriDates(2026, 12, 10)).toEqual(["2026-05-27"]);
    expect(hijriDates(2027, 9, 1)).toEqual(["2027-02-08"]);
    expect(hijriDates(2029, 9, 1)).toEqual(["2029-01-16"]);
    // Ramadan starts twice in 2030.
    expect(hijriDates(2030, 9, 1)).toEqual(["2030-01-05", "2030-12-26"]);
  });

  it("gives Ramadan twice in 2030 with distinct ids", () => {
    const r = momentsBetween("2030-01-01", "2030-12-31").filter(
      (m) => momentKey(m.id) === "ramadan",
    );
    expect(r.map((m) => m.id)).toEqual(["ramadan-2030", "ramadan-2-2030"]);
  });

  it("knows Lunar New Year, Mid-Autumn and Chuseok", () => {
    expect(lunarNewYear(2026)).toEqual(["2026-02-17"]);
    expect(lunarNewYear(2027)).toEqual(["2027-02-06"]);
    expect(lunarNewYear(2028)).toEqual(["2028-01-26"]);
    expect(lunarNewYear(2029)).toEqual(["2029-02-13"]);
    expect(lunarNewYear(2030)).toEqual(["2030-02-03"]);
    expect(chineseDates(2026, 8, 15)).toEqual(["2026-09-25"]);
    expect(chineseDates(2027, 8, 15)).toEqual(["2027-09-15"]);
    expect(chineseDates(2030, 8, 15)).toEqual(["2030-09-12"]);
    expect(koreanDates(2026, 8, 15)).toEqual(["2026-09-25"]);
    expect(zodiacAnimal(2026)).toBe("Horse");
    expect(zodiacAnimal(2027)).toBe("Goat");
    expect(momentPlaybook("lunar-new-year-2026", "2026-02-17").rules.join(" ")).toContain("Horse");
  });

  it("computes Easter both ways", () => {
    expect([2026, 2027, 2028, 2029, 2030].map(easter)).toEqual([
      "2026-04-05",
      "2027-03-28",
      "2028-04-16",
      "2029-04-01",
      "2030-04-21",
    ]);
    expect([2026, 2027, 2028, 2029, 2030].map(orthodoxEaster)).toEqual([
      "2026-04-12",
      "2027-05-02",
      "2028-04-16",
      "2029-04-08",
      "2030-04-28",
    ]);
  });

  it("knows Hanukkah and the Hindu festivals", () => {
    expect(hebrewDates(2026, "Kislev", 25)).toEqual(["2026-12-05"]);
    expect(hebrewDates(2027, "Kislev", 25)).toEqual(["2027-12-25"]);
    expect(hinduDate("diwali", 2026)).toEqual(["2026-11-08"]);
    expect(hinduDate("holi", 2026)).toEqual(["2026-03-04"]);
    expect(hinduDate("navratri", 2026)).toEqual(["2026-10-11"]);
    expect(hinduDate("diwali", 2036)).toEqual([]);
  });

  it("has dates every year 2026-2035 in every market, with unique ids", () => {
    for (let y = 2026; y <= 2035; y++) {
      const global = momentsBetween(`${y}-01-01`, `${y}-12-31`);
      expect(global.length, `global ${y}`).toBeGreaterThan(15);
      for (const c of MARKET_COUNTRIES) {
        const list = momentsBetween(`${y}-01-01`, `${y}-12-31`, c);
        expect(list.length, `${c} ${y}`).toBeGreaterThan(10);
        expect(new Set(list.map((m) => m.id)).size, `${c} ${y}`).toBe(list.length);
        for (const m of list) expect(m.date.startsWith(`${y}-`)).toBe(true);
      }
    }
  });
});

describe("markets and moments per market", () => {
  it("has 61 markets in 14 groups", () => {
    expect(MARKET_GROUPS).toHaveLength(14);
    expect(MARKET_COUNTRIES).toHaveLength(61);
    expect(new Set(MARKET_COUNTRIES).size).toBe(61);
    for (const c of MARKET_COUNTRIES) expect(COUNTRY_NAMES[c], c).toBeTruthy();
    expect(new Set(MARKET_GROUPS.map((g) => g.id)).size).toBe(14);
  });

  it("gives the Gulf White Friday instead of Black Friday", () => {
    const sa = keys(momentsBetween("2026-11-01", "2026-12-31", "SA"));
    expect(sa).toContain("white-friday");
    expect(sa).not.toContain("black-friday");
    expect(sa).not.toContain("christmas");
    expect(keys(momentsBetween("2026-11-01", "2026-12-31", "GB"))).toContain("christmas");
  });

  it("names Eid the local way", () => {
    const my = momentsBetween("2026-03-01", "2026-03-31", "MY").find(
      (m) => momentKey(m.id) === "eid-al-fitr",
    );
    expect(my?.name).toBe("Hari Raya Aidilfitri");
  });

  it("keeps the hard rules in the playbooks", () => {
    expect(momentPlaybook("sa-national-day").rules.join(" ")).toMatch(/Shahada/);
    expect(momentPlaybook("ramadan").tone).toBe("reflective");
    expect(momentPlaybook("ramadan").rules.join(" ")).toMatch(/not a discount/);
    expect(momentPlaybook("eid-al-fitr").tone).toBe("celebration");
    expect(momentPlaybook("white-friday").tone).toBe("sale");
    expect(
      momentPlaybookLine({ id: "ramadan-2027", name: "Ramadan", date: "2027-02-08" }).length,
    ).toBeLessThanOrEqual(600);
    expect(momentFitsSector("singles-day", "saas")).toBe(false);
    expect(momentFitsSector("christmas", "saas")).toBe(true);
  });

  it("ties a sector's moment names to calendar keys", () => {
    const k = sectorMomentKeys(["Eid ul Fitr", "Black Friday", "Monsoon", "Mother's Day"]);
    expect(k).toEqual(
      expect.arrayContaining(["eid-al-fitr", "black-friday", "white-friday", "mothers-day"]),
    );
    expect(k).not.toContain("monsoon");
  });

  it("offers what is coming up, the brand's own first", () => {
    const today = new Date("2026-11-01T00:00:00Z");
    const list = comingUp(today, { country: "AE", count: 3 });
    expect(list).toHaveLength(3);
    expect(list.map((m) => momentKey(m.id))).toContain("white-friday");
    expect(comingUpLabel({ name: "Eid", days: 1 })).toBe("Eid in 1 day");
    expect(comingUpLabel({ name: "Eid", days: 0 })).toBe("Eid is today");
    const brief = momentBrief({
      id: "ramadan-2027",
      name: "Ramadan",
      date: "2027-02-08",
      angle: "x",
    });
    expect(brief).toMatch(/no selling/);
    const preferred = comingUp(today, { country: "AE", prefer: ["ae-national-day"], count: 1 });
    expect(momentKey(preferred[0].id)).toBe("ae-national-day");
  });
});

describe("countryOf", () => {
  it("reads the country from the site's domain, then the language", () => {
    expect(countryOf({ website: "https://shop.example.pk" })).toBe("PK");
    expect(countryOf({ website: "example.co.uk" })).toBe("GB");
    expect(countryOf({ website: "www.example.com.au/about" })).toBe("AU");
    expect(countryOf({ website: "shop.example.kw" })).toBe("KW");
    expect(countryOf({ website: "example.com.eg" })).toBe("EG");
    expect(countryOf({ website: "example.co.jp" })).toBe("JP");
    expect(countryOf({ website: "https://example.com", language: "Urdu" })).toBe("PK");
    expect(countryOf({ website: "https://example.com", language: "English" })).toBeNull();
    expect(countryOf({ website: "not a url at all", language: null })).toBeNull();
    expect(countryOf({})).toBeNull();
  });

  it("lets a person's choice win, then the phone, then the address", () => {
    expect(countryOf({ chosen: "sa", website: "example.pk" })).toBe("SA");
    expect(countryOf({ website: "example.com", phones: ["+971 50 123 4567"] })).toBe("AE");
    expect(countryOf({ phones: ["https://wa.me/923001234567"] })).toBe("PK");
    expect(countryOf({ phones: ["0300 1234567"], address: "12 King Fahd Rd, Riyadh" })).toBe("SA");
    expect(countryOf({ address: "Shop 4, Mall Road, Lahore, Pakistan" })).toBe("PK");
  });

  it("reads phones and dialects", () => {
    expect(countryOfPhone("00 44 20 7946 0000")).toBe("GB");
    expect(countryOfPhone("+1 415 555 0100")).toBe("US");
    expect(countryOfPhone("+880 1711 000000")).toBe("BD");
    expect(countryOfPhone("021 555 0100")).toBeNull();
    expect(countryOfLanguage("Arabic (Egyptian)")).toBe("EG");
    expect(countryOfLanguage("Spanish (Mexico)")).toBe("MX");
    expect(countryOfLanguage("Arabic")).toBeNull();
    expect(countryOfLanguage("Japanese")).toBe("JP");
    expect(phonesInDna({ socials: { whatsapp: "wa.me/971501234567" }, name: "x" })).toEqual([
      "wa.me/971501234567",
    ]);
  });

  it("has market norms with the person's own choices on top", () => {
    const sa = marketNorms("SA")!;
    expect(sa.modest).toBe(true);
    expect(sa.weekend).toEqual([5, 6]);
    expect(sa.currency).toBe("SAR");
    expect(marketNorms("AE")!.weekend).toEqual([6, 0]);
    expect(marketNorms("SA", { modest: false, numerals: "western" })!.modest).toBe(false);
    expect(marketNorms("XX")).toBeNull();
    expect(marketNormsLines(marketNorms("IN")!).join(" ")).toContain("12,34,567.5");
  });
});
