// customers.ts — which people a view of the Customers page holds, and what a row
// of the exported file says. Pure, and shared by the page and the export route,
// so the file always holds exactly the people the page was showing.

import { UNITS_PER_CREDIT } from "@/lib/billing/catalog";
import type { AdminPulseCustomer } from "./types";

const WEEK_MS = 7 * 86_400_000;

export const CUSTOMER_VIEW_IDS = [
  "all",
  "paying",
  "active",
  "low",
  "quiet",
  "errors",
  "unconfirmed",
  "suspended",
] as const;
export type CustomerView = (typeof CUSTOMER_VIEW_IDS)[number];

const activeWithin = (c: AdminPulseCustomer, now: number) =>
  c.lastActiveAt !== null && now - Date.parse(c.lastActiveAt) <= WEEK_MS;

const onPlan = (c: AdminPulseCustomer) => c.planId !== "free" && c.status !== "none";

export const CUSTOMER_VIEWS: Record<
  CustomerView,
  { label: string; test: (c: AdminPulseCustomer, now: number) => boolean }
> = {
  all: { label: "Everyone", test: () => true },
  paying: { label: "On a plan", test: onPlan },
  active: { label: "Active this week", test: activeWithin },
  low: {
    label: "Low on credits",
    test: (c) => onPlan(c) && c.creditsAllowance > 0 && c.creditsLeft / c.creditsAllowance < 0.1,
  },
  quiet: { label: "Paying but quiet", test: (c, now) => onPlan(c) && !activeWithin(c, now) },
  errors: { label: "Had errors", test: (c) => c.errors7d > 0 },
  unconfirmed: { label: "Email not confirmed", test: (c) => !c.emailConfirmed },
  suspended: { label: "Suspended", test: (c) => c.suspended },
};

export function isCustomerView(value: unknown): value is CustomerView {
  return CUSTOMER_VIEW_IDS.includes(value as CustomerView);
}

export type CustomerFilter = {
  /** A plan id, or "all". */
  plan?: string;
  view?: CustomerView;
  /** Part of a name, an email or the exact id. */
  search?: string;
};

export function filterCustomers(
  customers: readonly AdminPulseCustomer[],
  filter: CustomerFilter,
  now: number,
): AdminPulseCustomer[] {
  const { plan = "all", view = "all" } = filter;
  const needle = (filter.search ?? "").trim().toLowerCase();
  const { test } = CUSTOMER_VIEWS[view];
  return customers.filter(
    (c) =>
      (plan === "all" || c.planId === plan) &&
      test(c, now) &&
      (!needle ||
        c.userId === needle ||
        (c.name ?? "").toLowerCase().includes(needle) ||
        (c.email ?? "").toLowerCase().includes(needle)),
  );
}

export const CUSTOMER_CSV_HEADER = [
  "Name",
  "Email",
  "Plan",
  "Credits left",
  "Monthly credits",
  "Workspaces",
  "Minutes (7d, estimated)",
  "Actions (7d)",
  "Pieces (7d)",
  "Errors (7d)",
  "Last active (14d)",
  "Joined",
  "Email confirmed",
  "Suspended",
];

export function customerCsvRow(c: AdminPulseCustomer): unknown[] {
  return [
    c.name ?? "",
    c.email ?? "",
    c.planLabel,
    Math.round((c.creditsLeft / UNITS_PER_CREDIT) * 10) / 10,
    Math.round(c.creditsAllowance / UNITS_PER_CREDIT),
    c.workspaces,
    c.activeMinutes7d,
    c.actions7d,
    c.pieces7d,
    c.errors7d,
    c.lastActiveAt ?? "",
    c.joinedAt,
    c.emailConfirmed ? "yes" : "no",
    c.suspended ? "yes" : "no",
  ];
}
