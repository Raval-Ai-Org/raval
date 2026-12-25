import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Timeouts, degraded cut-offs, stopped replies and the chat's cache mark, on
// the real gateway and transports with a stubbed fetch (no network).
const state = vi.hoisted(() => ({ rows: [] as any[], mode: "ok" }));
vi.mock("@/server/ai/budget", async (original) => ({
  ...((await original()) as object),
  checkBudget: async () => ({ mode: state.mode }),
}));
vi.mock("@/server/ai/metering", () => ({ recordUsage: (row: unknown) => state.rows.push(row) }));
vi.mock("@/server/platform/routing-overrides.server", () => ({
  refreshRoutingOverrides: async () => {},
  routingOverrideFor: () => undefined,
}));
vi.mock("@/server/guardrails/events", () => ({ logGuardrailEvent: () => {} }));

import {
  CHAT_INPUT_CHARS,
  chatCompletion,
  chatCompletionStream,
  llmJson,
  trimMessages,
  type ChatMessage,
} from "./ai-gateway.server";
import { chatSystem } from "@/lib/ai/prompts/library";

type Sent = { host: string; body: any };
let sent: Sent[] = [];

function stubFetch(answer: (host: string, init: RequestInit) => Promise<Response> | Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const host = new URL(String(url)).host;
      sent.push({ host, body: JSON.parse(String(init.body)) });
      return answer(host, init);
    }),
  );
}
const hosts = () => sent.map((call) => call.host);
const hang = (_host: string, init: RequestInit) =>
  new Promise<Response>((_, reject) =>
    init.signal?.addEventListener("abort", () =>
      reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
    ),
  );
const ok = (content: string, finish = "stop") =>
  new Response(JSON.stringify({ choices: [{ finish_reason: finish, message: { content } }] }));
const user: ChatMessage[] = [{ role: "user", content: "json please" }];
const VERCEL = "ai-gateway.vercel.sh";
const OPENROUTER = "openrouter.ai";

beforeEach(() => {
  sent = [];
  state.rows = [];
  state.mode = "ok";
  vi.stubEnv("AI_PROVIDER", "vercel");
  vi.stubEnv("AI_GATEWAY_API_KEY", "test");
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
  vi.stubEnv("KIE_API_KEY", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a timed-out call", () => {
  const call = (extra: object) =>
    chatCompletion({
      route: "studio.social",
      messages: user,
      timeoutMs: 20,
      noCache: true,
      retryOnTimeout: false,
      ...extra,
    });

  it("gets one try on the spare: two calls at most", async () => {
    stubFetch(hang);
    await expect(call({ spareOnTimeout: true })).rejects.toMatchObject({ code: "timeout" });
    expect(hosts()).toEqual([VERCEL, OPENROUTER]);
  });

  it("is answered by the spare when it can", async () => {
    stubFetch((host, init) => (host === VERCEL ? hang(host, init) : ok("spare")));
    const json = await call({ spareOnTimeout: true });
    expect(json.choices[0].message.content).toBe("spare");
  });

  it("gives the spare no retry of its own", async () => {
    stubFetch((host, init) =>
      host === VERCEL ? hang(host, init) : new Response("{}", { status: 503 }),
    );
    await expect(call({ spareOnTimeout: true })).rejects.toBeTruthy();
    expect(hosts()).toEqual([VERCEL, OPENROUTER]);
  });

  it("stays at one call without spareOnTimeout (llmText)", async () => {
    stubFetch(hang);
    await expect(call({})).rejects.toMatchObject({ code: "timeout" });
    expect(hosts()).toEqual([VERCEL]);
  });

  it("still retries a 503 on the same provider", async () => {
    let n = 0;
    stubFetch(() => (++n === 1 ? new Response("{}", { status: 503 }) : ok("second")));
    const json = await call({ spareOnTimeout: true });
    expect(json.choices[0].message.content).toBe("second");
    expect(hosts()).toEqual([VERCEL, VERCEL]);
  });
});

describe("a cut-off structured answer", () => {
  const ask = () =>
    llmJson({
      route: "strategy.generate",
      system: "json",
      user: "u",
      outputSchema: {},
      fallback: { fell: "back" },
    });

  it("is not asked again past the spend ceiling, where the cap cannot grow", async () => {
    state.mode = "degrade";
    stubFetch(() => ok("{", "length"));
    expect(await ask()).toEqual({ fell: "back" });
    expect(sent).toHaveLength(1);
  });

  it("is asked again with more room otherwise", async () => {
    vi.stubEnv("AI_KIE_MODELS", "none");
    stubFetch(() => ok("{", "length"));
    await ask();
    expect(sent).toHaveLength(2);
    expect(sent[1].body.max_tokens).toBeGreaterThan(sent[0].body.max_tokens);
  });
});

describe("the chat stream", () => {
  const frame = (payload: unknown) =>
    new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);

  it("records a reply the person stops, once, with estimated tokens", async () => {
    let cancelled = false;
    stubFetch(
      () =>
        new Response(
          new ReadableStream({
            start: (c) => c.enqueue(frame({ choices: [{ delta: { content: "hello you" } }] })),
            cancel: () => {
              cancelled = true;
            },
          }),
        ),
    );
    const response = await chatCompletionStream({
      route: "chat",
      messages: [{ role: "user", content: "x".repeat(4_000) }],
    });
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    await vi.waitFor(() => expect(state.rows).toHaveLength(1));
    expect(cancelled).toBe(true);
    expect(state.rows[0]).toMatchObject({ route: "chat", inputTokens: 1_000, outputTokens: 3 });
    expect(state.rows[0].estCostUsd).toBeGreaterThan(0);
  });

  it("keeps the provider's own figures when a reply finishes", async () => {
    stubFetch(
      () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(frame({ choices: [{ delta: { content: "hi" } }] }));
              c.enqueue(
                frame({
                  choices: [],
                  usage: { prompt_tokens: 7, completion_tokens: 2, cost: 0.5 },
                }),
              );
              c.close();
            },
          }),
        ),
    );
    await (await chatCompletionStream({ route: "chat", messages: user })).text();
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0]).toMatchObject({ inputTokens: 7, outputTokens: 2, estCostUsd: 0.5 });
  });

  it.each([
    ["an error chunk", { error: { code: 502, message: "upstream died" }, choices: [] }],
    ["finish_reason error", { choices: [{ delta: { content: "" }, finish_reason: "error" }] }],
  ])("fails the reply on %s part-way, and records it as an error", async (_, broken) => {
    stubFetch(
      () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(frame({ choices: [{ delta: { content: "Your best post was" } }] }));
              c.enqueue(frame(broken));
              c.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
              c.close();
            },
          }),
        ),
    );
    const response = await chatCompletionStream({ route: "chat", messages: user });
    await expect(response.text()).rejects.toMatchObject({ code: "provider_error" });
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0]).toMatchObject({ status: "error", outputTokens: 5 });
  });

  const system = chatSystem({ tools: true });
  const turn = (context: string): ChatMessage[] => [
    { role: "system", content: system },
    { role: "system", content: context },
    { role: "user", content: "hi" },
  ];
  const textOf = (message: any) =>
    typeof message.content === "string"
      ? message.content
      : message.content.map((part: any) => part.text).join("");
  const isMarked = (message: any) => JSON.stringify(message).includes('"cache_control"');

  it.each([
    ["vercel", VERCEL],
    ["openrouter", OPENROUTER],
  ])("on %s the cache mark sits before the context that changes", async (provider, host) => {
    vi.stubEnv("AI_PROVIDER", provider);
    stubFetch(() => new Response("data: [DONE]\n\n"));
    for (const context of ["context for one question", "another context"]) {
      await chatCompletionStream({
        route: "chat.pro",
        messages: turn(context),
        tools: [{ type: "function", function: { name: "t", parameters: {} } }],
        cacheBreakpoint: 0,
      });
    }
    expect(hosts()).toEqual([host, host]);
    const [one, two] = sent.map((call) => call.body);
    for (const body of [one, two]) {
      expect(body.messages.map(isMarked)).toEqual([true, false, false]);
    }
    // Everything up to the mark is the same for both questions; the words are untouched.
    expect(one.tools).toEqual(two.tools);
    expect(one.messages[0]).toEqual(two.messages[0]);
    expect(one.messages.map(textOf)).toEqual([system, "context for one question", "hi"]);
  });
});

describe("the chat input budget", () => {
  it("leaves memory, style and web research whole for a filled-in brand", () => {
    const messages: ChatMessage[] = [
      { role: "system", content: chatSystem({ tools: true }) },
      ...[6_000, 2_000, 1_500, 3_000].map((n) => ({
        role: "system" as const,
        content: "b".repeat(n),
      })),
      { role: "user", content: "hi" },
    ];
    expect(trimMessages(messages, CHAT_INPUT_CHARS)).toEqual(messages);
    expect(trimMessages(messages)).not.toEqual(messages);
  });

  it("is what the chat route sends, while the price is still judged on 16,000", () => {
    const route = readFileSync("src/app/api/chat/route.ts", "utf8");
    expect(route).toContain("inputChars: opts.inputChars ?? CHAT_INPUT_CHARS");
    expect(route).toMatch(/const inputChars = Math\.min\(\s*16_000,/);
    expect(route).toContain("cacheBreakpoint: 0,");
  });
});
