"use client";

// AdminLab — development-only visual QA for the admin console (/admin-lab).
// It renders the REAL screens inside the REAL shell, with /api/admin/* answered
// by sample data in the browser, so no sign-in, database or admin account is
// needed. The role switch (?role=support) shows how the same screens look for
// each role, including the "your role can't do that" answers.
//
//   /admin-lab?s=overview|customers|analytics|activity|errors|revenue|billing|user|workspaces|workspace|audit|security|team|plans
//   /admin-lab?s=workspace&role=analyst

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  hasPermission,
  isAdminRoleKey,
  type AdminRoleKey,
  type Permission,
} from "@/lib/admin/permissions";
import { AdminShell } from "./AdminShell";
import {
  LAB_ABUSE,
  LAB_JOBS,
  LAB_AI,
  labSupportView,
  LAB_ANNOUNCEMENTS,
  LAB_TRENDS,
  LAB_INTEGRATIONS,
  labLookup,
  LAB_FLAGS,
  LAB_FINANCE,
  LAB_HEALTH,
  LAB_OVERVIEW,
  LAB_USAGE,
  LAB_QUALITY,
  labAudit,
  labEntitlements,
  labMe,
  labSecurity,
  labSwitches,
  labTeam,
  labUserDetail,
  labWorkspaceDetail,
  labWorkspaces,
} from "./AdminLab.fixtures";
import { labBilling, labGrowth, labUserActivity } from "./AdminLab.growth";
import { labBalances, labPulse } from "./AdminLab.pulse";
import { BillingAdmin } from "../BillingAdmin";
import { ActivityScreen } from "./ActivityScreen";
import { AuditScreen } from "./AuditScreen";
import { CustomersScreen } from "./CustomersScreen";
import { ErrorsScreen } from "./ErrorsScreen";
import { RevenueScreen } from "./RevenueScreen";
import { AbuseScreen } from "./AbuseScreen";
import { AiControlsScreen } from "./AiControlsScreen";
import { AnalyticsScreen } from "./AnalyticsScreen";
import { AnnouncementsScreen } from "./AnnouncementsScreen";
import { TrendsScreen } from "./TrendsScreen";
import { EmergencyScreen } from "./EmergencyScreen";
import { FlagsScreen } from "./FlagsScreen";
import { HealthScreen } from "./HealthScreen";
import { IntegrationsScreen } from "./IntegrationsScreen";
import { JobsScreen } from "./JobsScreen";
import { OverviewScreen } from "./OverviewScreen";
import { PlansScreen } from "./PlansScreen";
import { SecurityScreen } from "./SecurityScreen";
import { TeamScreen } from "./TeamScreen";
import { SupportViewScreen } from "./SupportViewScreen";
import { UsageScreen } from "./UsageScreen";
import { QualityScreen } from "./QualityScreen";
import { UserDetailScreen } from "./UserDetailScreen";
import { WorkspaceDetailScreen } from "./WorkspaceDetailScreen";
import { WorkspacesScreen } from "./WorkspacesScreen";

const USER_ID = "10000001-0000-4000-8000-000000000001";
const WORKSPACE_ID = "20000001-0000-4000-8000-000000000001";

/** The permission each sample route needs, mirroring the real routes. */
const NEEDS: Record<string, Permission | "any"> = {
  "/api/admin/me": "any",
  "/api/admin/overview": "overview.read",
  "/api/admin/finance": "revenue.read",
  "/api/admin/billing": "billing.read",
  "/api/admin/billing/requests": "billing.read",
  "/api/admin/billing/accounts": "billing.read",
  "/api/admin/customers/export": "data.export",
  "/api/admin/pulse": "overview.read",
  "/api/admin/balances": "overview.read",
  "/api/admin/users/activity": "users.read",
  "/api/admin/users/detail": "users.read",
  "/api/admin/users/suspend": "users.suspend",
  "/api/admin/users/sessions": "users.sessions.revoke",
  "/api/admin/users/notes": "users.notes.write",
  "/api/admin/workspaces": "workspaces.read",
  "/api/admin/workspaces/detail": "workspaces.read",
  "/api/admin/entitlements": "entitlements.read",
  "/api/admin/entitlements/overrides": "entitlements.override",
  "/api/admin/entitlements/overrides/revoke": "entitlements.override",
  "/api/admin/audit": "audit.read",
  "/api/admin/audit/export": "data.export",
  "/api/admin/security": "security.read",
  "/api/admin/team": "admins.read",
  "/api/admin/health": "health.read",
  "/api/admin/usage": "usage.read",
  "/api/admin/quality": "usage.read",
  "/api/admin/switches": "health.read",
  "/api/admin/flags": "flags.read",
  "/api/admin/analytics": "analytics.read",
  "/api/admin/ai": "ai.read",
  "/api/admin/jobs": "jobs.read",
  "/api/admin/jobs/cancel": "jobs.manage",
  "/api/admin/jobs/nudge": "jobs.manage",
  "/api/admin/abuse": "abuse.read",
  "/api/admin/view": "support.impersonate",
  "/api/admin/view/start": "support.impersonate",
  "/api/admin/view/end": "support.impersonate",
  "/api/admin/workspaces/access": "workspaces.suspend",
  "/api/admin/ai/routing": "ai.routing.manage",
  "/api/admin/ai/caps": "ai.caps.manage",
  "/api/admin/integrations": "integrations.read",
  "/api/admin/lookup": "lookup.read",
  "/api/admin/users/gift-credits": "credits.grant",
  "/api/admin/users/gift-plan": "entitlements.override",
  "/api/admin/users/access-pass": "entitlements.override",
  "/api/admin/promos": "entitlements.read",
  "/api/admin/announcements": "announcements.manage",
  "/api/admin/trends": "trends.manage",
  "/api/admin/trends/media": "trends.manage",
};

function install(role: AdminRoleKey): () => void {
  const original = window.fetch.bind(window);
  const me = labMe(role);
  const pii = hasPermission(me.permissions, "users.pii.read");

  window.fetch = async (input, init) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(href, window.location.origin);
    if (!url.pathname.startsWith("/api/admin/")) return original(input, init);

    const json = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { "content-type": "application/json" },
      });
    const needs = NEEDS[url.pathname];
    if (!needs) return json({ error: "Not found" }, 404);
    if (needs !== "any" && !hasPermission(me.permissions, needs)) {
      return json({ error: "Your admin role can't do that.", code: "forbidden" }, 403);
    }
    const post = (init?.method ?? "GET").toUpperCase() === "POST";
    await new Promise((resolve) => setTimeout(resolve, 120));
    // ?code=1 makes every change ask for a fresh code, to look at that box.
    if (post && new URLSearchParams(window.location.search).get("code") === "1") {
      return json({ error: "Confirm it's you with a fresh code.", code: "reauth_required" }, 403);
    }

    switch (url.pathname) {
      case "/api/admin/me":
        return json(me);
      case "/api/admin/overview":
        return json(LAB_OVERVIEW);
      case "/api/admin/pulse":
        return json(labPulse(pii));
      case "/api/admin/balances":
        return json(labBalances(hasPermission(me.permissions, "revenue.read")));
      case "/api/admin/finance":
        return json(LAB_FINANCE);
      case "/api/admin/billing":
      case "/api/admin/billing/requests":
      case "/api/admin/billing/accounts":
        return json(labBilling(url.pathname, url.searchParams, pii));
      case "/api/admin/customers/export":
        return json({ filename: "sample.csv", csv: "Name\r\n", rows: 0, truncated: false });
      case "/api/admin/users/activity":
        return json(labUserActivity(pii));
      case "/api/admin/users/detail":
        return json(labUserDetail(pii));
      case "/api/admin/workspaces":
        return json(labWorkspaces(pii));
      case "/api/admin/workspaces/detail":
        return json(labWorkspaceDetail(pii));
      case "/api/admin/entitlements":
        return json(labEntitlements(pii));
      case "/api/admin/audit":
        return json(labAudit(pii));
      case "/api/admin/security":
        return json(labSecurity(pii));
      case "/api/admin/team":
        return post ? json({ ok: true, userId: USER_ID }) : json(labTeam(pii));
      case "/api/admin/health":
        return json(LAB_HEALTH);
      case "/api/admin/usage":
        return json(LAB_USAGE);
      case "/api/admin/quality":
        return json(LAB_QUALITY);
      case "/api/admin/switches":
        return post ? json({ key: "ai_text", engaged: true }) : json(labSwitches(pii));
      case "/api/admin/ai":
        return json(LAB_AI);
      case "/api/admin/jobs":
        return json(LAB_JOBS);
      case "/api/admin/abuse":
        return json(LAB_ABUSE);
      case "/api/admin/view":
        return json(labSupportView(url.searchParams.get("section") ?? "overview"));
      case "/api/admin/view/start":
        return json({
          sessionId: USER_ID,
          workspaceId: WORKSPACE_ID,
          expiresAt: new Date(Date.now() + 1_800_000).toISOString(),
        });
      case "/api/admin/analytics":
        return json(labGrowth(Number(url.searchParams.get("days") ?? 30)));
      case "/api/admin/integrations":
        return json(LAB_INTEGRATIONS);
      case "/api/admin/lookup":
        return json(labLookup(pii));
      case "/api/admin/flags":
        return post ? json({ key: "lab" }) : json(LAB_FLAGS);
      case "/api/admin/announcements":
        return post ? json({ id: "lab" }) : json(LAB_ANNOUNCEMENTS);
      case "/api/admin/trends":
        return post ? json({ id: "lab" }) : json(LAB_TRENDS);
      case "/api/admin/trends/media":
        return json({
          path: "platform/trends/lab",
          kind: "image",
          caption: null,
          stills: [],
          url: null,
        });
      default:
        // Every other route here is a change: pretend it worked.
        return json({ ok: true, id: "lab", suspended: true, sessionsEnded: 2 });
    }
  };
  return () => {
    window.fetch = original;
  };
}

/** The real address of a lab section, so the rail and tabs look as they would. */
function labPath(section: string): string {
  if (section === "overview") return "/admin";
  if (section === "user") return `/admin/users/${USER_ID}`;
  if (section === "workspace") return `/admin/workspaces/${WORKSPACE_ID}`;
  if (section === "view") return `/admin/view/${USER_ID}`;
  return `/admin/${section}`;
}

export function AdminLab() {
  const params = useSearchParams();
  const section = params.get("s") ?? "overview";
  const roleParam = params.get("role");
  const role: AdminRoleKey = isAdminRoleKey(roleParam) ? roleParam : "super_admin";
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queryClient.clear();
    const restore = install(role);
    setReady(true);
    return () => {
      restore();
      setReady(false);
    };
  }, [role, queryClient]);

  let screen;
  switch (section) {
    case "customers":
      screen = <CustomersScreen />;
      break;
    case "activity":
      screen = <ActivityScreen />;
      break;
    case "errors":
      screen = <ErrorsScreen />;
      break;
    case "revenue":
      screen = <RevenueScreen />;
      break;
    case "billing":
      screen = <BillingAdmin />;
      break;
    case "user":
      screen = <UserDetailScreen id={USER_ID} />;
      break;
    case "workspaces":
      screen = <WorkspacesScreen />;
      break;
    case "workspace":
      screen = <WorkspaceDetailScreen id={WORKSPACE_ID} />;
      break;
    case "audit":
      screen = <AuditScreen />;
      break;
    case "security":
      screen = <SecurityScreen />;
      break;
    case "team":
      screen = <TeamScreen />;
      break;
    case "plans":
      screen = <PlansScreen />;
      break;
    case "health":
      screen = <HealthScreen />;
      break;
    case "usage":
      screen = <UsageScreen />;
      break;
    case "quality":
      screen = <QualityScreen />;
      break;
    case "view":
      screen = <SupportViewScreen sessionId={USER_ID} />;
      break;
    case "jobs":
      screen = <JobsScreen />;
      break;
    case "abuse":
      screen = <AbuseScreen />;
      break;
    case "ai":
      screen = <AiControlsScreen />;
      break;
    case "analytics":
      screen = <AnalyticsScreen />;
      break;
    case "integrations":
      screen = <IntegrationsScreen />;
      break;
    case "flags":
      screen = <FlagsScreen />;
      break;
    case "announcements":
      screen = <AnnouncementsScreen />;
      break;
    case "trends":
      screen = <TrendsScreen />;
      break;
    case "emergency":
      screen = <EmergencyScreen />;
      break;
    default:
      screen = <OverviewScreen />;
  }

  return (
    <div data-testid="admin-lab-frame" data-ready={ready ? "true" : "false"} data-role={role}>
      {ready ? (
        <AdminShell key={`${role}-${section}`} path={labPath(section)}>
          {screen}
        </AdminShell>
      ) : null}
    </div>
  );
}
