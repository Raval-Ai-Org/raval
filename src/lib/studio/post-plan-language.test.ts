import { describe, expect, it } from "vitest";
import { pictureLanguage } from "./post-plan";

// Round 10: the picture director was never told the brand's content language,
// so an Arabic or Urdu brand got its headline in whatever language the model
// guessed. English and "no language" keep the old prompt exactly.
describe("pictureLanguage", () => {
  it("adds nothing for English or no language", () => {
    expect(pictureLanguage(undefined)).toBeNull();
    expect(pictureLanguage("")).toBeNull();
    expect(pictureLanguage("English")).toBeNull();
  });

  it("names any other language once, with names kept as written", () => {
    expect(pictureLanguage("Arabic")).toBe(
      "Arabic. Brand and product names stay as the brand writes them.",
    );
    expect(pictureLanguage("English and Arabic (bilingual)")).toContain("bilingual");
  });

  it("keeps a language's own note without a double full stop", () => {
    const urdu = pictureLanguage("Urdu")!;
    expect(urdu).toContain("Nastaliq");
    expect(urdu).not.toContain("..");
    expect(pictureLanguage("Roman Urdu")).toContain("Latin letters");
  });
});
