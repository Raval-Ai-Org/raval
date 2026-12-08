import { describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({ metered: vi.fn() }));

vi.mock("@/server/api-auth", () => ({
  requireUserId: async () => ({ ok: true, userId: "user-1", supabase: {} }),
  jsonError: (status: number, message: string) => Response.json({ error: message }, { status }),
  UUID_RE: /^[0-9a-f-]{36}$/i,
}));
vi.mock("@/server/rate-limit", () => ({
  enforceRateLimit: async () => null,
  RateLimitedError: class extends Error {},
  rateLimitResponse: () => Response.json({}, { status: 429 }),
}));
vi.mock("@/server/billing/accounts.server", () => ({
  paidTargetForUserRoute: async () => ({ role: "owner" }),
}));
vi.mock("@/server/billing/metered.server", () => ({ runMetered: mocked.metered }));

import { POST } from "./route";

describe("generate-video", () => {
  it("refuses a request with no workspace before anything is held or rendered", async () => {
    const response = await POST(
      new Request("http://localhost/api/generate-video", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt: "a cup of coffee" }),
      }),
    );
    expect(response.status).toBe(400);
    expect(mocked.metered).not.toHaveBeenCalled();
  });
});
