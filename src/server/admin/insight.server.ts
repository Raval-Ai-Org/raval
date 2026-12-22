// Read-only insight for the admin console: integration state and a universal
// lookup. Both are narrow database functions over stored rows.
import "server-only";
import type { AdminIntegrations, AdminLookup } from "@/lib/admin/types";
import { showEmail } from "./audit-read.server";
import { adminRpc } from "./db.server";

const n = (value: unknown) => Number(value ?? 0);
type RawIntegrations = {
  generated_at: string;
  social: Array<{ platform: string; status: string; accounts: number }>;
  connections: Array<{ provider: string; status: string; connections: number }>;
  problems: Array<{
    source: "social" | "connection";
    provider: string;
    status: string;
    workspace_id: string;
    message: string;
    at: string;
  }>;
};

export async function getIntegrations(): Promise<AdminIntegrations> {
  const raw = await adminRpc<RawIntegrations>(
    "admin_integrations",
    {},
    "Integration state is unavailable.",
  );
  return {
    generatedAt: raw.generated_at,
    social: raw.social.map((r) => ({
      platform: r.platform,
      status: r.status,
      accounts: n(r.accounts),
    })),
    connections: raw.connections.map((r) => ({
      provider: r.provider,
      status: r.status,
      connections: n(r.connections),
    })),
    problems: raw.problems.map((r) => ({
      source: r.source,
      provider: r.provider,
      status: r.status,
      workspaceId: r.workspace_id,
      message: r.message,
      at: r.at,
    })),
  };
}

type RawLookup = {
  users: Array<{ id: string; email: string | null; name: string | null; created_at: string }>;
  workspaces: Array<{ id: string; name: string; domain: string | null; created_at: string }>;
  jobs: Array<{
    id: string;
    type: string;
    status: string;
    workspace_id: string;
    updated_at: string;
  }>;
};

export async function lookup(query: string, pii: boolean): Promise<AdminLookup> {
  const raw = await adminRpc<RawLookup>(
    "admin_lookup",
    { p_query: query, p_match_email: pii },
    "Search is unavailable.",
  );
  return {
    users: raw.users.map((u) => ({
      id: u.id,
      email: showEmail(u.email, pii),
      name: u.name,
      createdAt: u.created_at,
    })),
    workspaces: raw.workspaces.map((w) => ({
      id: w.id,
      name: w.name,
      domain: w.domain,
      createdAt: w.created_at,
    })),
    jobs: raw.jobs.map((j) => ({
      id: j.id,
      type: j.type,
      status: j.status,
      workspaceId: j.workspace_id,
      updatedAt: j.updated_at,
    })),
  };
}
