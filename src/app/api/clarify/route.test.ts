// "No plan, no app": the two small included model calls must not run for an
// account without a plan.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UpgradeRequiredError } from "@/server/billing/errors";

const mocked = vi.hoisted(() => ({ gate: vi.fn(), tool: vi.fn(), extraction: vi.fn() }));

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
vi.mock("@/server/billing/metered.server", () => ({ beginDeferredMetered: mocked.gate }));
vi.mock("@/lib/ai", () => ({ runTool: mocked.tool, extractionCompletion: mocked.extraction }));
vi.mock("@/server/guardrails/events", () => ({ logGuardrailEvent: vi.fn() }));

import { POST as clarify } from "./route";
import { POST as memoryExtract } from "../memory-extract/route";

const post = (body: unknown) =>
  new Request("http://localhost/api/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  mocked.gate.mockRejectedValue(
    new UpgradeRequiredError({ feature: "studio", requiredPlan: "starter", currentPlan: "free" }),
  );
});

describe("included model calls without a plan", () => {
  it("clarify answers 402 and asks no model", async () => {
    const response = await clarify(post({ prompt: "help me grow my business" }));
    expect(response.status).toBe(402);
    expect(mocked.tool).not.toHaveBeenCalled();
  });

  it("memory-extract answers 402 and asks no model", async () => {
    const response = await memoryExtract(
      post({ messages: [{ role: "user", content: "We never use emoji in our posts." }] }),
    );
    expect(response.status).toBe(402);
    expect(mocked.extraction).not.toHaveBeenCalled();
  });
});
