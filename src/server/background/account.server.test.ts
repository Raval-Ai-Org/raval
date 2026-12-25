import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  rows: {} as Record<string, string | null>,
  filters: [] as string[],
  brands: 1,
  enforcement: "on",
  autopilot: true,
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const from = (table: string) => {
    const at = state.rows[table] ?? null;
    const query: Record<string, unknown> = {};
    for (const step of ["select", "eq", "not", "order"])
      query[step] = (...args: unknown[]) => {
        state.filters.push([table, step, ...args.map(String)].join(" "));
        return query;
      };
    query.limit = async () => ({ data: at ? [{ created_at: at }] : [], error: null });
    query.maybeSingle = async () => ({ data: at ? { created_at: at } : null, error: null });
    return query;
  };
  const getUserById = async () => ({
    data: { user: { last_sign_in_at: state.rows.sign_in ?? null } },
  });
  return { supabaseAdmin: { from, auth: { admin: { getUserById } } } };
});
vi.mock("@/server/billing/accounts.server", () => ({
  accountForWorkspace: async () => ({ account: { owner_user_id: "owner" } }),
}));
vi.mock("@/server/billing/entitlements.server", () => ({
  getEntitlements: async () => ({
    entitledPlan: "agency",
    frozen: false,
    status: "active",
    enforcement: state.enforcement,
    features: { autopilot: { allowed: state.autopilot } },
    limits: { marketBrainWeeklyBrands: 10, competitorSweepsPerWeek: 2, competitors: 10 },
    usage: { activeBrands: state.brands },
  }),
}));

import { DAY_MS, marketBrainGate } from "@/lib/background/gate";
import { autopilotPlanEnded, loadBackgroundAccount } from "./account.server";

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();
let n = 0;
// A new id each time: the account is cached per workspace.
const runs = async () => marketBrainGate(await loadBackgroundAccount(`workspace-${++n}`)).run;

beforeEach(() => {
  state.rows = { workspaces: daysAgo(200), sign_in: daysAgo(1) };
  state.filters = [];
  state.brands = 1;
  state.enforcement = "on";
  state.autopilot = true;
});

describe("which workspaces count as used", () => {
  it("keeps an account's only workspace active on the owner's sign-in", async () => {
    expect(await runs()).toBe(true);
  });

  it("doesn't let that sign-in keep every brand of a larger account active", async () => {
    state.brands = 6;
    expect(await runs()).toBe(false);
  });

  it.each(["ai_usage_events", "studio_jobs", "content_items", "autopilot_events"])(
    "counts a person's recent row in %s",
    async (table) => {
      state.brands = 6;
      state.rows[table] = daysAgo(3);
      expect(await runs()).toBe(true);
      state.rows[table] = daysAgo(20);
      expect(await runs()).toBe(false);
    },
  );

  it("treats a brand created in the last 14 days as active", async () => {
    state.brands = 6;
    state.rows.workspaces = daysAgo(13);
    expect(await runs()).toBe(true);
  });

  it("never counts Autopilot's own work as a person", async () => {
    await runs();
    expect(state.filters).toContain("studio_jobs not idempotency_key like autopilot:%");
    expect(state.filters).toContain("content_items not created_by is null");
    expect(state.filters).toContain("autopilot_events eq actor user");
  });
});

describe("autopilotPlanEnded", () => {
  it("follows what billing would answer, and only where billing is enforced", async () => {
    expect(await autopilotPlanEnded("w")).toBe(false);
    state.autopilot = false;
    expect(await autopilotPlanEnded("w")).toBe(true);
    state.enforcement = "shadow";
    expect(await autopilotPlanEnded("w")).toBe(false);
  });
});
