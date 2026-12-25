import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  body: "",
  dna: null as Record<string, unknown> | null,
  dnaError: null as { code: string; message: string } | null,
}));

vi.mock("@/server/route", () => ({ defineRoute: (spec: unknown) => spec }));
vi.mock("@/server/api-auth", () => ({
  checkWorkspaceMembership: async () => ({ ok: true, role: "editor" }),
  jsonError: (status: number, error: string) => Response.json({ error }, { status }),
}));
vi.mock("@/server/billing/feature.server", () => ({ requireBillingFeature: async () => {} }));
vi.mock("@/server/guardrails/publishing-safety.server", () => ({
  assertSafePublishingItems: async () => {},
}));
vi.mock("@/server/guardrails/events", () => ({ logGuardrailEvent: () => {} }));

import { POST } from "./route";

const ID = "11111111-1111-4111-8111-111111111111";
const supabase = {
  from(table: string) {
    const chain = {
      select: () => chain,
      eq: () => chain,
      in: async () => ({
        data: [{ id: ID, title: "Post", body: state.body, media_url: null }],
        error: null,
      }),
      maybeSingle: async () =>
        table === "workspace_brand_dna"
          ? {
              data: state.dna ? { dna: state.dna, version: 1, updated_at: "2026-12-01" } : null,
              error: state.dnaError,
            }
          : { data: null, error: null },
    };
    return chain;
  },
};

/** The findings of a share stopped for review (a blocked claim is always in the post). */
const share = async () => {
  const spec = POST as unknown as { handler: (args: unknown) => Promise<Response> };
  const response = await spec.handler({
    request: new Request("https://mellox.test/api/shares", {
      method: "POST",
      body: JSON.stringify({
        workspaceId: "22222222-2222-4222-8222-222222222222",
        title: "For review",
        items: [{ kind: "content_item", refId: ID }],
      }),
    }),
    userId: "u",
    supabase,
  });
  expect(response.status).toBe(409);
  const { findings } = (await response.json()) as { findings: { rule: string }[] };
  return findings.map((f) => f.rule);
};

beforeEach(() => {
  state.body = "Double your money with our cheap kids photos";
  state.dna = null;
  state.dnaError = null;
});

it("flags the words the brand said never to use", async () => {
  state.dna = { look: { writing: { bannedWords: ["cheap"] } } };
  expect(await share()).toContain("brand_rule:brand_dont:cheap");
});

it("never turns pieces of a Don't sentence into warnings", async () => {
  state.dna = { dontRules: "Don't use slang, kids, or cheap" };
  expect((await share()).filter((r) => r.startsWith("brand_rule"))).toEqual([]);
});

it("pauses sharing when Brand DNA can't be read", async () => {
  state.dnaError = { code: "500", message: "down" };
  await expect(share()).rejects.toThrow("Sharing is paused");
});
