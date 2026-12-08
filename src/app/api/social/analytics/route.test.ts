import { describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => {
  const result = { data: null, error: { message: "column content_publications.x does not exist" } };
  const query: Record<string, unknown> = {};
  for (const name of ["select", "eq", "gte", "order", "limit"]) query[name] = () => query;
  query.then = (resolve: (value: unknown) => void) => resolve(result);
  return { supabase: { from: () => query } };
});

vi.mock("@/server/api-auth", () => ({
  requireUserId: async () => ({ ok: true, userId: "user-1", supabase: mocked.supabase }),
  checkWorkspaceMembership: async (_auth: unknown, workspaceId: string) => ({
    ok: true,
    workspaceId,
    role: "viewer",
  }),
  jsonError: (status: number, message: string) => Response.json({ error: message }, { status }),
  UUID_RE: /^[0-9a-f-]{36}$/i,
}));

import { GET } from "./route";

describe("social analytics errors", () => {
  it("never sends the database's own message to the browser", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await GET(new Request("http://localhost/api/social/analytics?workspaceId=w1"));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("content_publications");
  });
});
