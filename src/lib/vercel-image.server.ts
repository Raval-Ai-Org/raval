// vercel-image.server.ts — pictures through Vercel AI Gateway (IMAGE_PROVIDER=vercel,
// or unset with AI_PROVIDER=vercel). The OpenAI Images API: generations for a
// prompt alone, edits with `images` for reference photos.
import "server-only";
import { fetchWithRetry } from "@/server/upstream";
import { round6, unitPrice } from "@/server/ai/pricing";
import { normalizeReferenceImages } from "./image-reference.server";
import { AiGatewayError } from "./ai-gateway.server";
import {
  getVercelKey,
  mapVercelError,
  VERCEL_BASE,
  vercelCost,
  type VercelPayload,
} from "./vercel-gateway.server";
import type { GeneratedImage, ImageRequest } from "./openrouter-image.server";

const TIMEOUT_MS = 150_000;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/** GPT Image sizes for Studio's shapes (both sides in steps of 16). */
const SIZES: Record<string, string> = {
  "1:1": "1024x1024",
  "16:9": "1536x864",
  "9:16": "864x1536",
  "3:4": "1152x1536",
  "4:5": "1024x1280",
  "2:3": "1024x1536",
};

export async function vercelImage(req: ImageRequest): Promise<GeneratedImage> {
  const references = req.references.length ? await normalizeReferenceImages(req.references) : [];
  const res = await fetchWithRetry(
    `${VERCEL_BASE}/images/${references.length ? "edits" : "generations"}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${getVercelKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: req.model,
        prompt: req.prompt.slice(0, 10_000),
        size: SIZES[req.aspectRatio] ?? SIZES["1:1"],
        quality: req.quality,
        background: req.background ?? "opaque",
        output_format: "png",
        n: 1,
        ...(references.length ? { images: references.map((url) => ({ image_url: url })) } : {}),
        providerOptions: { gateway: { disallowPromptTraining: true } },
      }),
    },
    {
      timeoutMs: TIMEOUT_MS,
      retries: 1,
      // A timed-out image may already be billed.
      retryOnTimeout: false,
      retryableStatuses: [429, 502, 503, 529],
      onTransportError: ({ kind, detail }) =>
        kind === "timeout"
          ? new AiGatewayError(504, "Image generation timed out. Please retry.", "timeout")
          : new AiGatewayError(
              502,
              `Network error contacting the image provider: ${detail}`,
              "network_error",
            ),
    },
  );
  if (!res.ok) throw mapVercelError(res.status, await res.text().catch(() => ""));
  let json:
    | (VercelPayload & {
        data?: Array<{ b64_json?: unknown }>;
        usage?: { input_tokens?: unknown; output_tokens?: unknown };
      })
    | undefined;
  try {
    json = await res.json();
  } catch {
    throw new AiGatewayError(
      502,
      "The image provider returned malformed JSON.",
      "malformed_response",
    );
  }
  const b64 = typeof json?.data?.[0]?.b64_json === "string" ? json.data[0].b64_json : "";
  if (!b64)
    throw new AiGatewayError(502, "The image provider returned no image.", "empty_response");
  if (Math.floor((b64.length * 3) / 4) > MAX_IMAGE_BYTES) {
    throw new AiGatewayError(502, "The generated image is too large to accept.", "too_large");
  }
  const count = (value: unknown) => (Number(value) > 0 ? Math.round(Number(value)) : undefined);
  return {
    b64,
    mimeType: "image/png",
    model: req.model,
    costUsd: round6(
      vercelCost(json) ??
        unitPrice(/sunburst/i.test(req.model) ? "openrouter:image:premium" : "openrouter:image"),
    ),
    inputTokens: count(json?.usage?.input_tokens),
    outputTokens: count(json?.usage?.output_tokens),
  };
}
