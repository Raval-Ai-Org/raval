// A post counts as used once, however it was used and however often it was
// edited (20261227120000_content_uses.sql), against the real migrations.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
// @ts-expect-error — plain .mjs helper shared with scripts/db-baseline.mjs
import { createMigratedDb } from "../../scripts/db/pglite-supabase.mjs";

const OWNER = "c2222222-2222-4222-8222-222222222222";
const OTHER = "c3333333-3333-4333-8333-333333333333";
let db: PGlite;
let ws: string;

const id = async (sql: string, args: unknown[]) =>
  (await db.query<{ id: string }>(sql, args)).rows[0].id;
const post = (status: string) =>
  id(
    `insert into public.content_items (workspace_id, title, body, status, created_by)
     values ($1, 'Post', 'body', $2, $3) returning id`,
    [ws, status, OWNER],
  );
const job = async (
  item: string,
  group: string,
  minutesAgo: number,
  target?: string,
  parent?: string,
) => {
  const made = await id(
    `insert into public.studio_jobs
       (workspace_id, type, status, idempotency_key, content_item_ids, group_id, input, parent_job_id, created_at)
     values ($1, 'image', 'succeeded', gen_random_uuid()::text, array[$2::uuid], $3, $4::jsonb, $5,
             now() - make_interval(mins => $6)) returning id`,
    [
      ws,
      item,
      group,
      JSON.stringify(target ? { refine: { target } } : {}),
      parent ?? null,
      minutesAgo,
    ],
  );
  await db.query(`select public.record_ai_usage($1::jsonb)`, [
    JSON.stringify({
      workspace_id: ws,
      provider: "openrouter",
      model: "m",
      route: "studio.image",
      workflow_kind: "studio_job",
      workflow_id: made,
      est_cost_usd: 0.05,
    }),
  ]);
  await db.query(
    `insert into public.studio_quality_events (workspace_id, job_id, slot, final, studio_type, review_status, score, created_at)
     values ($1, $2, 'main', true, 'image', 'pass', 8, now() - make_interval(mins => $3))`,
    [ws, made, minutesAgo],
  );
  return made;
};
const use = (item: string) =>
  db.query(
    `insert into public.content_uses (workspace_id, content_item_id, kind) values ($1, $2, 'download')
     on conflict do nothing`,
    [ws, item],
  );
const totals = async () =>
  (await db.query<{ r: { totals: Record<string, number> } }>(`select public.admin_quality(7) as r`))
    .rows[0].r.totals;

beforeAll(async () => {
  db = await createMigratedDb();
  for (const user of [OWNER, OTHER])
    await db.query(
      `insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())`,
      [user, `${user.slice(0, 4)}@example.com`],
    );
  ws = await id(
    `insert into public.workspaces (owner_id, name) values ($1, 'Bakery') returning id`,
    [OWNER],
  );
  await db.query(
    `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner')
     on conflict do nothing`,
    [ws, OWNER],
  );
}, 120_000);
afterAll(async () => {
  await db?.close();
});

describe("a used post", () => {
  it("is one used post after two edits and two downloads", async () => {
    const item = await post("draft");
    const group = "d0000000-0000-4000-8000-000000000001";
    const first = await job(item, group, 30);
    await job(item, group, 28, "variations", first);
    await job(item, group, 27, "captions", first);
    expect(await totals()).toMatchObject({ posts: 1, accepted: 0, quick_redo: 0 });
    await use(item);
    await use(item);
    expect(await totals()).toMatchObject({ posts: 1, accepted: 1, taken: 1, sent: 0 });

    const { rows } = await db.query<{ r: { by_variant: Record<string, unknown>[] } }>(
      `select public.admin_cost_per_output(7) as r`,
    );
    const image = rows[0].r.by_variant.find((v) => v.variant === "image")!;
    expect(image).toMatchObject({ workflows: 3, accepted: 1 });
    expect(Number(image.cost_per_accepted_usd)).toBeCloseTo(0.15, 6);
  });

  it("counts a post saved to a connected app as sent, and a redrawn picture as a quick redo", async () => {
    const item = await post("draft");
    const group = "d0000000-0000-4000-8000-000000000002";
    const first = await job(item, group, 20);
    await job(item, group, 18, "media", first);
    await db.query(
      `insert into public.integration_tool_calls (workspace_id, app, tool, is_write, ok, purpose, approval_ref)
       values ($1, 'googledrive', 'X', true, true, 'drive', 'content:' || $2)`,
      [ws, item],
    );
    expect(await totals()).toMatchObject({ posts: 2, accepted: 2, sent: 1, quick_redo: 1 });
  });

  it("is only visible to the brand's members, and nobody writes it from a browser", async () => {
    const as = (user: string, sql: string) =>
      db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
          JSON.stringify({ sub: user, role: "authenticated" }),
        ]);
        await tx.query(`set local role authenticated`);
        return tx.query<{ n: number }>(sql);
      });
    const count = `select count(*)::int as n from public.content_uses`;
    expect((await as(OWNER, count)).rows[0].n).toBe(1);
    expect((await as(OTHER, count)).rows[0].n).toBe(0);
    await expect(as(OWNER, `delete from public.content_uses`)).rejects.toThrow(/permission denied/);
    await expect(as(OWNER, `select private.post_use('${ws}', '{}')`)).rejects.toThrow(
      /permission denied/,
    );
  });
});
