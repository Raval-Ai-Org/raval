"use client";

// One workspace: owner, members, plan, recent studio activity, what the admin
// team did to it, and (for those allowed) access controls and a read-only
// support view.

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { GroupLabel, Tile } from "@/components/app/surface/SurfaceLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "@/components/icons";
import type { AdminWorkspaceDetail } from "@/lib/admin/types";
import { hasPermission } from "@/lib/admin/permissions";
import { AdminPage } from "./AdminPage";
import { adminApi, useAdminMe } from "./api";
import { LoadError } from "./LoadError";
import { AuditList } from "./AuditList";
import { fmtDate } from "./format";
import { Chip, Fact } from "./parts";
import { WorkspaceAccessPanel } from "./WorkspaceAccessPanel";
import { WorkspaceEntitlements } from "./WorkspaceEntitlements";

export function WorkspaceDetailScreen({ id }: { id: string }) {
  const me = useAdminMe();
  const detail = useQuery({
    queryKey: ["admin", "workspaces", "detail", id],
    queryFn: () => adminApi<AdminWorkspaceDetail>(`/api/admin/workspaces/detail?id=${id}`),
  });

  if (detail.isLoading) {
    return (
      <AdminPage>
        <Skeleton className="h-64 rounded-2xl" />
      </AdminPage>
    );
  }
  if (detail.error || !detail.data) {
    return (
      <AdminPage>
        <LoadError error={detail.error} onRetry={() => void detail.refetch()} />
      </AdminPage>
    );
  }

  const { workspace, members, billing, studioJobs7d, access, audit } = detail.data;
  const canSeeEntitlements = me.data
    ? hasPermission(me.data.permissions, "entitlements.read")
    : false;
  const jobTotal = Object.values(studioJobs7d).reduce((sum, value) => sum + value, 0);

  return (
    <AdminPage
      title={workspace.name}
      subtitle={workspace.domain ?? undefined}
      actions={
        <Link
          href="/admin/workspaces"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All workspaces
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Chip
          tone={workspace.billingPlan && workspace.billingPlan !== "free" ? "primary" : "neutral"}
        >
          {workspace.billingPlan ?? workspace.plan ?? "free"}
        </Chip>
        {workspace.frozen && <Chip tone="warning">Frozen</Chip>}
        {access.mode !== "active" && (
          <Chip tone={access.mode === "suspended" ? "danger" : "warning"}>
            {access.mode === "suspended" ? "Suspended" : "Read-only"}
          </Chip>
        )}
      </div>

      <Tile>
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Workspace id">
            <span className="font-mono text-[12.5px]">{workspace.id}</span>
          </Fact>
          <Fact label="Owner">
            <Link href={`/admin/users/${workspace.ownerId}`} className="hover:underline">
              {workspace.ownerEmail ?? workspace.ownerId}
            </Link>
          </Fact>
          <Fact label="Created">{fmtDate(workspace.createdAt)}</Fact>
          <Fact label="Website">{workspace.websiteUrl ?? "—"}</Fact>
          <Fact label="Industry">{workspace.industry ?? "—"}</Fact>
          <Fact label="Onboarded">
            {workspace.onboardedAt ? fmtDate(workspace.onboardedAt) : "Not yet"}
          </Fact>
          {workspace.frozen && <Fact label="Frozen because">{workspace.frozenReason ?? "—"}</Fact>}
        </dl>
      </Tile>

      <WorkspaceAccessPanel workspaceId={workspace.id} access={access} />

      <GroupLabel>Billing account</GroupLabel>
      {billing ? (
        <Tile className="space-y-1">
          <p className="text-[14px] font-medium capitalize">
            {billing.planId} · {billing.status.replace("_", " ")}
            {billing.comped && " · comped"}
          </p>
          <p className="text-[12.5px] text-muted-foreground">
            {billing.trialEndsAt ? `Trial ends ${fmtDate(billing.trialEndsAt)} · ` : ""}
            {billing.currentPeriodEnd
              ? `Renews ${fmtDate(billing.currentPeriodEnd)}`
              : "No billing period"}
          </p>
        </Tile>
      ) : (
        <p className="text-[13px] text-muted-foreground">No billing account is linked.</p>
      )}

      <GroupLabel>Studio jobs · last 7 days</GroupLabel>
      {jobTotal === 0 ? (
        <p className="text-[13px] text-muted-foreground">No jobs in the last 7 days.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {Object.entries(studioJobs7d).map(([status, count]) => (
            <Chip
              key={status}
              tone={status === "failed" ? "danger" : status === "succeeded" ? "success" : "neutral"}
            >
              {status} · {count}
            </Chip>
          ))}
        </div>
      )}

      {canSeeEntitlements && <WorkspaceEntitlements workspaceId={workspace.id} />}

      <GroupLabel>Members ({members.length})</GroupLabel>
      <Tile className="p-0">
        <ul>
          {members.map((member) => (
            <li
              key={member.userId}
              className="flex items-center justify-between gap-3 border-t border-border/50 px-4 py-3 first:border-t-0"
            >
              <Link
                href={`/admin/users/${member.userId}`}
                className="min-w-0 truncate text-[13.5px] hover:underline"
              >
                {member.email ?? member.userId}
              </Link>
              <span className="shrink-0 text-[12.5px] text-muted-foreground">
                {member.role} · joined {fmtDate(member.joinedAt)}
              </span>
            </li>
          ))}
        </ul>
      </Tile>

      {audit.length > 0 && (
        <>
          <GroupLabel>History</GroupLabel>
          <AuditList rows={audit} compact />
        </>
      )}
    </AdminPage>
  );
}
