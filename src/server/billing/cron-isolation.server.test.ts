import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@/server/http-error";

// One bad account or job must not stop the others (billing cron).
const db = vi.hoisted(() => ({
  reply: (_table: string, _op: string): { data?: unknown; error?: unknown } => ({}),
  writes: [] as { table: string; op: string; value: unknown }[],
}));
vi.mock("@/integrations/supabase/client.server", () => {
  const from = (table: string) => {
    let op = "select";
    const chain: unknown = new Proxy(
      {},
      {
        get(_t, name) {
          if (name === "then") {
            const out = { data: null, error: null, ...db.reply(table, op) };
            return (ok: (v: unknown) => unknown) => Promise.resolve(out).then(ok);
          }
          return (value: unknown) => {
            if (name === "update" || name === "insert") {
              op = String(name);
              db.writes.push({ table, op, value });
            }
            return chain;
          };
        },
      },
    );
    return chain;
  };
  return { supabaseAdmin: { from } };
});
const meters = vi.hoisted(() => ({
  grantMeter: vi.fn(),
  rolloverMeter: vi.fn(),
  clawbackMeter: vi.fn(),
  captureMeter: vi.fn(),
  releaseMeter: vi.fn(),
}));
vi.mock("./meters.server", () => meters);
vi.mock("./accounts.server", () => ({ invalidateBillingAccount: vi.fn() }));
vi.mock("./entitlements.server", () => ({ entitledPlanFor: () => "starter" }));
vi.mock("./notify.server", () => ({ checkLowBalanceSoon: vi.fn() }));
vi.mock("./creation.server", () => ({ settleCaptionEdit: vi.fn() }));
const runner = vi.hoisted(() => ({ getJobRow: vi.fn(), advanceStudioJob: vi.fn() }));
vi.mock("@/server/studio/runner.server", () => runner);

import { issueDueGrants } from "./grants.server";
import { recoverStaleStudioJobs, settleStudioBilling } from "./studio-async.server";
import type { StudioJob } from "@/lib/studio/jobs";

let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  db.writes = [];
  db.reply = () => ({});
  meters.grantMeter.mockResolvedValue({ ok: true });
  meters.rolloverMeter.mockResolvedValue({ ok: true });
  meters.captureMeter.mockResolvedValue({ ok: true });
  meters.releaseMeter.mockResolvedValue({ ok: true });
  log = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => log.mockRestore());

describe("issueDueGrants", () => {
  const account = (id: string) => ({
    id,
    next_grant_at: "2026-12-01T00:00:00Z",
    grant_anchor: "2026-11-01T00:00:00Z",
    comped_plan_id: "starter",
    comped_until: "2027-06-01T00:00:00Z",
  });

  it("grants the second account when the first one fails, and counts the failure", async () => {
    db.reply = (table, op) =>
      table === "billing_accounts" && op === "select"
        ? { data: [account("bad"), account("ok")] }
        : {};
    meters.rolloverMeter.mockImplementation(async (a: { accountId: string }) => {
      if (a.accountId === "bad") throw new HttpError(503, "down");
      return { ok: true };
    });
    const out = await issueDueGrants(new Date("2026-12-01T01:00:00Z"));
    expect(out).toMatchObject({ accounts: 1, failed: 1 });
    expect(out.grants).toBeGreaterThan(0);
    for (const [call] of meters.grantMeter.mock.calls) expect(call.accountId).toBe("ok");
    // The failed account keeps its due date: only the good one moved on.
    expect(db.writes.filter((w) => w.table === "billing_accounts")).toHaveLength(1);
    expect(log).toHaveBeenCalledWith(expect.any(String), "bad", expect.any(HttpError));
  });
});

describe("recoverStaleStudioJobs", () => {
  it("recovers the second job when the first one throws", async () => {
    const old = new Date(Date.now() - 24 * 3_600_000).toISOString();
    const stale = (id: string) => ({
      id,
      workspace_id: "w",
      status: "running",
      created_at: old,
      stage_at: old,
      provider_tasks: [],
    });
    db.reply = (table) =>
      table === "studio_jobs" ? { data: [stale("bad"), stale("ok")] } : { data: null };
    runner.getJobRow.mockImplementation(async (_a, _w, id) => ({ id }));
    runner.advanceStudioJob.mockImplementation(async (_a, row: { id: string }) => {
      if (row.id === "bad") throw new Error("broken row");
      return { id: row.id, status: "failed" };
    });
    await expect(recoverStaleStudioJobs()).resolves.toEqual({ recovered: 1, failed: 1 });
  });
});

describe("a Studio hold that ended before settlement", () => {
  const job = (status: string) => ({ id: "job-1", status }) as StudioJob;
  const link = {
    job_id: "job-1",
    account_id: "a",
    workspace_id: "w",
    hold_id: "hold-1",
    charge_id: null,
    charge_key: "k",
    action: "image_post",
    meter: "credits",
    amount: 30,
    route: "r",
    mode: "on",
    shadow_decision: "would_charge",
    settled_at: null,
  };
  const withHold = (hold: { data?: unknown; error?: unknown }) => {
    db.reply = (table, op) =>
      table === "billing_studio_jobs" && op === "select"
        ? { data: link }
        : table === "meter_holds"
          ? hold
          : {};
  };
  const closed = () => db.writes.some((w) => w.table === "billing_studio_jobs");
  const refused = new HttpError(409, "Capture exceeds the live hold.");

  it.each(["released", "expired"])("closes the link when the hold is %s", async (state) => {
    withHold({ data: { state } });
    meters.captureMeter.mockRejectedValue(refused);
    await settleStudioBilling(job("succeeded"));
    expect(closed()).toBe(true);
    expect(log).toHaveBeenCalledOnce();
  });

  it("closes a failed job's link too", async () => {
    withHold({ data: { state: "expired" } });
    meters.releaseMeter.mockRejectedValue(refused);
    await settleStudioBilling(job("failed"));
    expect(closed()).toBe(true);
  });

  it.each([
    ["is still held", { data: { state: "held" } }],
    ["can't be read", { error: { code: "08006" } }],
  ])("leaves the link open when the hold %s", async (_name, hold) => {
    withHold(hold);
    meters.captureMeter.mockRejectedValue(refused);
    await expect(settleStudioBilling(job("succeeded"))).rejects.toBe(refused);
    expect(closed()).toBe(false);
  });

  it("leaves the link open on a 503", async () => {
    withHold({ data: { state: "released" } });
    meters.captureMeter.mockRejectedValue(new HttpError(503, "down"));
    await expect(settleStudioBilling(job("succeeded"))).rejects.toThrow("down");
    expect(closed()).toBe(false);
  });
});
