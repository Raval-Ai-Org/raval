// Free check of the blind benchmark (no model call): every case builds its
// writer and picture prompts through the same code a paid run uses, with the
// packs off and on, and each pack really changes what is sent.
import { describe, expect, it } from "vitest";
import { BLIND_CASES, blindBrand } from "../../evals/creative/blind-cases";
import { REGIONAL_BRANDS, REGIONAL_CASES } from "../../evals/creative/regional-cases";
import { FORMAT_CASES, FORMAT_CONTROL_IDS } from "../../evals/creative/format-cases";
import {
  armsDiffer,
  blindFormat,
  blindPicture,
  blindWriter,
} from "../../evals/creative/blind-build";
import type { BenchCase } from "../../evals/creative/cases";

const brandOf = (id: string) => REGIONAL_BRANDS.find((b) => b.id === id) ?? blindBrand(id);

const FAKE = {
  concept: "A plain scene.",
  onImageText: "Headline",
  look: "One look.",
  slides: [{ role: "cover", heading: "Cover", body: "Line", visual: "Scene" }],
  frames: [{ role: "hook", heading: "Frame", body: "Line", visual: "Scene" }],
  visualConcept: "A plain ad scene.",
  onImage: { headline: "Headline", cta: "Book now" },
  variants: [{ label: "a", primaryText: "Text", headline: "H", description: "D", cta: "Book now" }],
};

function sent(c: BenchCase, skills: Record<string, boolean>) {
  const brand = brandOf(c.brand);
  const writer = blindWriter({ c, brand, skills, workspaceId: `blind-${c.brand}` });
  const picture = blindPicture(c, brand, writer, FAKE);
  return { writer: `${writer.built.system}\n${writer.built.user}`, picture };
}

describe("blind benchmark builds for free", () => {
  const all = [...BLIND_CASES, ...REGIONAL_CASES, ...FORMAT_CASES];

  it("has unique ids and real control ids", () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    for (const id of FORMAT_CONTROL_IDS) expect(FORMAT_CASES.some((c) => c.id === id)).toBe(true);
  });

  it("builds every case with packs off and on", { timeout: 120_000 }, () => {
    const on = {
      relevance: true,
      type: true,
      sectors: true,
      context: true,
      culture: true,
      language: true,
      stories: true,
      ads: true,
      schools: true,
    };
    for (const c of all) {
      for (const skills of [{}, on]) {
        const { writer, picture } = sent(c, skills);
        expect(writer, c.id).toContain(c.brief);
        expect(picture.prompt.length, c.id).toBeGreaterThan(40);
        if (blindFormat(c) !== "picture") expect(picture.text, c.id).not.toBe("");
      }
    }
  });

  it("each new pack changes some prompt of the cases it is for", { timeout: 120_000 }, () => {
    for (const [pack, cases] of [
      ["stories", FORMAT_CASES.filter((c) => c.kind === "carousel" || c.kind === "story")],
      ["ads", FORMAT_CASES.filter((c) => c.kind === "ad")],
      ["language", REGIONAL_CASES],
      ["schools", REGIONAL_CASES],
    ] as const) {
      const changed = cases.filter((c) => sent(c, { [pack]: true }).writer !== sent(c, {}).writer);
      console.log(`${pack}: changes ${changed.length} of ${cases.length}`);
      // Packs apply only where the brief and the brand's facts support them.
      expect(changed.length, pack).toBeGreaterThan(0);
    }
  });

  it("counts the pairs a run of the four new packs would judge", { timeout: 120_000 }, () => {
    const packs = { language: true, stories: true, ads: true, schools: true };
    const applied = all.filter((c) =>
      armsDiffer(c, brandOf(c.brand), `blind-${c.brand}`, [{ skills: {} }, { skills: packs }]),
    );
    console.log(`new packs apply to ${applied.length} of ${all.length} cases`);
    // The ship gate needs 64 pairs that are not ties.
    expect(applied.length).toBeGreaterThan(96);
  });
});
