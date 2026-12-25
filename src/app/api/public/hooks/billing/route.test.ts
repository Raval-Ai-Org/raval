import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  grants: vi.fn(),
  stripe: vi.fn(),
  capacity: vi.fn(),
  recover: vi.fn(),
  studio: vi.fn(),
  ugc: vi.fn(),
  background: vi.fn(),
  rpc: vi.fn(),
  purge: vi.fn(),
}));
vi.mock("@/server/billing/grants.server", () => ({ issueDueGrants: m.grants }));
vi.mock("@/server/billing/stripe-account.server", () => ({ replayFailedBillingEvents: m.stripe }));
vi.mock("@/server/billing/capacity.server", () => ({
  reconcilePendingBillingCapacity: m.capacity,
}));
vi.mock("@/server/billing/studio-async.server", () => ({
  recoverStaleStudioJobs: m.recover,
  advanceStudioBillingJobs: m.studio,
}));
vi.mock("@/server/billing/ugc-async.server", () => ({ settleTerminalUgcBilling: m.ugc }));
vi.mock("@/server/billing/async-charges.server", () => ({ settleOpenAsyncCharges: m.background }));
vi.mock("@/server/billing/lifecycle.server", () => ({
  notifyEndingComps: async () => 0,
  rewardReferrals: async () => 0,
}));
vi.mock("@/server/billing/creation-cost.server", () => ({ warnCreationCosts: async () => null }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: m.rpc, from: () => ({ delete: () => ({ lt: m.purge }) }) },
}));

import { setHeartbeatSink } from "@/server/cron";
import { POST } from "./route";

const finish = vi.fn(async (..._args: unknown[]) => undefined);
const call = () =>
  POST(
    new Request("http://localhost/api/public/hooks/billing", {
      method: "POST",
      headers: { "x-cron-secret": "test-secret-long-enough" },
    }),
  );
const rpcs = () => m.rpc.mock.calls.map(([name]) => name);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", "test-secret-long-enough");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  setHeartbeatSink({ start: async () => undefined, finish });
  m.grants.mockResolvedValue({ accounts: 1, grants: 3, failed: 0 });
  m.stripe.mockResolvedValue({ replayed: 0 });
  m.capacity.mockResolvedValue({ checked: 0 });
  m.recover.mockResolvedValue({ recovered: 0, failed: 0 });
  m.studio.mockResolvedValue({ checked: 0, settled: 0 });
  m.ugc.mockResolvedValue({ checked: 0, settled: 0 });
  m.background.mockResolvedValue(0);
  m.rpc.mockResolvedValue({ data: 0, error: null });
  m.purge.mockResolvedValue({ error: null });
});
afterEach(() => {
  setHeartbeatSink(null);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("billing hook", () => {
  it("runs every step and reports success", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(rpcs()).toEqual(["meter_expire_due", "meter_release_expired_holds"]);
    expect(finish).toHaveBeenCalledWith("billing", true, expect.any(Number), expect.anything());
  });

  it("keeps going after a failed account, skips expiry, and goes red", async () => {
    m.grants.mockResolvedValue({ accounts: 4, grants: 9, failed: 1 });
    expect((await call()).status).toBe(500);
    expect(m.background).toHaveBeenCalledOnce();
    expect(rpcs()).toEqual(["meter_release_expired_holds"]);
    expect(finish).toHaveBeenCalledWith(
      "billing",
      false,
      expect.any(Number),
      expect.stringContaining("monthly grants for 1 account(s)"),
    );
  });

  it("keeps held credits when a settlement step fails, and still does the rest", async () => {
    m.ugc.mockRejectedValue(new Error("down"));
    expect((await call()).status).toBe(500);
    expect(m.background).toHaveBeenCalledOnce();
    expect(rpcs()).toEqual(["meter_expire_due"]);
    expect(m.purge).toHaveBeenCalledOnce();
  });

  it("still settles and expires when Stripe replay or one stale job fails", async () => {
    m.stripe.mockRejectedValue(new Error("down"));
    m.recover.mockResolvedValue({ recovered: 0, failed: 1 });
    expect((await call()).status).toBe(500);
    expect(rpcs()).toEqual(["meter_expire_due", "meter_release_expired_holds"]);
  });
});
