import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;

/** The few PostgREST calls the Inbox makes, over plain arrays. */
const fake = vi.hoisted(() => {
  const tables: Record<string, Row[]> = {};
  const from = (name: string) => {
    const rows = (tables[name] ??= []);
    const tests: ((r: Row) => boolean)[] = [];
    let patch: Row | null = null;
    let insert: Row | null = null;
    const run = () => {
      if (insert) {
        rows.push(insert);
        return [insert];
      }
      const hit = rows.filter((r) => tests.every((t) => t(r)));
      if (patch)
        for (const r of hit) Object.assign(r, { updated_at: new Date().toISOString() }, patch);
      return hit.map((r) => ({ ...r }));
    };
    const where = (t: (r: Row) => boolean) => {
      tests.push(t);
      return q;
    };
    const q: Record<string, unknown> = {
      select: () => q,
      order: () => q,
      limit: () => q,
      range: () => q,
      delete: () => q,
      update: (p: Row) => ((patch = p), q),
      insert: (r: Row) => ((insert = r), q),
      eq: (k: string, v: unknown) => where((r) => r[k] === v),
      neq: (k: string, v: unknown) => where((r) => r[k] !== v),
      in: (k: string, v: unknown[]) => where((r) => v.includes(r[k])),
      gte: (k: string, v: string) => where((r) => String(r[k]) >= v),
      lt: (k: string, v: string) => where((r) => String(r[k]) < v),
      or: (f: string) => {
        const before = f.split("drafted_at.lte.")[1];
        return where((r) => r.drafted_at == null || String(r.drafted_at) <= before);
      },
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      single: async () => ({ data: run()[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: run(), error: null }).then(ok),
    };
    return q;
  };
  return { tables, from, rpc: async () => ({ data: true, error: null }) };
});

const decide = vi.hoisted(() => vi.fn());
const post = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: fake }));
vi.mock("@/server/audit.server", () => ({ recordAudit: vi.fn(async () => {}) }));
vi.mock("@/server/crypto/secret-box.server", () => ({
  decryptWithKeys: () => "token",
  encryptWithKey: () => "enc",
}));
vi.mock("./meta/config.server", () => ({
  metaConfig: () => ({ readKeys: [] }),
  metaConfigured: () => true,
}));
vi.mock("./meta/graph.server", async (original) => ({
  ...(await original<typeof import("./meta/graph.server")>()),
  graphPost: post,
  graphGet: get,
}));
vi.mock("./reply.server", () => ({
  decideEngageReply: decide,
  brandDomainFor: async () => "brand.com",
}));

import { GraphError } from "./meta/graph.server";
import { runAutoReply } from "./auto-reply.server";
import { deliverReply, dismissEngageComment } from "./service.server";

const WS = "ws";
const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const comment = () => fake.tables.engage_comments[0];
const send = (text: string, userId: string | null = "user") =>
  deliverReply({ workspaceId: WS, commentId: "c1", text, userId, brandDomain: "brand.com" });

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(fake.tables)) delete fake.tables[k];
  fake.tables.engage_settings = [
    { workspace_id: WS, auto_reply: true, auto_reply_since: ago(600), guidelines: "" },
  ];
  fake.tables.meta_pages = [
    { id: "p1", workspace_id: WS, page_id: "9", page_name: "B", login: "facebook" },
  ];
  fake.tables.meta_page_tokens = [{ workspace_id: WS, page_row_id: "p1", page_token_enc: "x" }];
  fake.tables.engage_comments = [
    {
      id: "c1",
      workspace_id: WS,
      kind: "comment",
      page_row_id: "p1",
      platform: "facebook",
      external_id: "77",
      post_id: "1",
      body: "Love it",
      commented_at: ago(5),
      status: "new",
      draft: null,
      drafted_at: null,
      reply_text: null,
      rule_id: null,
      rules_checked: true,
      mox_checked: false,
      mox_state: "none",
      mox_note: null,
      updated_at: ago(5),
    },
  ];
  decide.mockResolvedValue({
    decision: { action: "reply", reply: "Thank you!", question: null, why: null },
    finished: { text: "Thank you!", removed: 0, foreignLinks: 0 },
    brandDomain: "brand.com",
  });
  post.mockResolvedValue({ id: "r1" });
  get.mockResolvedValue({ data: [] });
});

describe("a reply Meta doesn't take", () => {
  it("is decided once, then waits for a person with its words", async () => {
    post.mockRejectedValue(new GraphError("The comment was deleted.", "other", 400));
    await runAutoReply(WS);
    await runAutoReply(WS);
    expect(decide).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(1);
    expect(comment()).toMatchObject({
      status: "drafted",
      draft: "Thank you!",
      mox_state: "needs_person",
      mox_note: "The comment was deleted.",
      reply_text: null,
    });
  });

  it("tries the same words three times at most when Meta is busy, with one decision", async () => {
    post.mockRejectedValue(new GraphError("Too many calls.", "limit", 429));
    await runAutoReply(WS);
    await runAutoReply(WS);
    expect(post).toHaveBeenCalledTimes(1); // still resting
    for (let i = 0; i < 5; i++) {
      comment().drafted_at = ago(20);
      await runAutoReply(WS);
    }
    expect(decide).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(3);
    expect(comment()).toMatchObject({ status: "drafted", mox_state: "needs_person" });
  });

  it("goes out on a later try without a new decision", async () => {
    post.mockRejectedValueOnce(new GraphError("Too many calls.", "limit", 429));
    await runAutoReply(WS);
    comment().drafted_at = ago(20);
    await runAutoReply(WS);
    expect(decide).toHaveBeenCalledTimes(1);
    expect(comment()).toMatchObject({
      status: "replied",
      reply_text: "Thank you!",
      mox_state: "replied",
    });
  });

  it("still decides again when it was the model that failed", async () => {
    decide.mockRejectedValueOnce(new Error("AI is down"));
    await runAutoReply(WS);
    await runAutoReply(WS);
    expect(decide).toHaveBeenCalledTimes(2);
    expect(comment().status).toBe("replied");
  });

  it("never tries an unconfirmed send again by itself", async () => {
    post.mockRejectedValue(new GraphError("No answer.", "unknown", 0));
    await runAutoReply(WS);
    comment().drafted_at = ago(20);
    await runAutoReply(WS);
    expect(post).toHaveBeenCalledTimes(1);
    expect(comment()).toMatchObject({ status: "unknown", mox_state: "needs_person" });
  });
});

describe("a comment never stays in sending", () => {
  it("is not claimed when the Page's token can't be read", async () => {
    fake.tables.meta_page_tokens = [];
    await expect(send("Hi there")).rejects.toMatchObject({ status: 409 });
    expect(comment().status).toBe("new");
    expect(post).not.toHaveBeenCalled();
  });

  it("refuses while a send is really under way", async () => {
    Object.assign(comment(), { status: "sending", updated_at: ago(1) });
    await expect(send("Hi there")).rejects.toMatchObject({ status: 409 });
    expect(post).not.toHaveBeenCalled();
  });

  it("looks for a cut-off send first, even when the new words differ", async () => {
    Object.assign(comment(), {
      status: "sending",
      updated_at: ago(30),
      reply_text: "Thank you!",
    });
    get.mockResolvedValue({ data: [{ id: "r0", message: "Thank you!", from: { id: "9" } }] });
    expect(await send("Thanks a lot, friend")).toEqual({ status: "replied" });
    expect(post).not.toHaveBeenCalled();
    expect(comment()).toMatchObject({ reply_text: "Thank you!", reply_external_id: "r0" });
  });

  it("sends once when the cut-off reply isn't on Meta", async () => {
    Object.assign(comment(), {
      status: "sending",
      updated_at: ago(30),
      reply_text: "Thank you!",
    });
    await send("Thanks a lot, friend");
    expect(post).toHaveBeenCalledTimes(1);
    expect(comment()).toMatchObject({ status: "replied", reply_text: "Thanks a lot, friend" });
  });

  it("keeps the first words when the look itself fails", async () => {
    Object.assign(comment(), { status: "unknown", reply_text: "Thank you!" });
    get.mockRejectedValue(new GraphError("Busy.", "limit", 429));
    await expect(send("Other words")).rejects.toMatchObject({ status: 429 });
    expect(post).not.toHaveBeenCalled();
    expect(comment()).toMatchObject({ status: "unknown", reply_text: "Thank you!" });
  });

  it("can be dismissed once it is stale", async () => {
    Object.assign(comment(), { status: "sending", updated_at: ago(30) });
    await dismissEngageComment(WS, "c1");
    expect(comment().status).toBe("dismissed");
  });
});
