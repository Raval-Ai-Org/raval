"use client";

// One customer: who they are and what they hold at the top, then four tabs —
// how they are set up, what they did, their plan and gifts, and the team's notes
// and history. Every change asks for a reason and is written to the audit log
// by the database function that performs it.

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GroupLabel, Tile } from "@/components/app/surface/SurfaceLayout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, AlertTriangle, ArrowLeft, Clock, Wallet } from "@/components/icons";
import { toast } from "@/lib/toast";
import { hasPermission } from "@/lib/admin/permissions";
import type { AdminUserDetail } from "@/lib/admin/types";
import { AdminPage } from "./AdminPage";
import { adminApi, errorMessage, useAdminMe } from "./api";
import { AuditList } from "./AuditList";
import { ConfirmAction } from "./ConfirmAction";
import { ago, fmtDate, fmtDateTime } from "./format";
import { LoadError } from "./LoadError";
import { Chip, Fact, textareaClass } from "./parts";
import { Avatar, Kpi, Pills, PlanPill, credits, minutes, personName, usePulse } from "./pulse-ui";
import { UserErrors, UserGifts } from "./UserInsights";
import { UserTimeline, UserWorkspaces } from "./UserTimeline";

type Tab = "overview" | "activity" | "plan" | "notes";

export function UserDetailScreen({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const me = useAdminMe();
  const [tab, setTab] = useState<Tab>("overview");
  const detail = useQuery({
    queryKey: ["admin", "users", "detail", id],
    queryFn: () => adminApi<AdminUserDetail>(`/api/admin/users/detail?id=${id}`),
  });
  const pulse = usePulse();
  const can = (permission: Parameters<typeof hasPermission>[1]) =>
    me.data ? hasPermission(me.data.permissions, permission) : false;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "users"] });

  const suspend = useMutation({
    mutationFn: ({ suspend: next, reason }: { suspend: boolean; reason: string }) =>
      adminApi<{ suspended: boolean; sessionsEnded: number }>("/api/admin/users/suspend", {
        method: "POST",
        body: { userId: id, suspend: next, reason },
      }),
    onSuccess: (result) => {
      toast.success(
        result.suspended
          ? `Suspended. ${result.sessionsEnded} session${result.sessionsEnded === 1 ? "" : "s"} ended.`
          : "Account restored.",
      );
      void refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const signOut = useMutation({
    mutationFn: (reason: string) =>
      adminApi<{ sessionsEnded: number }>("/api/admin/users/sessions", {
        method: "POST",
        body: { userId: id, reason },
      }),
    onSuccess: (result) => {
      toast.success(
        `Signed out of ${result.sessionsEnded} session${result.sessionsEnded === 1 ? "" : "s"}.`,
      );
      void refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const [note, setNote] = useState("");
  const addNote = useMutation({
    mutationFn: (body: string) =>
      adminApi("/api/admin/users/notes", { method: "POST", body: { userId: id, body } }),
    onSuccess: () => {
      setNote("");
      toast.success("Note saved.");
      void refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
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

  const { user, workspaces, billing, notes, audit } = detail.data;
  const isSelf = me.data?.userId === user.id;
  const person = pulse.data?.customers.find((c) => c.userId === user.id);
  const name = personName(user);
  const canGive = can("credits.grant") || can("entitlements.override");
  const canAct = can("users.suspend") || can("users.sessions.revoke");

  return (
    <AdminPage>
      <Link
        href="/admin/customers"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All people
      </Link>
      <header className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={name} id={user.id} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="ds-page-title break-words">{name}</h2>
          {user.name && user.email && (
            <p className="break-all text-[13.5px] text-muted-foreground">{user.email}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {person && <PlanPill planId={person.planId} label={person.planLabel} />}
            {user.suspended && <Chip tone="danger">Suspended</Chip>}
            {!user.emailConfirmed && <Chip tone="warning">Email not confirmed</Chip>}
            {user.isAdmin && <Chip tone="primary">Mellox admin</Chip>}
          </div>
        </div>
      </header>

      {pulse.isLoading && <Skeleton className="h-28 rounded-2xl" />}
      {person && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            label="Credits left"
            value={credits(person.creditsLeft)}
            hint={
              person.creditsAllowance > 0
                ? `of ${credits(person.creditsAllowance)} a month`
                : "no monthly credits"
            }
            icon={Wallet}
            color="#3fbf5a"
          />
          <Kpi
            label="Last active"
            value={
              <span className="text-[20px]">
                {person.lastActiveAt ? ago(person.lastActiveAt) : "Not lately"}
              </span>
            }
            hint={person.lastActiveAt ? person.lastDoing : "nothing in 14 days"}
            icon={Activity}
            color="#1fd6c4"
          />
          <Kpi
            label="Time in Mellox · 7 days"
            value={minutes(person.activeMinutes7d)}
            hint={`${person.pieces7d} made · time is estimated`}
            icon={Clock}
            color="#4f8ef7"
          />
          <Kpi
            label="Errors · 7 days"
            value={person.errors7d}
            hint={person.errors7d ? "see Activity" : "none"}
            icon={AlertTriangle}
            color={person.errors7d ? "#e5484d" : "#94a3b8"}
            onClick={person.errors7d ? () => setTab("activity") : undefined}
          />
        </div>
      )}

      <div className="mb-4 mt-6">
        <Pills<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { id: "overview", label: "Overview" },
            { id: "activity", label: "Activity" },
            { id: "plan", label: "Plan and credits" },
            { id: "notes", label: "Notes and history", count: notes.length || undefined },
          ]}
        />
      </div>

      {tab === "overview" && (
        <>
          <UserWorkspaces
            userId={user.id}
            workspaces={workspaces}
            canOpen={can("workspaces.read")}
          />

          <GroupLabel>Account</GroupLabel>
          <Tile>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <Fact label="Joined">{fmtDate(user.createdAt)}</Fact>
              <Fact label="Last sign-in">
                {user.lastSignInAt
                  ? `${ago(user.lastSignInAt)} (${fmtDateTime(user.lastSignInAt)})`
                  : "Never"}
              </Fact>
              <Fact label="Signs in with">
                {user.providers.length ? user.providers.join(", ") : "—"}
              </Fact>
              <Fact label="Open sessions">{user.sessions}</Fact>
              <Fact label="Two-step sign-in">{user.mfaFactors > 0 ? "On" : "Off"}</Fact>
              <Fact label="Role they gave">{user.persona ?? "—"}</Fact>
              <Fact label="User id">
                <span className="font-mono text-[12.5px]">{user.id}</span>
              </Fact>
            </dl>
          </Tile>

          {canAct && (
            <>
              <GroupLabel>Sign-in and access</GroupLabel>
              <Tile>
                {isSelf ? (
                  <p className="text-[13px] text-muted-foreground">
                    You can&apos;t change your own account from here.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-start gap-3">
                    {can("users.sessions.revoke") && !user.suspended && (
                      <ConfirmAction
                        label="Sign out everywhere"
                        description="Ends every open session. They can sign in again."
                        onConfirm={(reason) => signOut.mutateAsync(reason).then(() => undefined)}
                      />
                    )}
                    {can("users.suspend") && (
                      <ConfirmAction
                        label={user.suspended ? "Restore account" : "Suspend account"}
                        confirmLabel={user.suspended ? "Restore" : "Suspend"}
                        tone={user.suspended ? "default" : "danger"}
                        description={
                          user.suspended
                            ? "They will be able to sign in again."
                            : "They are signed out everywhere and can't sign in until restored."
                        }
                        onConfirm={(reason) =>
                          suspend
                            .mutateAsync({ suspend: !user.suspended, reason })
                            .then(() => undefined)
                        }
                      />
                    )}
                  </div>
                )}
              </Tile>
            </>
          )}
        </>
      )}

      {tab === "activity" && (
        <>
          <UserTimeline userId={user.id} />
          <UserErrors userId={user.id} />
        </>
      )}

      {tab === "plan" && (
        <>
          {billing.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              They don&apos;t own a billing account. A teammate&apos;s plan is on its owner&apos;s
              page.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {billing.map((account) => {
                const body = (
                  <Tile interactive={can("billing.read")} className="space-y-1">
                    <p className="text-[14px] font-medium capitalize">
                      {account.planId === "free" ? "No plan" : account.planId} ·{" "}
                      {account.status.replace("_", " ")}
                      {account.comped && " · given by Mellox"}
                    </p>
                    <p className="text-[12.5px] text-muted-foreground">
                      {account.trialEndsAt ? `Trial ends ${fmtDate(account.trialEndsAt)} · ` : ""}
                      {account.currentPeriodEnd
                        ? `Renews ${fmtDate(account.currentPeriodEnd)}`
                        : "No billing period"}
                    </p>
                    {can("billing.read") && (
                      <p className="text-[12.5px] font-medium">Open in the billing desk</p>
                    )}
                  </Tile>
                );
                return can("billing.read") ? (
                  <Link
                    key={account.id}
                    href={`/admin/billing?account=${encodeURIComponent(account.id)}`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div key={account.id}>{body}</div>
                );
              })}
            </div>
          )}
          {!isSelf && canGive && (
            <UserGifts
              userId={user.id}
              canCredits={can("credits.grant")}
              canPlan={can("entitlements.override")}
              onDone={() => void refresh()}
            />
          )}
        </>
      )}

      {tab === "notes" && (
        <>
          <Tile className="space-y-4">
            {can("users.notes.write") && (
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (note.trim()) addNote.mutate(note.trim());
                }}
              >
                <label className="block">
                  <span className="sr-only">New note</span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Add a note for the team. Customers never see these."
                    maxLength={2000}
                    className={textareaClass}
                  />
                </label>
                <Button type="submit" size="sm" disabled={!note.trim() || addNote.isPending}>
                  {addNote.isPending ? "Saving…" : "Save note"}
                </Button>
              </form>
            )}
            {notes.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No notes yet.</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((entry) => (
                  <li
                    key={entry.id}
                    className="border-t border-border/50 pt-3 first:border-t-0 first:pt-0"
                  >
                    <p className="whitespace-pre-wrap break-words text-[13.5px]">{entry.body}</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {entry.authorEmail ?? "Unknown"} · {fmtDateTime(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Tile>

          {can("audit.read") && (
            <>
              <GroupLabel>What admins did to this account</GroupLabel>
              {audit.length === 0 ? (
                <p className="text-[13px] text-muted-foreground">Nothing so far.</p>
              ) : (
                <AuditList rows={audit} compact />
              )}
            </>
          )}
        </>
      )}
    </AdminPage>
  );
}
