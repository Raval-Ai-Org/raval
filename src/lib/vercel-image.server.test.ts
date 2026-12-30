import { afterEach, describe, expect, it, vi } from "vitest";
import { imageProvider } from "./kie-image.server";
import { vercelImage } from "./vercel-image.server";

const request = {
  model: "openai/gpt-image-2.5-flare",
  prompt: "a poster",
  aspectRatio: "3:4",
  quality: "high" as const,
  references: [] as string[],
};

describe("Vercel pictures", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("follows AI_PROVIDER when IMAGE_PROVIDER is unset", () => {
    vi.stubEnv("AI_PROVIDER", "vercel");
    vi.stubEnv("IMAGE_PROVIDER", "");
    expect(imageProvider()).toBe("vercel");
    vi.stubEnv("IMAGE_PROVIDER", "openrouter");
    expect(imageProvider()).toBe("openrouter");
  });

  it("asks for the picture and reads the real cost", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-vercel-key");
    const fetch = vi.fn(async () =>
      Response.json({
        data: [{ b64_json: "aGVsbG8=" }],
        providerMetadata: { gateway: { cost: "0.041" } },
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const image = await vercelImage(request);
    expect(image.costUsd).toBe(0.041);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://ai-gateway.vercel.sh/v1/images/generations");
    expect(JSON.parse(String(init.body))).toMatchObject({
      size: "1152x1536",
      quality: "high",
      providerOptions: { gateway: { disallowPromptTraining: true } },
    });
  });
});
