// Deleting an account against the real schema: no foreign key or append-only
// trigger may stop the sign-in from going, and the billing ledger stays.
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
// @ts-expect-error — plain .mjs helper shared with scripts/db-baseline.mjs
import { createMigratedDb } from "../../scripts/db/pglite-supabase.mjs";

const USER = "d1111111-1111-4111-8111-111111111111";
const MATE = "d2222222-2222-4222-8222-222222222222";
let db: PGlite;

beforeAll(async () => {
  db = await createMigratedDb();
  for (const [id, email] of [
    [USER, "leaver@example.test"],
    [MATE, "mate@example.test"],
  ])
    await db.query(
      `insert into auth.users (id, email, email_confirmed_at, created_at) values ($1, $2, now(), now())`,
      [id, email],
    );
}, 240_000);
afterAll(() => db?.close());

it("no reference to auth.users blocks a deletion", async () => {
  const { rows } = await db.query<{ t: string; c: string; nullable: boolean; action: string }>(`
    select con.conrelid::regclass::text as t, att.attname as c, not att.attnotnull as nullable,
           con.confdeltype as action
      from pg_constraint con
      join pg_attribute att on att.attrelid = con.conrelid and att.attnum = con.conkey[1]
     where con.contype = 'f' and con.confrelid = 'auth.users'::regclass`);
  expect(rows.length).toBeGreaterThan(20);
  const blocking = rows.filter(
    (row) => row.action === "a" || row.action === "r" || (row.action === "n" && !row.nullable),
  );
  expect(blocking).toEqual([]);
});

it("the person goes; their teammate's brand stays", async () => {
  const workspace = async (owner: string, name: string) => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.workspaces (owner_id, name) values ($1, $2) returning id`,
      [owner, name],
    );
    await db.query(
      `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner') on conflict do nothing`,
      [rows[0].id, owner],
    );
    return rows[0].id;
  };
  const own = await workspace(USER, "Leaver");
  const shared = await workspace(MATE, "Stays");
  await db.query(
    `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'editor')`,
    [shared, USER],
  );
  await db.query(
    `insert into public.audit_logs (workspace_id, user_id, action, entity, payload) values ($1, $2, 'x', 'y', '{}')`,
    [shared, USER],
  );
  // Append-only histories let go of the person, and of nothing else.
  await db.query(
    `insert into public.autopilot_events (workspace_id, kind, summary, actor, actor_id) values ($1, 'started', 'Started', 'user', $2)`,
    [shared, USER],
  );
  const { rows: connection } = await db.query<{ id: string }>(
    `insert into public.workspace_connections (workspace_id, provider, external_account_id, account_login, verification)
       values ($1, 'github', 'inst-1', 'acme', 'oauth') returning id`,
    [shared],
  );
  const { rows: source } = await db.query<{ id: string }>(
    `insert into public.workspace_sources (workspace_id, connection_id, provider, external_id, name, full_name, site_host)
       values ($1, $2, 'github', 'repo-1', 'site', 'acme/site', 'example.com') returning id`,
    [shared, connection[0].id],
  );
  const { rows: experiment } = await db.query<{ id: string }>(
    `insert into public.experiments (workspace_id, source_id, site_host, name, change_type, primary_metric)
       values ($1, $2, 'example.com', 'Titles', 'title', 'clicks') returning id`,
    [shared, source[0].id],
  );
  await db.query(
    `insert into public.experiment_events (experiment_id, workspace_id, kind, summary, actor_id) values ($1, $2, 'created', 'Created', $3)`,
    [experiment[0].id, shared, USER],
  );
  for (const table of ["autopilot_events", "experiment_events"])
    await expect(db.query(`update public.${table} set actor_id = null`)).rejects.toThrow(
      /append-only/,
    );
  await db.query(`delete from public.workspaces where id = $1`, [own]);
  await db.query(`delete from auth.users where id = $1`, [USER]);
  const count = async (sql: string, id: string) =>
    Number((await db.query<{ n: number }>(sql, [id])).rows[0].n);
  expect(await count(`select count(*) n from auth.users where id = $1`, USER)).toBe(0);
  expect(
    await count(`select count(*) n from public.workspace_members where user_id = $1`, USER),
  ).toBe(0);
  for (const table of ["autopilot_events", "experiment_events"])
    expect(
      await count(
        `select count(*) n from public.${table} where workspace_id = $1 and actor_id is null`,
        shared,
      ),
    ).toBe(1);
  expect(await count(`select count(*) n from public.workspaces where id = $1`, shared)).toBe(1);
  expect(
    await count(`select count(*) n from public.billing_accounts where owner_user_id = $1`, USER),
  ).toBe(1);
});
