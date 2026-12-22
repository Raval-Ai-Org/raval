import { describe, expect, it } from "vitest";
import { quickTime } from "./quick-times";

// Tuesday 22 December 2026, 16:20 local time.
const now = new Date(2026, 11, 22, 16, 20);

describe("quickTime", () => {
  it("means what each label says", () => {
    expect(quickTime("hour", now)).toEqual(new Date(2026, 11, 22, 17, 20));
    expect(quickTime("tomorrow", now)).toEqual(new Date(2026, 11, 23, 9, 0));
    expect(quickTime("monday", now)).toEqual(new Date(2026, 11, 28, 9, 0));
  });

  it("never picks today for next Monday", () => {
    expect(quickTime("monday", new Date(2026, 11, 28, 8, 0))).toEqual(new Date(2027, 0, 4, 9, 0));
    expect(quickTime("monday", new Date(2026, 11, 27, 23, 59))).toEqual(
      new Date(2026, 11, 28, 9, 0),
    );
  });

  it("does not change the date it was given", () => {
    const start = now.getTime();
    quickTime("tomorrow", now);
    expect(now.getTime()).toBe(start);
  });
});
