// A viewer reads; the database itself refuses a viewer's writes
// (20261207120000_viewer_write_guard.sql), even past the app's own checks.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
// @ts-expect-error — plain .mjs helper shared with scripts/db-baseline.mjs
import { createMigratedDb } from "../../scripts/db/pglite-supabase.mjs";

const OWNER = "a1111111-1111-4111-8111-111111111111";
const EDITOR = "b2222222-2222-4222-8222-222222222222";
const VIEWER = "c3333333-3333-4333-8333-333333333333";

let db: PGlite;
let ws: string;

async function as<T>(user: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("BEGIN");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: user, role: "authenticated" }),
    ]);
    await db.exec("SET LOCAL ROLE authenticated");
    return await fn();
  } finally {
    await db.exec("ROLLBACK");
  }
}

const addPost = (status: string) =>
  db.query(
    `insert into public.content_items (workspace_id, agent, kind, status)
     values ($1, 'spark', 'post', $2)`,
    [ws, status],
  );
const addShare = () =>
  db.query(
    `insert into public.client_shares (workspace_id, owner_id, title, slug, token_hash)
     values ($1, auth.uid(), 'Review', 'slug-' || gen_random_uuid(), 'hash')`,
    [ws],
  );
const deletePosts = async () =>
  (await db.query(`delete from public.content_items where workspace_id = $1 returning id`, [ws]))
    .rows.length;

beforeAll(async () => {
  db = await createMigratedDb();
  for (const [id, email] of [
    [OWNER, "owner@example.com"],
    [EDITOR, "editor@example.com"],
    [VIEWER, "viewer@example.com"],
  ]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email]);
  }
  const {
    rows: [row],
  } = await db.query<{ id: string }>(
    `insert into public.workspaces (owner_id, name) values ($1, 'Acme') returning id`,
    [OWNER],
  );
  ws = row.id;
  for (const [user, role] of [
    [OWNER, "owner"],
    [EDITOR, "editor"],
    [VIEWER, "viewer"],
  ]) {
    await db.query(
      `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, $3)
       on conflict do nothing`,
      [ws, user, role],
    );
  }
  await addPost("draft");
}, 240_000);

afterAll(async () => {
  await db?.close();
});

describe("viewer write guard", () => {
  it("refuses a viewer making a client share, and lets an editor", async () => {
    await expect(as(VIEWER, addShare)).rejects.toThrow(/row-level security/);
    await expect(as(EDITOR, addShare)).resolves.toBeDefined();
  });

  it("refuses a viewer adding a competitor watch", async () => {
    await expect(
      as(VIEWER, () =>
        db.query(
          `insert into public.competitor_watches (workspace_id, url) values ($1, 'https://x.test')`,
          [ws],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("lets a viewer save a draft but never an approved post", async () => {
    await expect(as(VIEWER, () => addPost("draft"))).resolves.toBeDefined();
    await expect(as(VIEWER, () => addPost("approved"))).rejects.toThrow(/row-level security/);
    await expect(as(EDITOR, () => addPost("approved"))).resolves.toBeDefined();
  });

  it("keeps a viewer from deleting posts", async () => {
    expect(await as(VIEWER, deletePosts)).toBe(0);
    expect(await as(EDITOR, deletePosts)).toBe(1);
  });

  it("keeps a viewer from changing a creator video project", async () => {
    await db.query(
      `insert into public.ugc_projects (workspace_id, title) values ($1, 'Launch video')`,
      [ws],
    );
    const rename = async () =>
      (
        await db.query(
          `update public.ugc_projects set title = 'Changed' where workspace_id = $1 returning id`,
          [ws],
        )
      ).rows.length;
    expect(await as(VIEWER, rename)).toBe(0);
    expect(await as(EDITOR, rename)).toBe(1);
  });
});

describe("access hardening (20261222120000)", () => {
  const invite = (role: string) =>
    db.query(
      `insert into public.workspace_invites (workspace_id, email, role, invited_by)
       values ($1, $2, $3, auth.uid())`,
      [ws, `${role}@example.com`, role],
    );

  it("lets the owner invite an admin, never an owner", async () => {
    await expect(as(OWNER, () => invite("admin"))).resolves.toBeDefined();
    await expect(as(OWNER, () => invite("owner"))).rejects.toThrow(/role_check/);
    await expect(as(EDITOR, () => invite("viewer"))).rejects.toThrow(/row-level security/);
  });

  it("leaves no table a signed-in person or visitor can truncate", async () => {
    const { rows } = await db.query(
      `select table_name from information_schema.role_table_grants
        where table_schema = 'public' and grantee in ('anon', 'authenticated')
          and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER')`,
    );
    expect(rows).toEqual([]);
  });

  it("doesn't tell a signed-out visitor who belongs to a workspace", async () => {
    const { rows } = await db.query<{ anon: boolean; member: boolean }>(
      `select has_function_privilege('anon', 'public.is_workspace_member(uuid, uuid)', 'execute') as anon,
              has_function_privilege('authenticated', 'public.is_workspace_member(uuid, uuid)', 'execute') as member`,
    );
    expect(rows[0]).toEqual({ anon: false, member: true });
  });
});
