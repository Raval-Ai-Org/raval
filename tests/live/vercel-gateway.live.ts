// Real calls through Mellox's own Vercel transport (a few cents at most).
// Needs AI_GATEWAY_API_KEY: npm run test:live -- tests/live/vercel-gateway.live.ts
import { describe, expect, it } from "vitest";
import { sendCompletion } from "@/lib/ai-gateway.server";
import { vercelTransport } from "@/lib/vercel-gateway.server";
import { vercelImage } from "@/lib/vercel-image.server";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env: the suite skips below.
}

const MODELS = [
  "anthropic/claude-haiku-5.5",
  "anthropic/claude-sonnet-5.6",
  "openai/gpt-6-luna",
  "google/gemini-4-carbon",
  "google/gemini-3.8-flash",
  "deepseek/deepseek-v4.1-flash-1017",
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

describe.skipIf(!process.env.AI_GATEWAY_API_KEY)("Vercel pictures (live)", () => {
  it("draws a picture, then edits it from a reference", async () => {
    const request = {
      model: "openai/gpt-image-2.5-flare",
      aspectRatio: "3:4",
      references: [] as string[],
    };
    let started = Date.now();
    const first = await vercelImage({
      ...request,
      quality: "medium",
      prompt: 'A clean poster of a coffee cup with the words "Fresh every morning".',
    });
    console.log("picture", `${Date.now() - started} ms`, "cost", first.costUsd);
    started = Date.now();
    const edited = await vercelImage({
      ...request,
      quality: "low",
      prompt: "Keep this picture and make the background dark green.",
      references: [`data:${first.mimeType};base64,${first.b64}`],
    });
    console.log("edit", `${Date.now() - started} ms`, "cost", edited.costUsd);
    const out = process.env.LIVE_PICTURE_DIR;
    if (out) {
      const { writeFileSync } = await import("node:fs");
      writeFileSync(`${out}/vercel-picture.png`, Buffer.from(first.b64, "base64"));
      writeFileSync(`${out}/vercel-edit.png`, Buffer.from(edited.b64, "base64"));
    }
    expect(edited.b64.length).toBeGreaterThan(1_000);
  }, 320_000);
});
