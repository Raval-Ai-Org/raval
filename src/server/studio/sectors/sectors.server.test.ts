import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { SECTOR_PLAYBOOKS } from "./data.generated";
import { sectorLinesFor, sectorMarketLine, sectorPlaybook, sectorById } from "./select.server";
import {
  SECTOR_MARKET_GROUPS,
  TIER1_MARKET_GROUPS,
  sectorMarketGroupOf,
} from "@/lib/studio/sectors/markets";
import { SECTOR_KINDS } from "@/lib/studio/sectors/kinds.generated";
import { businessKindOf, sectorOf } from "@/lib/studio/sectors/kinds";
import { typeVoiceById } from "@/lib/studio/type-voices";
import { INDUSTRIES } from "@/lib/studio/knowledge/industries";
import { BRANDS } from "../../../../evals/creative/cases";
import { skillLinesBody } from "@/lib/studio/skill-lines";
import { sellsService } from "@/lib/studio/post-plan";
import { emptyContext } from "@/lib/studio/prompts";
import { brandCountry, skillLinesFor } from "../skill-lines.server";

const ctx = (industry: string, brandText = "") => ({ industry, brandText });

describe("sector playbooks (round 9)", () => {
  it("has the researched sectors, unique ids, browser half in step", () => {
    expect(SECTOR_PLAYBOOKS.length).toBeGreaterThanOrEqual(80);
    const ids = SECTOR_PLAYBOOKS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SECTOR_KINDS.map((s) => s.id)).toEqual(ids);
  });

  it("every playbook is complete and within limits", () => {
    const industries = new Set(INDUSTRIES.map((i) => i.id));
    for (const s of SECTOR_PLAYBOOKS) {
      expect(industries.has(s.parent as never), `${s.id} parent`).toBe(true);
      expect(s.match.length, s.id).toBeGreaterThanOrEqual(3);
      expect(s.show.length, s.id).toBeGreaterThan(20);
      expect(s.show.length, s.id).toBeLessThanOrEqual(200);
      expect(s.cliches.length, s.id).toBeLessThanOrEqual(3);
      expect(s.proof.length, s.id).toBeGreaterThan(0);
      for (const v of s.typeVoices) expect(typeVoiceById(v), `${s.id} voice ${v}`).not.toBeNull();
    }
  });

  it("never suggests fake proof", () => {
    const FAKE =
      /\b(guaranteed results|#1 in|number one|best in (the )?(city|country|world)|100% (success|satisfaction)|award-winning)\b/i;
    for (const s of SECTOR_PLAYBOOKS) {
      expect(`${s.show} ${s.proof.join(" ")} ${s.angles.join(" ")}`, s.id).not.toMatch(FAKE);
    }
  });

  it("finds the businesses that were worst: web agencies, game studios, plumbers", () => {
    expect(sectorOf("Web development agency")?.id).toBe("web-dev-agency");
    expect(sectorOf("Plumbing", "Emergency plumbing and boiler repair")?.id).toBe("plumbing");
    expect(sectorOf("Game studio", "We make indie games for PC and console")?.kind).toBeDefined();
    expect(businessKindOf("Bakery", "Fresh bread and cakes")).not.toBe("service");
    // One passing word in the description is not a sector.
    expect(sectorOf(null, "We love coffee")).toBeNull();
  });

  it("gives at most two short lines, never more than the cap", () => {
    const lines = sectorLinesFor(ctx("Plumbing", "Emergency plumbing and leak repair"));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.length).toBeLessThanOrEqual(2);
    expect(skillLinesBody(lines).join(" ").length).toBeLessThanOrEqual(450);
    expect(sectorLinesFor(ctx("Plumbing", "leak repair"), { visual: false })[0]).toMatch(/want/);
    expect(sectorLinesFor(ctx(""))).toEqual([]);
  });

  it("maps every bench brand to its sector (regression)", () => {
    const expected: Record<string, string | undefined> = {
      ledgerly: "saas",
      promptpilot: undefined,
      noorthreads: "modest-fashion",
      velvetbare: "skincare",
      karachigrill: "restaurant",
      brewline: "cafe",
      keystone: "real-estate-agent",
      brightpath: "education-tutoring",
      ironroots: "gym-fitness-studio",
      carewell: "clinic-doctor",
      sahulat: "fintech-banking",
      lexbridge: "law-firm",
      motorhaus: "auto-repair-detailing",
      hunzatrails: "travel-agency",
      thelinen: "hotel-resort",
      growthforge: "marketing-agency",
      petalpost: "florist",
      chaiwala: "cafe",
      stacksecure: "consulting-b2b",
      greenbasket: "grocery-store",
    };
    for (const brand of BRANDS)
      expect(sectorOf(brand.industry, brand.dna)?.id, brand.id).toBe(expected[brand.id]);
  });

  it("bench brands: flags off decide services exactly as before", () => {
    for (const brand of BRANDS) {
      const base = {
        ctx: { ...emptyContext(brand.name), industry: brand.industry, brandText: brand.dna },
      };
      expect(sellsService({ ...base, skills: {} } as never)).toBe(sellsService(base as never));
      // With the pack on, a sector may refine it, and the playbook lookup never throws.
      sectorPlaybook({ industry: brand.industry, brandText: brand.dna });
    }
  });

  it("round 10: 126 sectors, every new one with moments and a match of its own", () => {
    expect(SECTOR_PLAYBOOKS.length).toBeGreaterThanOrEqual(126);
    for (const id of [
      "holiday-homes",
      "hajj-umrah",
      "aesthetic-clinic",
      "business-setup",
      "cloud-kitchen",
      "live-commerce-seller",
      "mortgage-broker",
      "nursery-childcare",
    ]) {
      const s = sectorById(id);
      expect(s, id).not.toBeNull();
      expect(s!.moments.length, id).toBeGreaterThanOrEqual(5);
    }
    expect(sectorOf("Holiday homes", "Short-term rental apartments in Dubai Marina")?.id).toBe(
      "holiday-homes",
    );
    expect(sectorOf("Umrah operator", "Hajj and Umrah packages from Lahore")?.id).toBe(
      "hajj-umrah",
    );
    expect(sectorOf("Aesthetic clinic", "Botox, fillers and laser hair removal")?.id).toBe(
      "aesthetic-clinic",
    );
    expect(sectorOf("Business setup", "Free zone company formation and trade licence")?.id).toBe(
      "business-setup",
    );
    expect(sectorOf("Cloud kitchen", "Delivery-only burgers")?.id).toBe("cloud-kitchen");
    expect(sectorOf("Travel agency", "Holiday packages and tours")?.id).toBe("travel-agency");
  });

  it("round 11: 178 sectors, the new ones found by their own words", () => {
    expect(SECTOR_PLAYBOOKS.length).toBeGreaterThanOrEqual(178);
    for (const [line, id] of [
      ["Locksmith", "locksmith"],
      ["Speech therapy", "child-therapy"],
      ["Study abroad consultancy", "study-abroad-consultancy"],
      ["Metal fabrication", "metal-fabrication"],
      ["Dairy farm", "dairy-livestock"],
      ["Animal shelter", "animal-rescue"],
      ["Plant nursery", "garden-centre"],
      ["Nursery and preschool", "nursery-childcare"],
      // A manufacturer of a thing stays that thing's sector.
      ["Skincare manufacturer", "skincare"],
      ["Furniture manufacturer", "furniture-home-decor"],
    ])
      expect(sectorOf(line)?.id, line).toBe(id);
  });

  it("market notes use known groups, cover tier 1 for the common sectors, stay short", () => {
    const groups = new Set(SECTOR_MARKET_GROUPS);
    let noted = 0;
    for (const s of SECTOR_PLAYBOOKS) {
      if (!s.markets) continue;
      noted++;
      for (const [g, note] of Object.entries(s.markets)) {
        expect(groups.has(g), `${s.id} ${g}`).toBe(true);
        for (const v of Object.values(note))
          expect((v as string).length, s.id).toBeLessThanOrEqual(80);
      }
      for (const g of TIER1_MARKET_GROUPS) expect(s.markets[g], `${s.id} ${g}`).toBeDefined();
    }
    expect(noted).toBeGreaterThanOrEqual(60);
  });

  it("passes one market line by country, inside the skill-line budget", () => {
    expect(sectorMarketGroupOf("ae")).toBe("gulf");
    expect(sectorMarketGroupOf("UK")).toBe("uk-ireland");
    expect(sectorMarketGroupOf("ZZ")).toBeNull();
    const c = ctx("Cafe", "Specialty coffee shop and karak, brunch all day");
    const plain = sectorLinesFor(c);
    const gulf = sectorLinesFor(c, { country: "AE" });
    expect(gulf[0]).toBe(plain[0]);
    expect(gulf[1]).toMatch(/^In (the )?Gulf: show /);
    expect(sectorLinesFor(c, { country: "PK", visual: false })[1]).toMatch(/people trust/);
    // A regulated sector keeps its rule after the market note.
    const food = sectorLinesFor(ctx("Restaurant", "Family restaurant, karahi and biryani"), {
      country: "AE",
    });
    expect(food[1]).toMatch(/Gulf/);
    expect(food[2]).toMatch(/Advertising rule/);
    expect(sectorLinesFor(c, { country: null })).toEqual(plain);
    expect(skillLinesBody(gulf).join(" ").length).toBeLessThanOrEqual(450);
    for (const s of SECTOR_PLAYBOOKS)
      for (const g of Object.keys(s.markets ?? {})) {
        const country = { gulf: "AE", "north-america": "US" }[g];
        if (!country) continue;
        const line = sectorMarketLine(s, country);
        expect(line, s.id).not.toBeNull();
        expect(line!.length, s.id).toBeLessThanOrEqual(220);
      }
    // A regulated sector keeps its advertising rule.
    const clinic = sectorLinesFor(ctx("Dental clinic", "Braces and implants"), { country: "AE" });
    expect(clinic.join(" ")).toMatch(/Advertising rule|Gulf/);
  });

  it("skill lines: the market note follows what to show; no country, Round 9 order", () => {
    const base = {
      ...emptyContext("Bean House"),
      industry: "Cafe",
      brandText: "Specialty coffee shop and karak, brunch all day",
    };
    const args = { workspaceId: "ws", skills: { sectors: true }, format: "image", seed: "s1" };
    const gulf = skillLinesFor({ ...args, ctx: base, country: "AE" }).lines;
    expect(gulf[0]).toMatch(/^For a /);
    expect(gulf[1]).toMatch(/Gulf/);
    expect(gulf[2]).toMatch(/^Why this kind of post sells/);
    const none = skillLinesFor({ ...args, ctx: base }).lines;
    expect(none[1]).toMatch(/^Why this kind of post sells/);
    expect(none.join(" ")).not.toMatch(/Gulf/);
    // The country can come from the site's own domain.
    expect(brandCountry({ ctx: { ...base, website: "https://beanhouse.ae" } })).toBe("AE");
    // Pack off: nothing at all.
    expect(skillLinesFor({ ...args, skills: {}, ctx: base, country: "AE" }).lines).toEqual([]);
  });
});
