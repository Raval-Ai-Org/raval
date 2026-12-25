import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const kie = vi.hoisted(() => ({ calls: 0, fail: null as Error | null }));

vi.mock("./kie-chat.server", () => ({
  completionAsSse: vi.fn(
    (answer: any) =>
      new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: answer.choices[0].message.content } }] })}\n\n`,
      ).body,
  ),
  kieTransport: vi.fn(async () => {
    kie.calls += 1;
    if (kie.fail) throw kie.fail;
    return { model: "kie", choices: [{ message: { role: "assistant", content: "from kie" } }] };
  }),
}));

import {
  AiGatewayError,
  answeredBy,
  chatCompletionStream,
  sendCompletion,
} from "./ai-gateway.server";

const opts = { route: "studio.captions", timeoutMs: 5_000, retries: 0 };
const body = { models: ["anthropic/claude-haiku-5.5"], messages: [] };

function openRouterAnswers(status: number, payload: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(payload), { status })),
  );
}

beforeEach(() => {
  kie.calls = 0;
  kie.fail = null;
  vi.stubEnv("AI_PROVIDER", "openrouter");
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
  vi.stubEnv("KIE_API_KEY", "kie-test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendCompletion on OpenRouter", () => {
  it("answers from OpenRouter when it can", async () => {
    openRouterAnswers(200, { choices: [{ message: { role: "assistant", content: "fast" } }] });
    const json = await sendCompletion(body, opts);
    expect(json.choices[0].message.content).toBe("fast");
    expect(kie.calls).toBe(0);
  });

  it("sends the request once to KIE when OpenRouter is out of credits", async () => {
    openRouterAnswers(402, { error: { code: 402, message: "Insufficient credits" } });
    const json = await sendCompletion(body, opts);
    expect(json.choices[0].message.content).toBe("from kie");
    expect(kie.calls).toBe(1);
  });

  it("does not use KIE for other OpenRouter errors", async () => {
    openRouterAnswers(400, { error: { code: 400, message: "bad request" } });
    await expect(sendCompletion(body, opts)).rejects.toBeInstanceOf(AiGatewayError);
    expect(kie.calls).toBe(0);
  });

  it("keeps the 402 when KIE has no key", async () => {
    vi.stubEnv("KIE_API_KEY", "");
    openRouterAnswers(402, { error: { code: 402, message: "Insufficient credits" } });
    await expect(sendCompletion(body, opts)).rejects.toMatchObject({
      code: "insufficient_credits",
    });
    expect(kie.calls).toBe(0);
  });
});

describe("a chat reply when the balances are empty", () => {
  const chat = () =>
    chatCompletionStream({ route: "chat", messages: [{ role: "user", content: "hi" }] });

  it.each([
    ["openrouter", 1],
    ["vercel", 2],
  ])("goes once to KIE and still streams (%s first)", async (provider, calls) => {
    vi.stubEnv("AI_PROVIDER", provider);
    vi.stubEnv("AI_GATEWAY_API_KEY", "test");
    openRouterAnswers(402, { error: { code: 402, message: "Insufficient credits" } });
    const response = await chat();
    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    expect(await response.text()).toContain("from kie");
    expect(kie.calls).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(calls);
  });

  it("does not use KIE for other errors, or without a key", async () => {
    openRouterAnswers(500, { error: { code: 500, message: "down" } });
    await expect(chat()).rejects.toMatchObject({ code: "provider_error" });
    vi.stubEnv("KIE_API_KEY", "");
    openRouterAnswers(402, { error: { code: 402, message: "Insufficient credits" } });
    await expect(chat()).rejects.toMatchObject({ code: "insufficient_credits" });
    expect(kie.calls).toBe(0);
  });
});

describe("models kept on KIE while OpenRouter is the main provider", () => {
  const sol = { models: ["openai/gpt-6.1-sol", "google/gemini-3.8-flash"], messages: [] };

  it("sends GPT-6.1 Sol to KIE and says so", async () => {
    openRouterAnswers(200, { choices: [{ message: { role: "assistant", content: "or" } }] });
    const json = await sendCompletion(sol, opts);
    expect(json.choices[0].message.content).toBe("from kie");
    expect(answeredBy(json)).toBe("kie");
  });

  it("answers through OpenRouter when KIE fails", async () => {
    kie.fail = new AiGatewayError(502, "Internal error", "provider_error");
    openRouterAnswers(200, { choices: [{ message: { role: "assistant", content: "or" } }] });
    const json = await sendCompletion(sol, opts);
    expect(json.choices[0].message.content).toBe("or");
    expect(answeredBy(json)).toBe("openrouter");
  });

  it("never repeats a KIE timeout the caller asked not to repeat", async () => {
    kie.fail = new AiGatewayError(504, "timed out", "timeout");
    openRouterAnswers(200, { choices: [{ message: { role: "assistant", content: "or" } }] });
    await expect(sendCompletion(sol, { ...opts, retryOnTimeout: false })).rejects.toMatchObject({
      code: "timeout",
    });
  });

  it("gives the main provider one try after a KIE timeout when the caller allows it", async () => {
    kie.fail = new AiGatewayError(504, "timed out", "timeout");
    openRouterAnswers(503, { error: { code: 503, message: "busy" } });
    await expect(
      sendCompletion(sol, { ...opts, retries: 2, retryOnTimeout: false, spareOnTimeout: true }),
    ).rejects.toBeInstanceOf(AiGatewayError);
    expect(kie.calls).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("AI_KIE_MODELS=none keeps every model on OpenRouter", async () => {
    vi.stubEnv("AI_KIE_MODELS", "none");
    openRouterAnswers(200, { choices: [{ message: { role: "assistant", content: "or" } }] });
    const json = await sendCompletion(sol, opts);
    expect(json.choices[0].message.content).toBe("or");
    expect(kie.calls).toBe(0);
  });
});
