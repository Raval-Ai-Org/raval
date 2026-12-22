// nav.ts — the map of the admin console. Pure data, shared by the rail, the tab
// row, the phone menu and the search box, so they can never disagree.
//
// Seven sections, each a question someone running Mellox asks. A section holds
// tabs; a tab is one page. A section with nothing this admin may open is not
// shown. Showing or hiding is a courtesy: the server checks the same permission
// again on every request.

import { hasPermission, type Permission } from "./permissions";

export type AdminSectionId =
  "home" | "customers" | "analytics" | "money" | "product" | "system" | "team";

export type AdminTab = {
  id: string;
  label: string;
  href: string;
  permission: Permission;
  /** One plain line: what the page answers. Shown under the title and in search. */
  hint: string;
  /** Extra words the search box should match. */
  also?: string;
};

export type AdminSection = { id: AdminSectionId; label: string; tabs: AdminTab[] };

export const ADMIN_NAV: readonly AdminSection[] = [
  {
    id: "home",
    label: "Home",
    tabs: [
      {
        id: "overview",
        label: "Home",
        href: "/admin",
        permission: "overview.read",
        hint: "What needs you today, and how Mellox is doing",
        also: "overview dashboard start",
      },
    ],
  },
  {
    id: "customers",
    label: "Customers",
    tabs: [
      {
        id: "people",
        label: "People",
        href: "/admin/customers",
        permission: "overview.read",
        hint: "Everyone with an account: plan, credits, time and errors",
        also: "users accounts emails suspended",
      },
      {
        id: "workspaces",
        label: "Workspaces",
        href: "/admin/workspaces",
        permission: "workspaces.read",
        hint: "Every brand, who owns it and whether it is active",
        also: "brands projects",
      },
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    tabs: [
      {
        id: "growth",
        label: "Growth",
        href: "/admin/analytics",
        permission: "analytics.read",
        hint: "Sign-ups, what people do after setting up, and who comes back",
        also: "funnel activation retention signups setup sources feature use",
      },
      {
        id: "activity",
        label: "Live activity",
        href: "/admin/activity",
        permission: "overview.read",
        hint: "Who is in Mellox, for how long, doing what",
        also: "time online now",
      },
      {
        id: "quality",
        label: "Picture quality",
        href: "/admin/quality",
        permission: "usage.read",
        hint: "How the finished pictures score, and which ones are weak",
        also: "scores review images",
      },
    ],
  },
  {
    id: "money",
    label: "Money",
    tabs: [
      {
        id: "revenue",
        label: "Revenue",
        href: "/admin/revenue",
        permission: "overview.read",
        hint: "What came in, and whether the AI balance covers paying customers",
        also: "stripe sales mrr payouts balance reserve",
      },
      {
        id: "billing",
        label: "Billing desk",
        href: "/admin/billing",
        permission: "billing.read",
        hint: "Upgrade requests, one account's plan and balance, and payment health",
        also: "requests packs invoices activate plan limits",
      },
      {
        id: "plans",
        label: "Plans",
        href: "/admin/plans",
        permission: "entitlements.read",
        hint: "What each plan includes, and which customers have an exception",
        also: "limits entitlements overrides pricing",
      },
      {
        id: "promos",
        label: "Trial codes",
        href: "/admin/promos",
        permission: "entitlements.read",
        hint: "Codes that give someone a few days to try Mellox",
        also: "promo coupons",
      },
      {
        id: "usage",
        label: "AI cost",
        href: "/admin/usage",
        permission: "usage.read",
        hint: "What the AI calls cost, by feature, model and workspace",
        also: "usage tokens spend openrouter",
      },
    ],
  },
  {
    id: "product",
    label: "Product",
    tabs: [
      {
        id: "flags",
        label: "Feature flags",
        href: "/admin/flags",
        permission: "flags.read",
        hint: "Turn a feature on for some workspaces, or for everyone",
        also: "rollout",
      },
      {
        id: "ai",
        label: "AI models",
        href: "/admin/ai",
        permission: "ai.read",
        hint: "Which model answers each feature, and how much AI may be spent",
        also: "routing caps limits",
      },
      {
        id: "announcements",
        label: "Announcements",
        href: "/admin/announcements",
        permission: "announcements.manage",
        hint: "Messages shown at the top of the app",
        also: "banner news",
      },
      {
        id: "trends",
        label: "Trend Radar",
        href: "/admin/trends",
        permission: "trends.manage",
        hint: "Post a moment once, and every brand it fits gets ideas about it",
      },
    ],
  },
  {
    id: "system",
    label: "System",
    tabs: [
      {
        id: "health",
        label: "Health",
        href: "/admin/health",
        permission: "health.read",
        hint: "Is everything running: scheduled work, queues and failures",
        also: "cron status",
      },
      {
        id: "errors",
        label: "Errors",
        href: "/admin/errors",
        permission: "overview.read",
        hint: "What failed, for whom, in the last 7 days",
        also: "failures problems",
      },
      {
        id: "jobs",
        label: "Background jobs",
        href: "/admin/jobs",
        permission: "jobs.read",
        hint: "Work in progress, stuck or failed, and a way to stop it",
        also: "studio queue",
      },
      {
        id: "integrations",
        label: "Connected apps",
        href: "/admin/integrations",
        permission: "integrations.read",
        hint: "Customers' social accounts and connectors that need attention",
        also: "integrations instagram github",
      },
      {
        id: "emergency",
        label: "Emergency stop",
        href: "/admin/emergency",
        permission: "health.read",
        hint: "Stop one paid area of Mellox for everyone, right now",
        also: "switch kill off",
      },
    ],
  },
  {
    id: "team",
    label: "Team & security",
    tabs: [
      {
        id: "team",
        label: "Admin team",
        href: "/admin/team",
        permission: "admins.read",
        hint: "Who can use this console, and what each person may do",
        also: "roles permissions access admins",
      },
      {
        id: "security",
        label: "Security",
        href: "/admin/security",
        permission: "security.read",
        hint: "How well admin access is protected, and recent sensitive changes",
        also: "two-step mfa",
      },
      {
        id: "audit",
        label: "Audit log",
        href: "/admin/audit",
        permission: "audit.read",
        hint: "Every admin action and refused attempt. Nobody can edit it",
        also: "history log",
      },
      {
        id: "abuse",
        label: "Abuse signals",
        href: "/admin/abuse",
        permission: "abuse.read",
        hint: "Patterns worth a look: sign-up bursts, cost spikes, failing users",
        also: "fraud spam",
      },
    ],
  },
];

/** Pages that are not a tab: which tab stays lit while they are open. */
const BELONGS_TO: ReadonlyArray<[prefix: string, tabHref: string]> = [
  ["/admin/users", "/admin/customers"],
  ["/admin/view", "/admin/workspaces"],
];

/** The sections and tabs these permissions open. Empty sections are left out. */
export function visibleSections(
  permissions: readonly Permission[] | ReadonlySet<Permission>,
): AdminSection[] {
  return ADMIN_NAV.map((section) => ({
    ...section,
    tabs: section.tabs.filter((tab) => hasPermission(permissions, tab.permission)),
  })).filter((section) => section.tabs.length > 0);
}

const under = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Which section and tab a path belongs to. Home when nothing matches. */
export function locate(pathname: string): { section: AdminSectionId; tab: string } {
  const moved = BELONGS_TO.find(([prefix]) => under(pathname, prefix));
  const path = moved ? moved[1] : pathname;
  for (const section of ADMIN_NAV) {
    const tab = section.tabs.find((item) => item.href !== "/admin" && under(path, item.href));
    if (tab) return { section: section.id, tab: tab.id };
  }
  return { section: "home", tab: "overview" };
}

/** Pages whose name, purpose or extra words match what was typed, best first. */
export function searchPages(sections: readonly AdminSection[], text: string): AdminTab[] {
  const needle = text.trim().toLowerCase();
  const tabs = sections.flatMap((section) => section.tabs);
  if (!needle) return tabs;
  const score = (tab: AdminTab) => {
    const label = tab.label.toLowerCase();
    if (label.startsWith(needle)) return 3;
    if (label.includes(needle)) return 2;
    return `${tab.hint} ${tab.also ?? ""}`.toLowerCase().includes(needle) ? 1 : 0;
  };
  return tabs
    .map((tab) => ({ tab, points: score(tab) }))
    .filter((row) => row.points > 0)
    .sort((a, b) => b.points - a.points)
    .map((row) => row.tab);
}
