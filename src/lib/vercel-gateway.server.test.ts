import { afterEach, describe, expect, it, vi } from "vitest";
import { sendCompletion } from "./ai-gateway.server";
import { textProviderFor } from "./ai-provider.server";
import { imageProvider } from "./kie-image.server";
import { fromVercelResponse, melloxModelId, toVercelBody } from "./vercel-gateway.server";

const answer = (model: string, extra: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ model, choices: [{ message: { content: "ready" } }], ...extra }), {
    status: 200,
  });

function stubEnv() {
  vi.stubEnv("AI_PROVIDER", "vercel");
  vi.stubEnv("AI_GATEWAY_API_KEY", "test-vercel-key");
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-v1-test");
  vi.stubEnv("KIE_API_KEY", "");
  vi.stubEnv("IMAGE_PROVIDER", "");
}

const body = { models: ["anthropic/claude-haiku-5.5", "openai/gpt-6-luna"], messages: [] };
const opts = { route: "test.route", timeoutMs: 5_000, retries: 0 };

describe("Vercel AI Gateway", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("turns the gateway body into Vercel's", () => {
    const sent = toVercelBody({
      models: ["z-ai/glm-5.3-flash", "openai/gpt-6-luna"],
      usage: { include: true },
      provider: { data_collection: "deny" },
      max_tokens: 100,
      messages: [
        {
          role: "system",
          content: [{ type: "text", text: "brand", cache_control: { type: "ephemeral" } }],
        },
      ],
    });
    expect(sent).toEqual({
      model: "zai/glm-5.3-flash",
      models: ["openai/gpt-6-luna"],
      max_tokens: 100,
      messages: [
        {
          role: "system",
          cache_control: { type: "ephemeral" },
          content: [{ type: "text", text: "brand" }],
        },
      ],
      providerOptions: { gateway: { disallowPromptTraining: true } },
    });
  });

  it("reads the cost and keeps Mellox's model id", () => {
    const json = fromVercelResponse({
      model: "zai/glm-5.3-flash",
      usage: { prompt_tokens: 5 },
      providerMetadata: { gateway: { cost: "0.0012" } },
    });
    expect(json.model).toBe("z-ai/glm-5.3-flash");
    expect(json.usage).toEqual({ prompt_tokens: 5, cost: 0.0012 });
    expect(melloxModelId("openai/gpt-6-luna")).toBe("openai/gpt-6-luna");
  });

  it("sends text to Vercel and leaves pictures where they were", async () => {
    stubEnv();
    const fetchMock = vi.fn(async () => answer("anthropic/claude-haiku-5.5"));
    vi.stubGlobal("fetch", fetchMock);
    const json = await sendCompletion(body, opts);
    expect(json._provider).toBe("vercel");
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toContain("ai-gateway.vercel.sh");
    expect(textProviderFor("openai/gpt-6-luna")).toBe("vercel");
    expect(imageProvider()).toBe("openrouter");
  });

  it("answers through OpenRouter when Vercel has no credit", async () => {
    stubEnv();
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(String(url));
        return String(url).includes("vercel")
          ? new Response(JSON.stringify({ error: { message: "no credit" } }), { status: 402 })
          : answer("anthropic/claude-haiku-5.5");
      }),
    );
    const json = await sendCompletion(body, opts);
    expect(json._provider).toBe("openrouter");
    expect(urls).toHaveLength(2);
    expect(urls[1]).toContain("openrouter.ai");
  });

  it("keeps a transcription on OpenRouter", async () => {
    stubEnv();
    const fetchMock = vi.fn(async () => answer("google/gemini-3.8-flash"));
    vi.stubGlobal("fetch", fetchMock);
    const audio = {
      models: ["google/gemini-3.8-flash"],
      messages: [{ role: "user", content: [{ type: "input_audio" }] }],
    };
    expect((await sendCompletion(audio, opts))._provider).toBe("openrouter");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
