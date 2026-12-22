import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AREA_LABELS,
  FUNNEL_STEPS,
  SETUP_STEPS,
  TIMELINE_LABELS,
  biggestDrop,
  changeText,
  share,
} from "./growth";

const sql = readFileSync(
  path.resolve(import.meta.dirname, "../../../supabase/migrations/20261222130000_admin_growth.sql"),
  "utf8",
);

describe("names for what the database returns", () => {
  it("has one for every area", () => {
    const areas = [...sql.matchAll(/(?:THEN|ELSE) '([a-z]+)'\n/g)].map((m) => m[1]);
    expect(areas.length).toBeGreaterThan(10);
    for (const area of areas) expect(AREA_LABELS, area).toHaveProperty(area);
  });

  it("has one for every timeline event", () => {
    const body = sql.slice(
      sql.indexOf("timeline AS ("),
      sql.indexOf("'by_day', (", sql.indexOf("timeline AS (")),
    );
    for (const kind of Object.keys(TIMELINE_LABELS)) expect(body).toContain(`'${kind}'`);
  });

  it("reads funnel and setup steps the function really returns", () => {
    for (const step of [...FUNNEL_STEPS, ...SETUP_STEPS]) expect(sql).toContain(`'${step.id}'`);
  });
});

describe("sums", () => {
  it("never divides by nothing", () => {
    expect(share(1, 0)).toBe("—");
    expect(share(1, 3)).toBe("33%");
  });

  it("says a change in words", () => {
    expect(changeText(12, 10, 30)).toBe("2 more than the 30 days before");
    expect(changeText(1, 4, 7)).toBe("3 fewer than the 7 days before");
    expect(changeText(4, 4, 7)).toBe("Same as the 7 days before");
  });

  it("names the step that loses most people, and stays quiet for a handful", () => {
    const funnel = {
      signed_up: 40,
      workspace: 38,
      brand: 30,
      piece: 12,
      social: 14,
      published: 6,
      paying: 5,
    };
    expect(biggestDrop(funnel)).toEqual({
      from: "Brand DNA is in",
      to: "Made a first piece",
      lost: 18,
    });
    expect(biggestDrop({ ...funnel, signed_up: 9 })).toBeNull();
  });
});
