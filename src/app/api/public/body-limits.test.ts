// Routes that anyone can call without signing in must stop reading a body at a
// cap, even when it is streamed with no Content-Length.
import { describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({ report: vi.fn(), signature: vi.fn() }));

vi.mock("@/server/rate-limit", () => ({ consumeRateLimit: async () => ({ ok: true }) }));
vi.mock("@/server/observability/errors", () => ({ reportError: mocked.report }));
vi.mock("@/server/engage/meta/config.server", () => ({
  metaConfig: () => ({ appSecret: "app-secret" }),
  metaWebhookToken: () => "verify-token",
}));
vi.mock("@/server/engage/meta/webhook.server", () => ({ wakeForMetaEvent: vi.fn() }));
vi.mock("@/lib/engage/webhook", () => ({
  validWebhookSignature: mocked.signature,
  webhookAccounts: () => ({ pageIds: [], igIds: [] }),
}));

import { POST as clientErrors } from "../client-errors/route";
import { POST as metaWebhook } from "../integrations/meta/webhook/route";
import { POST as shareEvent } from "./share/[slug]/route";

/** A chunked body of `chunks` x 64 KB that counts how much was asked for. */
function streamed(chunks: number) {
  const state = { pulled: 0 };
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (state.pulled >= chunks) return controller.close();
      state.pulled += 1;
      controller.enqueue(new Uint8Array(64 * 1024).fill(97));
    },
  });
  const request = new Request("http://localhost/api/x", {
    method: "POST",
    body,
    duplex: "half",
  } as RequestInit);
  return { request, state };
}

describe("unauthenticated body limits", () => {
  it("client-errors stops early", async () => {
    const { request, state } = streamed(200);
    expect((await clientErrors(request)).status).toBe(413);
    expect(state.pulled).toBeLessThan(5);
    expect(mocked.report).not.toHaveBeenCalled();
  });

  it("the Meta webhook stops before checking a signature", async () => {
    const { request, state } = streamed(200);
    expect((await metaWebhook(request)).status).toBe(413);
    expect(state.pulled).toBeLessThan(25);
    expect(mocked.signature).not.toHaveBeenCalled();
  });

  it("a share event stops early", async () => {
    const { request, state } = streamed(200);
    const response = await shareEvent(request, { params: Promise.resolve({ slug: "abc" }) });
    expect(response.status).toBe(400);
    expect(state.pulled).toBeLessThan(5);
  });
});
