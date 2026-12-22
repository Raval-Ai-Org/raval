// Sample data for the Growth page, a customer's activity and the billing desk in
// /admin-lab. Development only; typed against the real shapes where they exist.

import type { AdminGrowth, AdminUserActivity } from "@/lib/admin/types";
import { cr } from "@/lib/billing/catalog";
import { maskEmail } from "@/lib/admin/permissions";

const DAY = 86_400_000;
const dayAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);
const at = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
/** A steady wave, so the charts look alive and never change between renders. */
const wave = (i: number, base: number, swing: number) =>
  Math.max(0, Math.round(base + swing * Math.sin(i * 0.9) + (i % 5) * (swing / 4)));

export function labGrowth(days: number): AdminGrowth {
  const byDay = Array.from({ length: days }, (_, i) => ({
    day: dayAgo(days - 1 - i),
    signups: wave(i, 6, 4),
    active: wave(i, 42, 12),
    pieces: wave(i, 90, 34),
    published: wave(i, 24, 10),
  }));
  const sum = (key: "signups" | "pieces" | "published") =>
    byDay.reduce((total, day) => total + day[key], 0);
  const signups = sum("signups");
  const of = (part: number) => Math.round(signups * part);
  return {
    generatedAt: at(0),
    days,
    totals: {
      signups: { now: signups, before: Math.round(signups * 0.8) },
      active: { now: 214, before: 231 },
      pieces: { now: sum("pieces"), before: Math.round(sum("pieces") * 0.9) },
      published: { now: sum("published"), before: sum("published") },
      newPaying: { now: of(0.11), before: of(0.08) },
    },
    byDay,
    funnel: {
      signed_up: signups,
      workspace: of(0.92),
      brand: of(0.81),
      piece: of(0.46),
      social: of(0.38),
      published: of(0.27),
      paying: of(0.11),
    },
    firstPieceHours: 3.4,
    setup: {
      workspaces: of(0.9),
      onboarded: of(0.74),
      brand: of(0.8),
      products: of(0.5),
      goal: of(0.66),
      strategy: of(0.31),
      social: of(0.36),
      piece: of(0.44),
      published: of(0.25),
      autopilot: of(0.19),
      campaign: of(0.07),
    },
    afterSetup: {
      ready: of(0.74),
      didSomething: of(0.61),
      weekOld: of(0.55),
      cameBack: of(0.24),
      areas: [
        { area: "posts", workspaces: of(0.52), actions: 2140 },
        { area: "chat", workspaces: of(0.41), actions: 980 },
        { area: "brand", workspaces: of(0.22), actions: 160 },
        { area: "autopilot", workspaces: of(0.18), actions: 410 },
        { area: "video", workspaces: of(0.09), actions: 77 },
        { area: "visibility", workspaces: of(0.08), actions: 64 },
      ],
    },
    retention: Array.from({ length: 8 }, (_, i) => {
      const people = 34 + ((i * 7) % 15);
      return {
        week: dayAgo((7 - i) * 7 + 2),
        people,
        active: Array.from({ length: Math.max(1, 7 - i) }, (_, week) =>
          Math.round(people * Math.max(0.14, 0.72 / (1 + week * 0.55))),
        ),
      };
    }),
    sources: [
      { source: "google", people: of(0.34) },
      { source: "social", people: of(0.27) },
      { source: "friend", people: of(0.16) },
      { source: "ai", people: of(0.09) },
      { source: "unknown", people: of(0.14) },
    ],
  };
}

export function labUserActivity(pii: boolean): AdminUserActivity {
  const W = "20000001-0000-4000-8000-000000000001";
  const event = (kind: string, hours: number, detail: string | null, own = false) => ({
    kind,
    at: at(hours),
    detail: own && !pii ? null : detail,
    workspaceId: W,
    workspace: "Brightpath Bakery",
  });
  return {
    generatedAt: at(0),
    days: 30,
    byDay: Array.from({ length: 30 }, (_, i) => ({
      day: dayAgo(29 - i),
      actions: i % 6 === 5 ? 0 : wave(i, 9, 6),
      pieces: i % 3 === 0 ? 1 : 0,
      errors: i === 24 ? 2 : 0,
    })),
    areas: [
      { area: "posts", actions: 121 },
      { area: "chat", actions: 64 },
      { area: "campaigns", actions: 18 },
      { area: "visibility", actions: 9 },
    ],
    timeline: [
      event("piece_made", 2, "Sourdough Saturday carousel", true),
      event("published", 9, "Meet our baker, Tomás", true),
      event("piece_failed", 30, "Oven tour video", true),
      event("campaign_started", 52, "Winter menu launch", true),
      event("social_connected", 24 * 9, "instagram"),
      event("payment", 24 * 11, "growth"),
      event("strategy_confirmed", 24 * 12, null),
      event("setup_finished", 24 * 13, null),
      event("workspace_created", 24 * 13 + 1, null),
      { ...event("signed_up", 24 * 13 + 1.2, null), workspaceId: null, workspace: null },
    ],
    workspaces: [
      {
        id: W,
        name: "Brightpath Bakery",
        owned: true,
        onboarded: true,
        brand: true,
        products: true,
        goal: true,
        strategy: true,
        social: true,
        piece: true,
        published: true,
      },
      {
        id: "20000002-0000-4000-8000-000000000002",
        name: "Northside Dental",
        owned: false,
        onboarded: true,
        brand: true,
        products: false,
        goal: false,
        strategy: false,
        social: false,
        piece: true,
        published: false,
      },
    ],
  };
}

// ── Billing desk ───────────────────────────────────────────────────────────

const ACCOUNT_ID = "30000001-0000-4000-8000-000000000001";
const email = (pii: boolean, value: string) => (pii ? value : maskEmail(value));

const account = (pii: boolean) => ({
  id: ACCOUNT_ID,
  ownerUserId: "10000001-0000-4000-8000-000000000001",
  email: email(pii, "amelia.hartwell@brightpath-marketing.example"),
  plan: "growth",
  status: "active",
  manualUntil: null,
  interval: "month",
  provider: "stripe",
  brands: 3,
  createdAt: at(24 * 90),
});

export function labBilling(pathname: string, params: URLSearchParams, pii: boolean): unknown {
  switch (pathname) {
    case "/api/admin/billing/requests":
      return {
        requests: [
          {
            id: "r1",
            accountId: ACCOUNT_ID,
            email: email(pii, "k.nakamura@tinyfoundry.example"),
            kind: "plan",
            key: "growth",
            interval: "month",
            priceUsd: 149,
            contact: null,
            note: "Can we pay by bank transfer?",
            status: "pending",
            adminNote: null,
            createdAt: at(5),
            handledAt: null,
          },
        ],
      };
    case "/api/admin/billing/accounts":
      return params.get("id")
        ? {
            account: {
              ...account(pii),
              enforcementOverride: null,
              periodEnd: at(-24 * 12),
              nextGrantAt: at(-24 * 12),
              wallet: {
                credits: { available: cr(318.5), held: cr(5), debt: 0 },
                pro_messages: { available: 140, held: 0, debt: 0 },
                flash_messages: { available: 900, held: 0, debt: 0 },
              },
              brands: [
                {
                  id: "20000001-0000-4000-8000-000000000001",
                  name: "Brightpath Bakery",
                  domain: "brightpathbakery.example",
                  frozen_at: null,
                },
              ],
              ledger: [
                {
                  id: 2,
                  meter: "credits",
                  kind: "capture",
                  delta_available: -cr(5),
                  action: "studio_carousel",
                  reason: null,
                  created_at: at(3),
                },
                {
                  id: 1,
                  meter: "credits",
                  kind: "grant",
                  delta_available: cr(500),
                  action: null,
                  reason: "Monthly credits",
                  created_at: at(24 * 18),
                },
              ],
              grants: [],
              activations: [],
            },
          }
        : { accounts: [account(pii)] };
    default:
      return {
        report: {
          accounts: 612,
          enforcement_on: 0,
          failed_webhooks: 1,
          unprocessed_webhooks: 0,
          frozen_brands: 2,
          debt_accounts: 0,
          expired_holds: 0,
          paid_cents: 482_300,
          refunded_cents: 4_900,
        },
        failedEvents: [
          {
            id: "evt_1",
            type: "invoice.paid",
            error: "No account matched this customer.",
            received_at: at(26),
          },
        ],
      };
  }
}
