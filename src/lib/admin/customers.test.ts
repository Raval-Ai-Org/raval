import { describe, expect, it } from "vitest";
import { cr } from "@/lib/billing/catalog";
import {
  CUSTOMER_CSV_HEADER,
  CUSTOMER_VIEW_IDS,
  customerCsvRow,
  filterCustomers,
} from "./customers";
import type { AdminPulseCustomer } from "./types";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString();

const person = (over: Partial<AdminPulseCustomer>): AdminPulseCustomer => ({
  userId: "u1",
  name: "Ayesha Khan",
  email: "ayesha@example.com",
  joinedAt: daysAgo(30),
  planId: "starter",
  planLabel: "Starter",
  status: "active",
  creditsLeft: cr(100),
  creditsAllowance: cr(150),
  workspaces: 1,
  activeMinutes7d: 12,
  activeMinutes14d: 20,
  actions7d: 5,
  pieces7d: 2,
  errors7d: 0,
  lastActiveAt: daysAgo(1),
  lastDoing: "Making a post",
  topActivities: [],
  emailConfirmed: true,
  suspended: false,
  ...over,
});

const people = [
  person({}),
  person({ userId: "u2", name: "Bilal", email: "b@x.com", creditsLeft: cr(3), errors7d: 2 }),
  person({
    userId: "u3",
    name: null,
    email: "quiet@x.com",
    planId: "free",
    status: "none",
    lastActiveAt: null,
    emailConfirmed: false,
  }),
  person({ userId: "u4", planId: "growth", lastActiveAt: daysAgo(9), suspended: true }),
];
const ids = (filter: Parameters<typeof filterCustomers>[1]) =>
  filterCustomers(people, filter, NOW).map((c) => c.userId);

describe("filterCustomers", () => {
  it("shows each view the people it names", () => {
    const found = Object.fromEntries(CUSTOMER_VIEW_IDS.map((view) => [view, ids({ view })]));
    expect(found).toEqual({
      all: ["u1", "u2", "u3", "u4"],
      paying: ["u1", "u2", "u4"],
      active: ["u1", "u2"],
      low: ["u2"],
      quiet: ["u4"],
      errors: ["u2"],
      unconfirmed: ["u3"],
      suspended: ["u4"],
    });
  });

  it("narrows by plan and by name, email or exact id together", () => {
    expect(ids({ plan: "starter" })).toEqual(["u1", "u2"]);
    expect(ids({ search: "BILAL" })).toEqual(["u2"]);
    expect(ids({ search: "u4" })).toEqual(["u4"]);
    expect(ids({ plan: "growth", search: "bilal" })).toEqual([]);
  });
});

describe("customerCsvRow", () => {
  it("fills every column and shows credits, not ledger units", () => {
    const row = customerCsvRow(people[1]);
    expect(row).toHaveLength(CUSTOMER_CSV_HEADER.length);
    expect(row[CUSTOMER_CSV_HEADER.indexOf("Credits left")]).toBe(3);
    expect(row[CUSTOMER_CSV_HEADER.indexOf("Monthly credits")]).toBe(150);
  });
});
