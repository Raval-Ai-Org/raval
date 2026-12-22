// Admin growth analytics, against the real migration baseline in PGlite: the
// figures are exactly the stored rows, Autopilot's own work doesn't count as a
// person being here, and only the service role can call the functions.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
// @ts-expect-error — plain .mjs helper shared with scripts/db-baseline.mjs
import { createMigratedDb } from "../../scripts/db/pglite-supabase.mjs";

const MAKER = "c4444444-4444-4444-8444-444444444444";
const LOOKER = "c5555555-5555-4555-8555-555555555555";
const OLD = "c6666666-6666-4666-8666-666666666666";

let db: PGlite;
let ws: string;

/* eslint-disable @typescript-eslint/no-explicit-any -- raw jsonb from the function under test */
async function growth(days = 30): Promise<any> {
  const { rows } = await db.query<{ r: any }>(`select public.admin_growth($1) as r`, [days]);
  return rows[0].r;
}

async function job(user: string, status: string, age: string, key: string) {
  await db.query(
    `insert into public.studio_jobs
       (workspace_id, created_by, type, title, status, idempotency_key, created_at, completed_at)
     values ($1, $2, 'image', 'Opening day', $3, $4, now() - $5::interval, now() - $5::interval)`,
    [ws, user, status, key, age],
  );
}

beforeAll(async () => {
  db = await createMigratedDb();
  for (const [id, email, age] of [
    [MAKER, "maker@bigcorp.test", "10 days"],
    [LOOKER, "looker@bigcorp.test", "3 days"],
    [OLD, "old@bigcorp.test", "45 days"],
  ]) {
    await db.query(
      `insert into auth.users (id, email, email_confirmed_at, created_at)
         values ($1, $2, now(), now() - $3::interval)`,
      [id, email, age],
    );
    await db.query(
      `insert into public.profiles (id, name) values ($1, $2) on conflict (id) do nothing`,
      [id, email],
    );
  }
  await db.query(`update public.profiles set signup_source = 'friend' where id = $1`, [MAKER]);
  const { rows } = await db.query<{ id: string }>(
    `insert into public.workspaces (owner_id, name, created_at, onboarded_at)
       values ($1, 'Acme Bakery', now() - interval '10 days', now() - interval '9 days') returning id`,
    [MAKER],
  );
  ws = rows[0].id;
  await db.query(
    `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner')
       on conflict do nothing`,
    [ws, MAKER],
  );
  await db.query(
    `insert into public.workspace_brand_dna (workspace_id, dna) values ($1, '{"name":"Acme"}')
       on conflict (workspace_id) do update set dna = excluded.dna`,
    [ws],
  );
  await job(MAKER, "succeeded", "8 days", "k1");
  await job(MAKER, "failed", "7 days", "k2");
  // Autopilot's work, in the name of a person who wasn't there.
  await job(OLD, "succeeded", "2 days", "autopilot:x:0");
  for (const [route, age] of [
    ["studio.image.brief", "8 days"],
    ["chat.reply", "7 days"],
    ["geo.scan", "7 days"],
  ]) {
    await db.query(
      `insert into public.ai_usage_events (user_id, workspace_id, route, kind, provider, model, status, created_at)
         values ($1, $2, $3, 'text', 'test', 'test', 'ok', now() - $4::interval)`,
      [MAKER, ws, route, age],
    );
  }
}, 120_000);

afterAll(async () => {
  await db?.close();
});

describe("admin_growth", () => {
  it("counts this period against the one before", async () => {
    const r = await growth();
    expect(r.days).toBe(30);
    expect(r.totals.signups).toEqual({ now: 2, before: 1 });
    expect(r.totals.pieces).toEqual({ now: 2, before: 0 });
    // Autopilot's piece is a piece, but not a person being active.
    expect(r.totals.active).toEqual({ now: 1, before: 0 });
    expect(r.by_day).toHaveLength(30);
    expect(r.by_day.reduce((n: number, d: any) => n + d.signups, 0)).toBe(2);
    expect(r.by_day.reduce((n: number, d: any) => n + d.pieces, 0)).toBe(2);
  });

  it("follows the people who signed up through their first steps", async () => {
    const r = await growth();
    expect(r.funnel).toEqual({
      signed_up: 2,
      workspace: 1,
      brand: 1,
      piece: 1,
      social: 0,
      published: 0,
      paying: 0,
    });
    expect(Number(r.first_piece_hours)).toBeCloseTo(48, 0);
    expect(r.setup).toMatchObject({ workspaces: 1, onboarded: 1, brand: 1, piece: 1, social: 0 });
    expect(r.sources).toEqual(
      expect.arrayContaining([
        { source: "friend", people: 1 },
        { source: "unknown", people: 1 },
      ]),
    );
  });

  it("says what happened after setup, and who came back", async () => {
    const { after_setup: after } = await growth();
    expect(after).toMatchObject({ ready: 1, did_something: 1, week_old: 1, came_back: 1 });
    const areas = Object.fromEntries(after.areas.map((a: any) => [a.area, a.workspaces]));
    expect(areas).toEqual({ posts: 1, chat: 1, visibility: 1 });
  });

  it("groups people by the week they joined, and never shows a week that isn't over", async () => {
    const { retention } = await growth();
    expect(retention.reduce((n: number, w: any) => n + w.people, 0)).toBe(3);
    for (const week of retention) {
      expect(week.active.length).toBeGreaterThanOrEqual(1);
      expect(week.active.length).toBeLessThanOrEqual(8);
      for (const n of week.active) expect(n).toBeLessThanOrEqual(week.people);
      const age = (Date.now() - Date.parse(`${week.week}T00:00:00Z`)) / 86_400_000;
      if (week.active.length > 1) expect(6 + (week.active.length - 1) * 7).toBeLessThanOrEqual(age);
    }
  });

  it("keeps the period between 7 and 90 days", async () => {
    expect((await growth(1)).days).toBe(7);
    expect((await growth(5000)).days).toBe(90);
  });
});

describe("admin_user_activity", () => {
  it("lists a person's days, steps and how far each workspace is set up", async () => {
    const { rows } = await db.query<{ r: any }>(`select public.admin_user_activity($1, 30) as r`, [
      MAKER,
    ]);
    const r = rows[0].r;
    expect(r.by_day).toHaveLength(30);
    expect(r.by_day.reduce((n: number, d: any) => n + d.actions, 0)).toBe(3);
    expect(r.by_day.reduce((n: number, d: any) => n + d.errors, 0)).toBe(1);
    expect(r.timeline.map((t: any) => t.kind)).toEqual([
      "piece_failed",
      "piece_made",
      "setup_finished",
      "workspace_created",
      "signed_up",
    ]);
    expect(r.workspaces).toEqual([
      expect.objectContaining({ id: ws, owned: true, brand: true, piece: true, social: false }),
    ]);
  });

  it("is empty, not an error, for someone who did nothing", async () => {
    const { rows } = await db.query<{ r: any }>(`select public.admin_user_activity($1, 30) as r`, [
      LOOKER,
    ]);
    expect(rows[0].r.workspaces).toEqual([]);
    expect(rows[0].r.timeline.map((t: any) => t.kind)).toEqual(["signed_up"]);
  });
});

describe("access", () => {
  it.each(["anon", "authenticated"])("refuses %s", async (role) => {
    await db.exec(`set role ${role}`);
    try {
      await expect(db.query(`select public.admin_growth(30)`)).rejects.toThrow(/permission denied/);
      await expect(db.query(`select public.admin_user_activity($1, 30)`, [MAKER])).rejects.toThrow(
        /permission denied/,
      );
    } finally {
      await db.exec(`reset role`);
    }
  });
});
