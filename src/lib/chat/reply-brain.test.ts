import { describe, expect, it } from "vitest";
import { replyBrain } from "./reply-brain";

describe("replyBrain", () => {
  it("follows what was asked", () => {
    expect(replyBrain("What should this brand post about in January?")).toBe("market");
    expect(replyBrain("What are my competitors doing?", "Your customers like it.")).toBe(
      "competitors",
    );
    expect(replyBrain("Who buys from us?", "Trends trends trends.")).toBe("audience");
    expect(replyBrain("Write me a caption")).toBe("brand");
  });

  it("reads the reply when the question says nothing, else Brand", () => {
    expect(replyBrain("And then?", "Your customers prefer mornings.")).toBe("audience");
    expect(replyBrain("Hey, how are you?", "I'm well.")).toBe("brand");
  });
});
