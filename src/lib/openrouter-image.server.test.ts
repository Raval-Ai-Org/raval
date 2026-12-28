import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setMediaSafetyClassifier } from "@/server/guardrails/media-safety.server";
import { setModerationClassifier } from "@/server/guardrails/moderation";

const usage = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[] }));
const background = vi.hoisted(() => ({ work: [] as (() => Promise<void>)[] }));
vi.mock("next/server", () => ({
  after: (work: () => Promise<void>) => background.work.push(work),
}));
vi.mock("@/server/ai/budget", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/ai/budget")>();
  return { ...actual, enforceBudget: vi.fn(async () => undefined) };
});
vi.mock("@/server/ai/metering", () => ({
  recordUsage: (row: Record<string, unknown>) => usage.rows.push(row),
}));

import { runWithScope } from "@/server/request-context";
import { AiGatewayError } from "./ai-gateway.server";
import { IMAGE_FLARE, IMAGE_RECRAFT, IMAGE_SUNBURST } from "./model-router.server";
import {
  aspectRatioFor,
  generateImage,
  imageGenerationStream,
  setImageTransport,
  startImageTask,
  checkImageTask,
  type ImageRequest,
} from "./openrouter-image.server";

const asUser = <T>(fn: () => Promise<T>) =>
  runWithScope({ userId: crypto.randomUUID(), route: "generate-image" }, fn);

let restore: (() => void) | null = null;
beforeEach(() => {
  setMediaSafetyClassifier(async () => ({ safe: true, categories: [] }));
  setModerationClassifier(async () => ({ safe: true, categories: [] }));
  usage.rows = [];
  background.work = [];
});
afterEach(() => {
  setMediaSafetyClassifier(null);
  setModerationClassifier(null);
  restore?.();
  restore = null;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function fakeImages(failFor: Record<string, AiGatewayError> = {}) {
  const calls: ImageRequest[] = [];
  restore = setImageTransport(async (req) => {
    calls.push(req);
    if (failFor[req.model]) throw failFor[req.model];
    return { b64: "iVBORw0KGgo=", mimeType: "image/png", model: req.model, costUsd: 0.021 };
  });
  return calls;
}

describe("OpenRouter image generation", () => {
  it("completes a Studio image with safe marketing labels in both safety checks", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
    setMediaSafetyClassifier(async () => ({ safe: true, categories: ["marketing_creative"] }));
    setModerationClassifier(async () => ({ safe: true, categories: ["marketing_content"] }));
    const calls = fakeImages();
    await asUser(async () => {
      const task = await startImageTask({
        prompt: "A business marketing poster",
        size: "1024x1024",
      });
      await background.work[0]();
      expect(await checkImageTask(task.taskId)).toMatchObject({ state: "success" });
    });
    expect(calls).toHaveLength(1);
  });
  it.each(["refusal", "safety_unavailable"])(
    "preserves %s through a background task",
    async (code) => {
      vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
      setMediaSafetyClassifier(async () => {
        if (code === "safety_unavailable") throw new Error("offline");
        return { safe: false, categories: ["deceptive_impersonation"] };
      });
      const calls = fakeImages();
      await asUser(async () => {
        const task = await startImageTask({ prompt: "A marketing poster", size: "1024x1024" });
        await background.work[0]();
        expect(await checkImageTask(task.taskId)).toMatchObject({
          state: "failed",
          code,
          retryable: code === "safety_unavailable",
        });
      });
      expect(calls).toHaveLength(0);
    },
  );
  it("routes everyday social images to Flare and meters OpenRouter's cost", async () => {
    const calls = fakeImages();
    const image = await asUser(() => generateImage({ prompt: "A tip for a social post" }));
    expect(calls[0]).toMatchObject({ model: IMAGE_FLARE, aspectRatio: "1:1" });
    expect(image).toMatchObject({ model: IMAGE_FLARE, route: "flare", cached: false });
    expect(usage.rows[0]).toMatchObject({
      provider: "openrouter",
      model: IMAGE_FLARE,
      estCostUsd: 0.021,
    });
  });

  it("routes premium work to Sunburst and falls back to Flare", async () => {
    const calls = fakeImages({
      [IMAGE_SUNBURST]: new AiGatewayError(503, "busy", "provider_error"),
    });
    const image = await asUser(() =>
      generateImage({
        prompt: "Premium product launch campaign poster",
        routing: { requiredQuality: "maximum" },
      }),
    );
    expect(calls.map((c) => c.model)).toEqual([IMAGE_SUNBURST, IMAGE_FLARE]);
    expect(calls[0].quality).toBe("high");
    expect(image.model).toBe(IMAGE_FLARE);
    expect(usage.rows.map((r) => r.status ?? "ok")).toEqual(["error", "ok"]);
  });

  it("stops at a failure another model would repeat (out of credits)", async () => {
    vi.stubEnv("KIE_API_KEY", "");
    const calls = fakeImages({
      [IMAGE_FLARE]: new AiGatewayError(402, "no credits", "insufficient_credits"),
    });
    await expect(asUser(() => generateImage({ prompt: "A post" }))).rejects.toMatchObject({
      code: "insufficient_credits",
    });
    expect(calls).toHaveLength(1);
  });

  it("hands a picture OpenRouter can't pay for to KIE instead of failing", async () => {
    vi.stubEnv("KIE_API_KEY", "kie-test");
    // Pictures pinned to OpenRouter (unset, they follow KIE whenever its key is set).
    vi.stubEnv("IMAGE_PROVIDER", "openrouter");
    // No live balance read and no pause left by an earlier test: OpenRouter is tried first.
    vi.stubEnv("OPENROUTER_API_KEY", "");
    const { clearImageFundsPause } = await import("@/server/ai/image-funds.server");
    await clearImageFundsPause();
    const calls = fakeImages({
      [IMAGE_FLARE]: new AiGatewayError(402, "no credits", "insufficient_credits"),
    });
    let first = true;
    restore?.();
    restore = setImageTransport(async (req) => {
      calls.push(req);
      if (first) {
        first = false;
        throw new AiGatewayError(402, "no credits", "insufficient_credits");
      }
      return { b64: "iVBORw0KGgo=", mimeType: "image/png", model: req.model, costUsd: 0.03 };
    });
    const image = await asUser(() => generateImage({ prompt: "A post when money is short" }));
    // OpenRouter refused; the same picture was drawn on KIE.
    expect(calls.map((c) => c.model)).toEqual([IMAGE_FLARE, IMAGE_FLARE]);
    expect(image.model).toBe(IMAGE_FLARE);
    expect(usage.rows.map((r) => [r.provider, r.status ?? "ok"])).toEqual([
      ["openrouter", "error"],
      ["kie", "ok"],
    ]);
    await clearImageFundsPause();
  });

  it("hands a picture KIE can't pay for to OpenRouter, once", async () => {
    vi.stubEnv("KIE_API_KEY", "kie-test");
    vi.stubEnv("OPENROUTER_API_KEY", "or-test");
    vi.stubEnv("IMAGE_PROVIDER", "kie");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 500 })),
    );
    const { clearImageFundsPause } = await import("@/server/ai/image-funds.server");
    await clearImageFundsPause();
    let calls = 0;
    let refusals = 1;
    restore = setImageTransport(async (req) => {
      calls += 1;
      if (calls <= refusals) throw new AiGatewayError(402, "no credits", "insufficient_credits");
      return { b64: "iVBORw0KGgo=", mimeType: "image/png", model: req.model, costUsd: 0.03 };
    });
    await asUser(() => generateImage({ prompt: "A post while KIE is empty" }));
    expect(usage.rows.map((r) => r.provider)).toEqual(["kie", "openrouter"]);
    await clearImageFundsPause();
    calls = 0;
    refusals = 9;
    await expect(
      asUser(() => generateImage({ prompt: "A post while both are empty" })),
    ).rejects.toMatchObject({ code: "insufficient_credits" });
    expect(calls).toBe(2);
    await clearImageFundsPause();
  });

  it("goes on to Flare when Recraft refuses the request", async () => {
    vi.stubEnv("IMAGE_MODEL_DEFAULT", IMAGE_RECRAFT);
    const calls = fakeImages({
      [IMAGE_RECRAFT]: new AiGatewayError(400, "bad field", "invalid_request"),
    });
    const image = await asUser(() => generateImage({ prompt: "A post" }));
    expect(calls.map((c) => c.model)).toEqual([IMAGE_RECRAFT, IMAGE_FLARE]);
    expect(image.model).toBe(IMAGE_FLARE);
  });

  it("draws Recraft picks with Flare while images run on KIE", async () => {
    vi.stubEnv("IMAGE_MODEL_DEFAULT", IMAGE_RECRAFT);
    vi.stubEnv("IMAGE_PROVIDER", "kie");
    const calls = fakeImages();
    const image = await asUser(() => generateImage({ prompt: "A post on KIE" }));
    expect(calls.map((c) => c.model)).toEqual([IMAGE_FLARE]);
    expect(usage.rows[0]).toMatchObject({ provider: "kie", model: IMAGE_FLARE });
    expect(image.model).toBe(IMAGE_FLARE);
  });

  it("keeps transparent design layers off Recraft", async () => {
    vi.stubEnv("IMAGE_MODEL_DEFAULT", IMAGE_RECRAFT);
    const calls = fakeImages();
    await asUser(() => generateImage({ prompt: "Design layer", background: "transparent" }));
    expect(calls[0]).toMatchObject({ model: IMAGE_FLARE, background: "transparent" });
  });

  it("edits with up to 4 references and requires one for an edit", async () => {
    const calls = fakeImages();
    const refs = [
      "https://a/1.png",
      "https://a/2.png",
      "https://a/3.png",
      "https://a/4.png",
      "https://a/5.png",
    ];
    await asUser(() =>
      generateImage({
        prompt: "Put the logo on the mug",
        routing: { referenceAssets: refs, editing: true },
      }),
    );
    expect(calls[0].references).toEqual(refs.slice(0, 4));
    await expect(
      asUser(() => generateImage({ prompt: "edit", routing: { editing: true } })),
    ).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("maps Studio's 4:5 portrait to the closest supported ratio", () => {
    expect(aspectRatioFor("1024x1280")).toBe("3:4");
    expect(aspectRatioFor("1024x1280", IMAGE_RECRAFT)).toBe("4:5");
    expect(aspectRatioFor("1792x1024")).toBe("16:9");
    expect(aspectRatioFor("1024x1792")).toBe("9:16");
  });

  it("serves a repeat from the per-tenant cache", async () => {
    const calls = fakeImages();
    await asUser(async () => {
      await generateImage({ prompt: "Same prompt" });
      const again = await generateImage({ prompt: "Same prompt" });
      expect(again.cached).toBe(true);
    });
    expect(calls).toHaveLength(1);
  });

  it("answers /api/generate-image with the same SSE event as before", async () => {
    fakeImages();
    const res = await asUser(() => imageGenerationStream({ prompt: "A post", size: "1792x1024" }));
    expect(res.headers.get("X-Creative-Model")).toBe(IMAGE_FLARE);
    const text = await res.text();
    expect(text).toContain("event: image_generation.completed");
    expect(JSON.parse(text.split("data: ")[1])).toEqual({
      b64_json: "iVBORw0KGgo=",
      mime_type: "image/png",
    });
  });

  it("sends the Images API body OpenRouter documents", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
    const fetchMock = vi.fn(async () =>
      Response.json({
        data: [{ b64_json: "AAAA", media_type: "image/png" }],
        usage: { cost: 0.05 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const image = await asUser(() =>
      generateImage({
        prompt: "Mug mockup",
        size: "1024x1280",
        routing: { referenceAssets: ["https://a/logo.png"] },
      }),
    );
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/images");
    expect(JSON.parse(String(init.body))).toMatchObject({
      model: IMAGE_FLARE,
      prompt: "Mug mockup",
      aspect_ratio: "3:4",
      n: 1,
      input_references: [{ type: "image_url", image_url: { url: "https://a/logo.png" } }],
    });
    expect(image.costUsd).toBe(0.05);
  });

  it("sends Recraft only the fields it accepts", async () => {
    vi.stubEnv("IMAGE_MODEL_DEFAULT", IMAGE_RECRAFT);
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
    const fetchMock = vi.fn(async () =>
      Response.json({ data: [{ b64_json: "AAAA", media_type: "image/png" }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const image = await asUser(() => generateImage({ prompt: "Poster", size: "1024x1280" }));
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      model: IMAGE_RECRAFT,
      prompt: "Poster",
      aspect_ratio: "4:5",
      n: 1,
    });
    expect(image.costUsd).toBe(0.035);
  });
});
