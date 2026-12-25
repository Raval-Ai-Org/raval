import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({
  links: {} as Record<string, Record<string, unknown>>,
  events: {} as Record<string, Record<string, unknown>>,
  linkError: null as unknown,
  insert: { data: null, error: null } as { data: unknown; error: unknown },
  updates: [] as { table: string; value: unknown }[],
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const where: Record<string, unknown> = {};
      let op = "select";
      const answer = () => {
        if (op === "insert") return db.insert;
        if (table === "billing_async_links")
          return { data: db.links[String(where.ref_id)] ?? null, error: db.linkError };
        if (table === "geo_agent_events")
          return { data: db.events[String(where.run_id)] ?? null, error: null };
        return { data: null, error: null, count: 0 };
      };
      const chain: Record<string, unknown> = {
        eq: (k: string, v: unknown) => ((where[k] = v), chain),
        insert: () => ((op = "insert"), chain),
        update: (value: unknown) => {
          op = "update";
          db.updates.push({ table, value });
          return chain;
        },
        maybeSingle: async () => answer(),
        single: async () => answer(),
        then: (ok: (v: unknown) => unknown) => Promise.resolve(answer()).then(ok),
      };
      for (const name of ["select", "order", "limit", "gte"]) chain[name] = () => chain;
      return chain;
    },
  },
}));
const runner = vi.hoisted(() => ({
  RUN_COLS: "*",
  kickAgentRun: vi.fn(),
  cancelRunNow: vi.fn(),
  logAgentEvent: vi.fn(),
  transition: vi.fn(),
}));
vi.mock("./runner.server", () => runner);
vi.mock("./flags", () => ({ geoAgentEnabled: () => true, geoAgentModelConfigured: () => true }));
vi.mock("@/server/audit.server", () => ({ recordAudit: vi.fn() }));
vi.mock("../fixes/service.server", async () => {
  const { HttpError } = await import("@/server/http-error");
  return {
    FixWorkflowError: class extends HttpError {
      constructor(message: string, status = 400) {
        super(status, message);
      }
    },
    assertSourceOwnsHost: vi.fn(),
    discardProposal: vi.fn(),
    loadConnectors: vi.fn(),
    loadSourceWithConnection: async () => ({ source: { id: "s" }, connection: { id: "c" } }),
    normHost: (h: string) => h,
  };
});
vi.mock("@/server/sites/resolve.server", () => ({
  resolveSite: async () => ({ binding: { provider: "wordpress", verified: true } }),
}));
const settle = vi.hoisted(() => vi.fn());
vi.mock("@/server/billing/async-charges.server", () => ({ settleAsyncCharge: settle }));

import { retryAgentRun } from "./service.server";

const run = (patch: Row = {}): Row => ({
  id: "run-1",
  workspace_id: "w",
  source_id: "s",
  provider: "github",
  status: "cancelled",
  site_host: "example.com",
  inputs: {},
  files_inspected: [],
  ...patch,
});
/** The caller's own client: the run it retries, and empty lists for the view. */
function ctx(row: Row) {
  const read = (table: string) => {
    const chain: Record<string, unknown> = {
      maybeSingle: async () => ({ data: table === "geo_agent_runs" ? row : null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok),
    };
    for (const name of ["select", "eq", "gt", "order", "limit", "in"]) chain[name] = () => chain;
    return chain;
  };
  return {
    supabase: { from: read },
    userId: "u",
    workspaceId: "w",
    role: "editor",
    canPropose: true,
    canManage: false,
  } as never;
}
const charge = { link: vi.fn(), release: vi.fn() };
const billing = vi.fn();
const retry = (row = run()) =>
  retryAgentRun(ctx(row), { runId: "run-1", fromStage: "investigate", billing });
const link = (patch: Row = {}) => ({
  mode: "on",
  settled_at: "2026-12-24T00:00:00Z",
  captured: 0,
  ...patch,
});

beforeEach(() => {
  vi.resetAllMocks();
  charge.link.mockResolvedValue(undefined);
  charge.release.mockResolvedValue(undefined);
  billing.mockResolvedValue(charge);
  settle.mockResolvedValue(undefined);
  db.links = {};
  db.events = {};
  db.linkError = null;
  db.updates = [];
  db.insert = { data: run({ id: "run-2", status: "queued" }), error: null };
});

describe("retrying a GEO Engineer run", () => {
  it("charges a retry whose first hold was returned, before the worker starts", async () => {
    db.links["run-1"] = link();
    await retry();
    expect(billing).toHaveBeenCalledOnce();
    expect(charge.link).toHaveBeenCalledWith("geo_agent_run", "run-2");
    expect(charge.link.mock.invocationCallOrder[0]).toBeLessThan(
      runner.kickAgentRun.mock.invocationCallOrder[0],
    );
  });

  it("keeps the retry of a run that was already charged free", async () => {
    db.links["run-1"] = link({ captured: 300 });
    await retry(run({ status: "not_verified" }));
    expect(billing).not.toHaveBeenCalled();
    expect(runner.kickAgentRun).toHaveBeenCalledWith("run-2");
  });

  it("follows a free retry back to the run that was charged", async () => {
    db.events["run-1"] = { detail: { previousRunId: "run-0" } };
    db.links["run-0"] = link({ captured: 300 });
    await retry();
    expect(billing).not.toHaveBeenCalled();
  });

  it("charges when the run before was refunded, and when no charge is known", async () => {
    db.events["run-1"] = { detail: { previousRunId: "run-0" } };
    db.links["run-0"] = link();
    await retry();
    db.links = {};
    db.events = {};
    await retry();
    expect(billing).toHaveBeenCalledTimes(2);
  });

  it("settles an open first hold before taking another", async () => {
    db.links["run-1"] = link({ settled_at: null });
    settle.mockImplementation(async () => {
      db.links["run-1"] = link();
    });
    await retry();
    expect(settle).toHaveBeenCalledWith("geo_agent_run", "run-1");
    expect(billing).toHaveBeenCalledOnce();
  });

  it("starts nothing while the first charge is unknown", async () => {
    db.links["run-1"] = link({ settled_at: null });
    settle.mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(retry()).rejects.toMatchObject({ status: 503 });
    db.linkError = { code: "08006" };
    await expect(retry()).rejects.toMatchObject({ status: 503 });
    expect(billing).not.toHaveBeenCalled();
    expect(runner.kickAgentRun).not.toHaveBeenCalled();
  });

  it("returns the hold when the new run can't be created", async () => {
    db.insert = { data: null, error: { code: "23505" } };
    await expect(retry()).rejects.toMatchObject({ status: 409 });
    expect(charge.release).toHaveBeenCalledOnce();
    expect(charge.link).not.toHaveBeenCalled();
  });

  it("cancels the new run when its hold can't be linked", async () => {
    charge.link.mockRejectedValue(new Error("Nothing was charged."));
    await expect(retry()).rejects.toThrow("Nothing was charged.");
    expect(runner.cancelRunNow).toHaveBeenCalledWith(expect.objectContaining({ id: "run-2" }), "u");
    expect(runner.kickAgentRun).not.toHaveBeenCalled();
  });

  it("takes no hold for a WordPress run, which is charged when applied", async () => {
    await retry(run({ source_id: null, provider: "wordpress" }));
    expect(billing).not.toHaveBeenCalled();
    expect(runner.kickAgentRun).toHaveBeenCalledWith("run-2");
  });

  it("stops on a refused charge without creating a run", async () => {
    billing.mockRejectedValue(Object.assign(new Error("upgrade"), { status: 402 }));
    await expect(retry()).rejects.toMatchObject({ status: 402 });
    expect(runner.kickAgentRun).not.toHaveBeenCalled();
  });
});
