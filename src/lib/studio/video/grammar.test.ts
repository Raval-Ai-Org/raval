import { describe, expect, it } from "vitest";
import { clipPlan } from "./lengths";
import { CONTACT_SHEET_FRAMES, contactSheetTimes } from "./checks";
import { kindForCategory, pickVideoKind } from "./kinds";
import { settleVideoControls } from "./settle";
import { clipRoles } from "./structure";
import { REDO_HEADROOM, VIDEO_FAMILIES, clipPromptBudget } from "./families";
import {
  MAX_SHOTS_PER_CLIP,
  StoryboardSchema,
  clipPrompt,
  fitStoryboard,
  shotLine,
  storyboardIssues,
} from "./storyboard";

const raw = {
  logline: "A matte bottle wakes up in morning light.",
  bible: {
    cast: [],
    product: "matte green glass bottle with a white screen-printed label",
    setting: "a pale stone bathroom shelf",
    lighting: "soft window light from the left",
    palette: "sage, stone, white",
    camera: "50mm, eye level",
  },
  clips: [
    {
      opensOn: "the bottle in shadow",
      shots: [
        { start: 0, end: 3, camera: "macro", action: "light slides across the label" },
        { start: 3, end: 8, camera: "wide", action: "the bottle sits in full sun" },
      ],
      endsOn: "the bottle in full sun on the shelf",
      sound: "quiet room tone",
    },
  ],
};

const plan8 = clipPlan(8, "standard");

describe("shot grammar", () => {
  it("parses a stored storyboard without the new fields, unchanged", () => {
    const sb = StoryboardSchema.parse(raw);
    const shot = sb.clips[0].shots[0];
    expect(shot.move).toBeUndefined();
    expect(sb.clips[0].transition).toBeUndefined();
    expect(shotLine(shot)).toBe("[0–3s] macro: light slides across the label");
  });

  it("writes size, lens, one move and light into the shot line", () => {
    const sb = StoryboardSchema.parse({
      ...raw,
      clips: [
        {
          ...raw.clips[0],
          shots: [
            {
              ...raw.clips[0].shots[0],
              size: "extreme close-up",
              lens: "100mm macro",
              move: "push-in",
              speed: "very slow",
              light: "a thin rim of warm light",
            },
          ],
        },
      ],
    });
    const line = shotLine(sb.clips[0].shots[0]);
    expect(line).toContain("extreme close-up; 100mm macro; a slow, steady push-in");
    expect(line).toContain("very slow");
    expect(line).toContain("Light: a thin rim of warm light.");
  });

  it("drops a malformed optional field instead of failing the storyboard", () => {
    const sb = StoryboardSchema.parse({
      ...raw,
      clips: [{ ...raw.clips[0], shots: [{ ...raw.clips[0].shots[0], move: 42 }] }],
    });
    expect(sb.clips[0].shots[0].move).toBeUndefined();
  });

  it("refuses two moves in one shot and too many shots in one clip", () => {
    const many = Array.from({ length: MAX_SHOTS_PER_CLIP + 1 }, (_, i) => ({
      start: i * 2,
      end: i * 2 + 2,
      camera: i === 0 ? "pan left then push in" : "static",
      action: "the bottle catches the light",
    }));
    const sb = fitStoryboard(
      StoryboardSchema.parse({ ...raw, clips: [{ ...raw.clips[0], shots: many }] }),
      plan8,
    );
    const issues = storyboardIssues(sb, { kind: "product-motion", plan: plan8, knownFacts: "" });
    expect(issues.join(" ")).toMatch(/more than one camera move/);
    expect(issues.join(" ")).toMatch(/packs 4 shots/);
  });
});

describe("kinds picked by a chosen creative category", () => {
  it("maps categories to the new kinds, and the brief still wins where it should", () => {
    expect(kindForCategory("launch", "Our new serum drops Friday")).toBe("launch-teaser");
    expect(kindForCategory("launch", "Launch sale: 20% off")).toBe("offer-teaser");
    expect(kindForCategory("ecommerce-packshot", "")).toBe("turntable");
    expect(kindForCategory("premium-product", "The new bottle")).toBe("product-reveal");
    expect(kindForCategory("premium-product", "A woman holding the bottle")).toBeNull();
    expect(kindForCategory(null, "anything")).toBeNull();
  });

  it("settles the same kind wherever it is settled, and Auto is unchanged without a category", () => {
    const controls = { platforms: [], creativeCategory: "ecommerce-packshot" };
    const a = settleVideoControls({ type: "video", controls, brief: "Our bottle" });
    const b = settleVideoControls({ type: "video", controls: { ...a }, brief: "Our bottle" });
    expect(a.videoKind).toBe("turntable");
    expect(b.videoKind).toBe("turntable");
    expect(pickVideoKind("Show off the new bottle", { product: true })).toBe("product-motion");
  });

  it("gives every new kind a role per clip", () => {
    for (const kind of ["product-reveal", "launch-teaser", "turntable"] as const)
      for (const n of [1, 2, 3]) expect(clipRoles(kind, n)).toHaveLength(n);
  });
});

describe("clip prompts per model family", () => {
  const sb = fitStoryboard(StoryboardSchema.parse(raw), plan8);
  const base = {
    kind: "product-motion" as const,
    plan: plan8,
    brandName: "Fernleaf",
    ratio: "9:16",
    chained: false,
    audio: true,
  };

  it("is exactly as before for a family with no input cut", () => {
    const plain = clipPrompt(sb, 0, base);
    expect(clipPrompt(sb, 0, { ...base, family: "veo" })).toBe(plain);
    expect(clipPrompt(sb, 0, { ...base, family: "unknown" })).toBe(plain);
  });

  it("fits MiniMax's 7,000-character cut with room for a redo note, keeping what matters", () => {
    const extra = Array.from(
      { length: 12 },
      (_, i) => `Brand note ${i}: ${"calm, natural, honest. ".repeat(40)}`,
    );
    const prompt = clipPrompt(sb, 0, {
      ...base,
      family: "minimax",
      extra,
      redoNote: "The label turned blue; keep it white.",
    });
    expect(prompt.length).toBeLessThanOrEqual(7_000 - REDO_HEADROOM);
    expect(prompt).toContain("FIX FROM THE LAST TRY: The label turned blue");
    expect(prompt).toContain("KEEP IDENTICAL IN EVERY SHOT");
    expect(prompt).toContain("light slides across the label");
    // A redo appended later still survives the provider's cut.
    expect(`${prompt}\n\nFIX FROM THE LAST TRY: ${"x".repeat(600)}`.length).toBeLessThan(7_000);
  });

  it("only lists families whose limits are read from the input builder", () => {
    expect(clipPromptBudget("minimax")).toBe(7_000 - REDO_HEADROOM);
    expect(clipPromptBudget("gemini")).toBe(20_000 - REDO_HEADROOM);
    expect(clipPromptBudget("veo")).toBeNull();
    expect(Object.keys(VIDEO_FAMILIES).sort()).toEqual(["gemini", "minimax", "veo", "wan"]);
  });
});

describe("contact sheets", () => {
  it("spreads eight frames through every clip, inside its edges", () => {
    const plan = clipPlan(16, "standard");
    const sheets = contactSheetTimes(plan);
    expect(sheets).toHaveLength(plan.length);
    sheets.forEach((sheet, i) => {
      const clip = plan[i];
      expect(sheet.times).toHaveLength(CONTACT_SHEET_FRAMES);
      expect(sheet.times[0]).toBeGreaterThan(clip.start);
      expect(sheet.times.at(-1)!).toBeLessThan(clip.start + clip.seconds);
      for (let k = 1; k < sheet.times.length; k++)
        expect(sheet.times[k]).toBeGreaterThan(sheet.times[k - 1]);
    });
  });
});
