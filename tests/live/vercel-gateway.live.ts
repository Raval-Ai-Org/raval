// Real calls through Mellox's own Vercel transport (a few cents at most).
// Needs AI_GATEWAY_API_KEY: npm run test:live -- tests/live/vercel-gateway.live.ts
import { describe, expect, it } from "vitest";
import { sendCompletion } from "@/lib/ai-gateway.server";
import { vercelTransport } from "@/lib/vercel-gateway.server";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env: the suite skips below.
}

const MODELS = [
  "anthropic/claude-haiku-5.5",
  "anthropic/claude-sonnet-5.5",
  "openai/gpt-6-luna",
  "openai/gpt-6.1-sol",
  "google/gemini-3.8-flash",
  "deepseek/deepseek-v4.1-flash",
  "z-ai/glm-5.3-flash",
];

describe.skipIf(!process.env.AI_GATEWAY_API_KEY)("Vercel AI Gateway (live)", () => {
  it.each(MODELS)(
    "%s answers in JSON and reports a cost",
    async (model) => {
      const started = Date.now();
      const json = await vercelTransport(
        {
          models: [model],
          max_tokens: 2_000,
          messages: [{ role: "user", content: 'Reply with this JSON: {"ok": true}' }],
          response_format: { type: "json_object" },
          reasoning: { effort: "low", exclude: true },
        },
        { route: "live.vercel", timeoutMs: 90_000, retries: 0 },
      );
      console.log(model, `${Date.now() - started} ms`, "cost", json.usage?.cost);
      expect(json.choices[0].message.content).toContain("ok");
      expect(json.usage?.cost).toBeGreaterThanOrEqual(0);
    },
    120_000,
  );
});

describe.skipIf(!process.env.AI_GATEWAY_API_KEY)("Vercel as the main provider (live)", () => {
  it("answers even when Vercel refuses (no card or no credit)", async () => {
    process.env.AI_PROVIDER = "vercel";
    const json = await sendCompletion(
      {
        models: ["anthropic/claude-haiku-5.5"],
        max_tokens: 64,
        messages: [{ role: "user", content: "Reply with the word ready." }],
      },
      { route: "live.vercel", timeoutMs: 90_000, retries: 0 },
    );
    console.log("answered by", json._provider);
    expect(json.choices[0].message.content).toMatch(/ready/i);
  }, 120_000);
});
