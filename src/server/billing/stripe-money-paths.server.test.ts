// Launch audit: trial-per-card guard, refused trials and monthly/yearly switches.
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADDONS, CREDIT_PACKS, PAUSE, PLANS, VIDEO_PACKS } from "@/lib/billing/catalog";

type Query = { table: string; op: string; filters: Record<string, unknown> };

const m = vi.hoisted(() => ({
  db: vi.fn(),
  account: vi.fn(),
  planWindow: vi.fn(),
  planUpgrade: vi.fn(),
  redeem: vi.fn(),
  sub: vi.fn(),
  cancel: vi.fn(),
  method: vi.fn(),
  invoice: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("stripe", () => ({
  default: class StripeMock {
    subscriptions = { retrieve: m.sub, cancel: m.cancel };
    paymentMethods = { retrieve: m.method };
    invoices = { retrieve: m.invoice };
    customers = { retrieve: async () => ({ id: "cus_1" }) };
    checkout = { sessions: { create: m.createSession } };
    webhooks = { generateTestHeaderString: () => "sig" };
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const query: Query = { table, op: "select", filters: {} };
      const result = async () => ({ data: m.db(query) ?? null, error: null });
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "is", "lt", "lte", "order", "limit", "not"])
        chain[name] = () => chain;
      for (const name of ["insert", "update", "upsert"])
        chain[name] = () => {
          query.op = name;
          return chain;
        };
      for (const name of ["eq", "in"])
        chain[name] = (key: string, value: unknown) => {
          query.filters[key] = value;
          return chain;
        };
      chain.single = result;
      chain.maybeSingle = result;
      chain.then = (ok: never, fail: never) => result().then(ok, fail);
      return chain;
    },
  },
}));
vi.mock("./accounts.server", () => ({
  accountForUser: m.account,
  invalidateBillingAccount: vi.fn(),
}));
vi.mock("./grants.server", () => ({
  nextMonthlyWindow: () => "2026-12-01T00:00:00.000Z",
  grantPlanWindow: m.planWindow,
  grantPlanUpgrade: m.planUpgrade,
  grantAddonWindow: vi.fn(),
  grantAddonUpgrade: vi.fn(),
}));
vi.mock("./meters.server", () => ({ grantMeter: vi.fn(), clawbackMeter: vi.fn() }));
vi.mock("./capacity.server", () => ({ reconcileBillingCapacity: vi.fn() }));
vi.mock("./promo.server", () => ({
  promoById: async () => ({ id: "promo_1", code: "MOX1", credits: 10 }),
  promoOfferFor: async () => ({ id: "promo_1", code: "MOX1", days: 1, credits: 10 }),
  redeemPromo: m.redeem,
  markRedemption: vi.fn(),
}));

import { createAccountCheckout, replayFailedBillingEvents } from "./stripe-account.server";

const START = Date.UTC(2026, 10, 1) / 1000;
let account: Record<string, unknown>;
let priceKey: { catalog_key: string; interval: string };
let eventUpdates = 0;

const subscription = (status: string, metadata: Record<string, string> = {}) => ({
  id: "sub_1",
  customer: "cus_1",
  status,
  metadata,
  default_payment_method: "pm_1",
  latest_invoice: "in_1",
  schedule: null,
  cancel_at: null,
  trial_end: START + 86_400,
  items: {
    data: [
      {
        id: "si_1",
        quantity: 1,
        price: { id: "price_plan" },
        current_period_start: START,
        current_period_end: START + 86_400 * 30,
      },
    ],
  },
});

function priceAmount(key: string, interval: string): number {
  if (key === "pause") return PAUSE.usdPerMonth * 100;
  if (key in PLANS) {
    const plan = PLANS[key as "starter"];
    return Math.round((interval === "year" ? plan.priceAnnualUsd : plan.priceMonthlyUsd) * 100);
  }
  const addon = ADDONS[key as keyof typeof ADDONS];
  if (addon) return addon.usdPerMonth * (interval === "year" ? 1200 : 100);
  return [...CREDIT_PACKS, ...VIDEO_PACKS].find((pack) => pack.key === key)!.usd * 100;
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.STRIPE_SECRET_KEY = "sk_test_money";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_money";
  eventUpdates = 0;
  account = {
    id: "acct_1",
    owner_user_id: "user_1",
    provider: "stripe",
    provider_customer_id: "cus_1",
    provider_subscription_id: "sub_1",
    plan_id: "starter",
    billing_interval: "month",
    current_period_start: "2026-10-20T00:00:00.000Z",
    next_grant_at: "2026-11-20T00:00:00.000Z",
  };
  priceKey = { catalog_key: "starter", interval: "year" };
  m.account.mockImplementation(async () => account);
  m.db.mockImplementation((q: Query) => {
    if (q.table === "billing_events") {
      if (q.op === "update") {
        eventUpdates++;
        return null;
      }
      return [
        {
          id: "evt_1",
          payload: {
            id: "evt_1",
            livemode: false,
            type: "customer.subscription.updated",
            data: { object: { id: "sub_1" } },
          },
        },
      ];
    }
    if (q.table === "billing_accounts") return account;
    if (q.table === "billing_subscription_items") return [];
    if (q.table === "checkout_intents") return q.op === "insert" ? { id: "intent_1" } : null;
    if (q.table === "billing_provider_health")
      return {
        webhook_verified_at: "2026-11-01",
        credential_fingerprint: createHash("sha256")
          .update("sk_test_money:whsec_money")
          .digest("hex"),
      };
    if (q.table === "billing_price_map") {
      if (q.filters.provider_price_id) return [{ provider_price_id: "price_plan", ...priceKey }];
      const key = String(q.filters.catalog_key);
      return {
        provider_price_id: "price_x",
        amount_cents: priceAmount(key, String(q.filters.interval)),
      };
    }
    return null;
  });
  m.invoice.mockResolvedValue({
    id: "in_1",
    status: "paid",
    amount_paid: 0,
    currency: "usd",
    customer: "cus_1",
    billing_reason: "subscription_update",
    parent: { subscription_details: { subscription: "sub_1" } },
  });
  m.sub.mockResolvedValue(subscription("active"));
  m.method.mockResolvedValue({ card: { fingerprint: "fp_1" } });
});

describe("monthly to yearly", () => {
  it("grants the new period's first month", async () => {
    await expect(replayFailedBillingEvents()).resolves.toMatchObject({ replayed: 1 });
    expect(m.planWindow).toHaveBeenCalledWith(
      expect.objectContaining({ plan: "starter", windowStart: "2026-11-01T00:00:00.000Z" }),
    );
    expect(m.planUpgrade).not.toHaveBeenCalled();
  });

  it("still prorates an upgrade inside the same period", async () => {
    priceKey = { catalog_key: "growth", interval: "month" };
    await replayFailedBillingEvents();
    expect(m.planUpgrade).toHaveBeenCalledWith(
      expect.objectContaining({ from: "starter", to: "growth" }),
    );
    expect(m.planWindow).not.toHaveBeenCalled();
  });
});

describe("trial codes", () => {
  beforeEach(() => {
    priceKey = { catalog_key: "starter", interval: "month" };
    m.sub.mockResolvedValue(subscription("trialing", { mellox_promo_code_id: "promo_1" }));
  });

  it("does not claim a trial when the card could not be read", async () => {
    m.method.mockRejectedValue(new Error("stripe down"));
    await expect(replayFailedBillingEvents()).resolves.toMatchObject({ failed: 1 });
    expect(m.redeem).not.toHaveBeenCalled();
  });

  it("keeps the event for replay when a refused trial could not be cancelled", async () => {
    m.redeem.mockResolvedValue(null);
    m.cancel.mockRejectedValue(new Error("stripe down"));
    await expect(replayFailedBillingEvents()).resolves.toMatchObject({ failed: 1 });
    // Only the error note: never marked processed.
    expect(eventUpdates).toBe(1);
  });

  it.each(["elements", "hosted"] as const)("takes cards only (%s)", async (ui) => {
    account = { ...account, provider_subscription_id: null };
    m.createSession.mockResolvedValue({
      id: "cs_1",
      ui_mode: ui,
      url: "https://stripe.test",
      client_secret: "secret",
    });
    await createAccountCheckout({
      userId: "user_1",
      email: null,
      kind: "plan",
      key: "starter",
      quantity: 1,
      interval: "month",
      promoCode: "MOX1",
      ui,
    });
    expect(m.createSession.mock.calls[0][0].payment_method_types).toEqual(["card"]);
  });
});
