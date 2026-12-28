import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AWAY_MS, updateStep, watchForUpdate } from "./live-update";

describe("what a new build does to an open app", () => {
  const base = { current: "a", live: "b", awayMs: AWAY_MS, busy: false };

  it("refreshes when the person was away and nothing is unfinished", () => {
    expect(updateStep(base)).toBe("refresh");
  });
  it("only offers after a short trip (photo picker, sign-in) or with work open", () => {
    expect(updateStep({ ...base, awayMs: AWAY_MS - 1 })).toBe("offer");
    expect(updateStep({ ...base, busy: true })).toBe("offer");
  });
  it("does nothing on the same build, offline or in development", () => {
    expect(updateStep({ ...base, live: "a" })).toBe("none");
    expect(updateStep({ ...base, live: null })).toBe("none");
    expect(updateStep({ ...base, current: "" })).toBe("none");
  });
});

describe("watching", () => {
  let typed = "";
  let page: EventTarget & { hidden: boolean };
  const live = vi.fn(async () => Response.json({ build: "new" }));

  beforeEach(() => {
    vi.useFakeTimers();
    typed = "";
    page = Object.assign(new EventTarget(), {
      hidden: false,
      querySelector: () => null,
      querySelectorAll: () => [{ value: typed }],
    });
    vi.stubGlobal("document", page);
    vi.stubGlobal("fetch", live);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const leaveFor = async (ms: number) => {
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(ms);
    page.hidden = false;
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(1);
  };

  it("refreshes on return, keeps a half-written message, and offers once", async () => {
    const on = { refresh: vi.fn(), offer: vi.fn() };
    const stop = watchForUpdate(on, "old");
    typed = "half a message";
    await leaveFor(AWAY_MS);
    await leaveFor(AWAY_MS);
    expect(on.refresh).not.toHaveBeenCalled();
    expect(on.offer).toHaveBeenCalledTimes(1);
    typed = "";
    await leaveFor(AWAY_MS);
    expect(on.refresh).toHaveBeenCalledTimes(1);
    stop();
    await leaveFor(AWAY_MS);
    expect(on.refresh).toHaveBeenCalledTimes(1);
  });
});
