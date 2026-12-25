import { describe, expect, it } from "vitest";
import { freshSources, lookbackDays, updateFingerprint } from "./updates.server";
import { nextCheckAt, profileDue } from "./service.server";

const NOW = Date.parse("2026-09-23T12:00:00Z");

describe("lookbackDays", () => {
  it("looks back a month the first time a competitor is checked", () => {
    expect(lookbackDays(null, NOW)).toBe(30);
  });

  it("asks only for what happened since the last check", () => {
    const yesterday = new Date(NOW - 86_400_000).toISOString();
    expect(lookbackDays(yesterday, NOW)).toBe(1);
    const fourDaysAgo = new Date(NOW - 4 * 86_400_000).toISOString();
    expect(lookbackDays(fourDaysAgo, NOW)).toBe(4);
  });

  it("never backfills more than a month and a half after a long pause", () => {
    const lastYear = new Date(NOW - 400 * 86_400_000).toISOString();
    expect(lookbackDays(lastYear, NOW)).toBe(45);
  });

  it("asks for a single day when the clock is ahead of the last check", () => {
    const future = new Date(NOW + 86_400_000).toISOString();
    expect(lookbackDays(future, NOW)).toBe(1);
  });

  it("falls back to the default when the stored timestamp is unusable", () => {
    expect(lookbackDays("not a date", NOW)).toBe(30);
  });
});

describe("updateFingerprint", () => {
  it("gives the same identity to the same story found twice", () => {
    const a = updateFingerprint("https://news.com/story?utm_source=x", "Rival launches a new plan");
    const b = updateFingerprint("https://www.news.com/story/", "Rival launches a new plan!");
    expect(a).toBe(b);
  });

  it("separates two different stories from the same outlet", () => {
    const a = updateFingerprint("https://news.com/one", "Rival raises funding");
    const b = updateFingerprint("https://news.com/two", "Rival cuts prices");
    expect(a).not.toBe(b);
  });

  it("separates the same URL reported with a materially different headline", () => {
    const a = updateFingerprint("https://news.com/x", "Rival raises funding");
    const b = updateFingerprint("https://news.com/x", "Rival shuts down");
    expect(a).not.toBe(b);
  });
});

describe("freshSources", () => {
  const source = (url: string, title = "Rival news") => ({
    url,
    title,
    snippet: "",
    provider: "tavily" as const,
  });

  it("skips a page already in the feed, whatever title was stored for it", () => {
    const fresh = freshSources(
      [source("https://www.news.com/a/?utm_source=x"), source("https://news.com/b")],
      {
        domain: "rival.com",
        fingerprints: [updateFingerprint("https://news.com/a", "Rival launches a plan")],
        urls: ["https://news.com/a", null],
      },
    );
    expect(fresh.map((s) => s.url)).toEqual(["https://news.com/b"]);
  });

  it("reads the competitor's own pages again: a pricing page changes in place", () => {
    const urls = [
      "https://rival.com/pricing",
      "https://docs.rival.com/new",
      "https://notrival.com/x",
    ];
    const fresh = freshSources(
      urls.map((url) => source(url)),
      { domain: "www.rival.com", urls },
    );
    expect(fresh.map((s) => s.url)).toEqual(urls.slice(0, 2));
  });

  it("still skips an own page whose exact story is known", () => {
    const page = source("https://rival.com/pricing", "Pricing");
    const fingerprints = [updateFingerprint(page.url, page.title)];
    expect(freshSources([page], { domain: "rival.com", fingerprints })).toEqual([]);
  });
});

describe("nextCheckAt", () => {
  it("looks again tomorrow when something actually happened", () => {
    const next = Date.parse(nextCheckAt({ foundSomething: true, quietSweeps: 3, now: NOW }));
    expect(next - NOW).toBe(24 * 3600_000);
  });

  it("backs off further the longer a competitor stays quiet", () => {
    const first = Date.parse(nextCheckAt({ foundSomething: false, quietSweeps: 0, now: NOW }));
    const later = Date.parse(nextCheckAt({ foundSomething: false, quietSweeps: 2, now: NOW }));
    expect(later).toBeGreaterThan(first);
  });

  it("settles at weekly rather than backing off forever", () => {
    const capped = Date.parse(nextCheckAt({ foundSomething: false, quietSweeps: 99, now: NOW }));
    expect(capped - NOW).toBe(168 * 3600_000);
  });
});

describe("profileDue", () => {
  it("builds a profile for a new competitor and when a person asks again", () => {
    expect(profileDue({ profile: null, profile_status: "pending" })).toBe(true);
    expect(profileDue({ profile: { summary: "x" }, profile_status: "pending" })).toBe(true);
  });

  it("finishes a build a crashed worker left behind", () => {
    expect(profileDue({ profile: null, profile_status: "running" })).toBe(true);
  });

  it("never retries a failed profile by itself", () => {
    // A site that blocks readers fails the same way every sweep, at ~8 searches a try.
    expect(profileDue({ profile: null, profile_status: "failed" })).toBe(false);
    expect(profileDue({ profile: { summary: "x" }, profile_status: "failed" })).toBe(false);
  });

  it("leaves a ready profile alone", () => {
    expect(profileDue({ profile: { summary: "x" }, profile_status: "ready" })).toBe(false);
  });
});
