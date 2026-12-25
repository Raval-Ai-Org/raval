import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ai-gateway.server", () => ({ chatCompletion: vi.fn() }));

import { reviewGeneratedImage } from "./image-review.server";

const image = "data:image/png;base64,aGVsbG8=";

describe("finished image review", () => {
  it("returns a concrete visible defect for review", async () => {
    const result = await reviewGeneratedImage(image, "A branded product image", async () =>
      JSON.stringify({ status: "warn", issues: ["The prominent headline is unreadable."] }),
    );
    expect(result).toEqual({ status: "warn", issues: ["The prominent headline is unreadable."] });
  });

  it("does not block an image when review is unavailable or malformed", async () => {
    expect(await reviewGeneratedImage(image, "brief", async () => "not json")).toBeNull();
    expect(
      await reviewGeneratedImage("https://example.com/image.png", "brief", async () => "{}"),
    ).toBeNull();
  });

  it("treats a warning without a specific issue as a pass", async () => {
    expect(
      await reviewGeneratedImage(image, "brief", async () =>
        JSON.stringify({ status: "warn", issues: [] }),
      ),
    ).toEqual({ status: "pass", issues: [] });
  });
});

describe("a paid review keeps what is valid", () => {
  const read = (answer: unknown) =>
    reviewGeneratedImage(image, "brief", async () => JSON.stringify(answer));
  const note = "The headline is misspelled.";

  it("clips long issues and fixes", async () => {
    const result = await read({
      status: "warn",
      issues: ["The light is flat " + "and grey ".repeat(30)],
      fixes: ["Move the offer up " + "a little ".repeat(30)],
    });
    expect(result?.issues[0].length).toBeLessThanOrEqual(180);
    expect(result?.issues[0]).toMatch(/^The light is flat .*…$/);
    expect(result?.fixes?.[0].length).toBeLessThanOrEqual(200);
  });

  it("clips a long issue to the part with the defect", async () => {
    const result = await read({
      status: "warn",
      issues: ["The light is flat " + "and grey ".repeat(25).trim() + ". " + note],
    });
    expect(result?.issues).toEqual([note]);
  });

  it("keeps the most serious of too many issues", async () => {
    const result = await read({
      status: "warn",
      issues: ["Flat light.", "Dull colours.", "Busy scene.", note],
    });
    expect(result?.issues).toEqual([note, "Flat light.", "Dull colours."]);
  });

  it("reads 8/10 and leaves out scores it can't use, never as 0", async () => {
    const result = await read({
      status: "pass",
      issues: [],
      scores: { brief: "8/10", craft: 7, brand: "6.5", hierarchy: null, idea: 80, legibility: "" },
    });
    expect(result?.scores).toEqual({ brief: 8, craft: 7, brand: 6.5 });
  });

  it("drops invalid items and reads another failing status as a warning", async () => {
    expect(
      await read({ status: "FAIL", issues: [null, { a: 1 }, "x", note], fixes: null }),
    ).toEqual({ status: "warn", issues: [note] });
  });

  it.each([
    ["no status", { issues: [note] }],
    ["a failure with no reason", { status: "fail", issues: [] }],
    ["issues that can't be read", { status: "warn", issues: [{ a: 1 }] }],
    ["a list", [note]],
    ["nothing", {}],
  ])("still counts %s as unreviewed", async (_name, answer) => {
    expect(await read(answer)).toBeNull();
  });
});
