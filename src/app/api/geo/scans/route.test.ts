import { describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({ create: vi.fn(), limit: vi.fn() }));

vi.mock("@/server/api-auth", () => ({
  requireUserId: async () => ({ ok: true, userId: "user-1", supabase: {} }),
  checkWorkspaceMembership: async (_auth: unknown, workspaceId: string) => ({
    ok: true,
    workspaceId,
    role: "editor",
  }),
  jsonError: (status: number, message: string) => Response.json({ error: message }, { status }),
  UUID_RE: /^[0-9a-f-]{36}$/i,
}));
vi.mock("@/server/rate-limit", () => ({
  enforceRateLimit: async () => null,
  RateLimitedError: class extends Error {},
  rateLimitResponse: () => Response.json({}, { status: 429 }),
}));
vi.mock("@/server/billing/guards.server", () => ({ requireWithinLimit: mocked.limit }));
vi.mock("@/server/geo/service.server", () => ({
  createScan: mocked.create,
  driveScan: vi.fn(),
  kickScan: vi.fn(),
  loadScanView: vi.fn(),
  GeoScanConflictError: class extends Error {},
}));

import { POST } from "./route";

describe("starting a scan", () => {
  it("does not let the browser call a full scan a free re-check", async () => {
    const response = await POST(
      new Request("http://localhost/api/geo/scans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workspaceId: "11111111-1111-4111-8111-111111111111",
          url: "https://example.com",
          mode: "full",
          trigger: "rescan",
        }),
      }),
    );
    expect(response.status).toBe(400);
    expect(mocked.create).not.toHaveBeenCalled();
  });
});
