import { describe, expect, it } from "vitest";
import { STORY_THEMES } from "@/lib/stories/frames";
import { briefHasDate, pickStoryRecipe, STORY_RECIPES, storyRecipeLine } from "./story-recipes";

describe("story recipes", () => {
  it("has unique ids, whole short lines and a recipe for every theme", () => {
    expect(STORY_RECIPES).toHaveLength(13);
    expect(new Set(STORY_RECIPES.map((r) => r.id)).size).toBe(13);
    for (const r of STORY_RECIPES) {
      expect(storyRecipeLine(r).length).toBeLessThanOrEqual(300);
      expect(storyRecipeLine(r).endsWith("…")).toBe(false);
    }
    for (const theme of STORY_THEMES) {
      expect(
        pickStoryRecipe({ brief: "our bakery", theme: theme.id, frameCount: 3, seed: "a" }),
      ).not.toBeNull();
    }
  });

  it("counts down only to a real date", () => {
    expect(briefHasDate("Open day on 12 December")).toBe(true);
    expect(briefHasDate("Sale ends Friday")).toBe(true);
    for (const none of ["Open 24/7", "Baking since 2 May 1998", "Fresh every Friday", "Soon"]) {
      expect(briefHasDate(none)).toBe(false);
    }
    for (let i = 0; i < 40; i++) {
      const pick = pickStoryRecipe({ brief: "Big news soon", frameCount: 3, seed: `${i}` });
      expect(pick?.id).not.toBe("countdown");
    }
    const dated = { brief: "New menu on 12 December", frameCount: 3, seed: "a" };
    expect(pickStoryRecipe({ ...dated, theme: "countdown" })!.id).toBe("countdown");
  });

  it("skips recent recipes, set frames and hiring", () => {
    const base = { brief: "our bakery", theme: "tip" as const, frameCount: 3 };
    for (let i = 0; i < 40; i++) {
      const pick = pickStoryRecipe({ ...base, seed: `${i}`, recent: ["open-loop", "problem-fix"] });
      expect(["open-loop", "problem-fix"]).not.toContain(pick!.id);
    }
    expect(pickStoryRecipe({ ...base, brief: "Frame 1: hi", seed: "a" })).toBeNull();
    expect(pickStoryRecipe({ ...base, brief: "We're hiring a baker", seed: "a" })).toBeNull();
  });
});
