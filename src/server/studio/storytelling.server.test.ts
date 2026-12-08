import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  languageLineFor,
  nativeCopyIssue,
  schoolLineFor,
  storytellingGuides,
} from "./storytelling.server";

const ctx = {
  industry: "Dental clinic",
  brandText: "Brand: Smile Clinic",
  website: "https://smile.example.ae",
  chosenCountry: null,
  style: { writing: { language: "Arabic" } },
} as never;
const input = {
  idempotencyKey: "job-1",
  intent: { brief: "Why gums bleed and what to do", goal: "education" },
  controls: { platforms: ["instagram"], slideCount: 6 },
} as never;

describe("Round 11 packs", () => {
  it("add nothing while off", () => {
    expect(storytellingGuides({ type: "carousel", skills: {}, input, ctx, seed: "job-1" })).toEqual(
      { storyGuide: null, adGuide: null },
    );
    expect(schoolLineFor({}, ctx, "image")).toBeNull();
    expect(languageLineFor({}, ctx)).toBeNull();
    expect(nativeCopyIssue({ skills: {}, ctx, brief: "x", texts: ["x"] })).toBeNull();
  });

  it("give a carousel an arc, and the brand its market and language lines", () => {
    const guides = storytellingGuides({
      type: "carousel",
      skills: { stories: true },
      input,
      ctx,
      seed: "job-1",
    });
    expect(guides.storyGuide).toBeTruthy();
    expect(schoolLineFor({ schools: true }, ctx, "image")).toBeTruthy();
    expect(languageLineFor({ language: true }, ctx)).toBeTruthy();
  });
});
