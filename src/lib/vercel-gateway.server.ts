// vercel-gateway.server.ts — text, vision and tool calls through Vercel AI
// Gateway (AI_PROVIDER=vercel). The gateway builds one OpenRouter-shaped body;
// this file turns it into Vercel's and turns the answer back, so route plans,
// metering and the tool loop stay the same. Pictures are in vercel-image.server.ts.
import "server-only";
import { fetchWithRetry, fetchWithTimeout } from "@/server/upstream";
import { AiGatewayError, type TransportOpts } from "./ai-gateway.server";

export const VERCEL_BASE = "https://ai-gateway.vercel.sh/v1";

/** Mellox keeps OpenRouter's model ids; these creators are spelled differently. */
const CREATOR_ALIASES: Record<string, string> = { "z-ai": "zai" };

export function vercelModelId(id: string): string {
  const [creator, ...rest] = id.split("/");
  const alias = CREATOR_ALIASES[creator];
  return alias && rest.length ? `${alias}/${rest.join("/")}` : id;
}

export function melloxModelId(id: string): string {
  const [creator, ...rest] = id.split("/");
  const own = Object.keys(CREATOR_ALIASES).find((key) => CREATOR_ALIASES[key] === creator);
  return own && rest.length ? `${own}/${rest.join("/")}` : id;
}

export function getVercelKey(): string {
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  if (!key) {
    throw new AiGatewayError(
      503,
      "AI service is not configured. Set AI_GATEWAY_API_KEY on the server.",
      "missing_api_key",
    );
  }
  return key;
}

type Part = Record<string, unknown> & { cache_control?: unknown };

/** Vercel reads Anthropic's cache mark on the message, not on a content part. */
function withMessageCacheMark(message: unknown): unknown {
  const m = message as { content?: unknown };
  if (!Array.isArray(m?.content)) return message;
  const parts = m.content as Part[];
  const mark = parts.find((part) => part.cache_control)?.cache_control;
  if (!mark) return message;
  return {
    ...(m as object),
    cache_control: mark,
    content: parts.map(({ cache_control: _mark, ...part }) => part),
  };
}

/**
 * OpenRouter body → Vercel body. `data_collection: "deny"` becomes
 * `disallowPromptTraining`. Vercel has no equal of `require_parameters` or
 * `quantizations`, so those are left out.
 */
export function toVercelBody(body: Record<string, unknown>): Record<string, unknown> {
  const { models, provider: _provider, usage: _usage, messages, ...rest } = body;
  const [primary, ...fallbacks] = (Array.isArray(models) ? models : []).map((id) =>
    vercelModelId(String(id)),
  );
  return {
    ...rest,
    model: primary,
    ...(fallbacks.length ? { models: fallbacks } : {}),
    messages: Array.isArray(messages) ? messages.map(withMessageCacheMark) : messages,
    providerOptions: { gateway: { disallowPromptTraining: true } },
  };
}

type VercelMeta = { gateway?: { cost?: unknown } };
type VercelMessage = { providerMetadata?: VercelMeta; provider_metadata?: VercelMeta };
/** The parts of a Vercel reply this file reads. */
export type VercelPayload = VercelMessage & {
  model?: unknown;
  usage?: Record<string, unknown>;
  choices?: Array<{ message?: VercelMessage; delta?: VercelMessage }>;
};

/** Vercel reports what a call cost as text, under its gateway metadata. */
export function vercelCost(payload: unknown): number | undefined {
  const json = payload as VercelPayload | null | undefined;
  const message = json?.choices?.[0]?.message ?? json?.choices?.[0]?.delta;
  const raw = [
    json?.providerMetadata,
    json?.provider_metadata,
    message?.providerMetadata,
    message?.provider_metadata,
  ].find((meta) => meta?.gateway?.cost != null)?.gateway?.cost;
  const cost = raw == null ? NaN : Number(raw);
  return Number.isFinite(cost) && cost >= 0 ? cost : undefined;
}

/** Puts the model id and cost where the rest of the gateway reads them. */
export function fromVercelResponse<T extends VercelPayload | null | undefined>(json: T): T {
  if (!json) return json;
  if (typeof json.model === "string") json.model = melloxModelId(json.model);
  const cost = vercelCost(json);
  if (cost != null) json.usage = { ...json.usage, cost };
  return json;
}

export function mapVercelError(status: number, raw: string): AiGatewayError {
  let message = "";
  try {
    const error = (JSON.parse(raw) as { error?: unknown }).error;
    message = typeof error === "string" ? error : ((error as { message?: string })?.message ?? "");
  } catch {
    message = raw;
  }
  const detail = (message || raw || "").slice(0, 300);
  if (status === 401)
    return new AiGatewayError(
      401,
      "Vercel rejected the API key. Update AI_GATEWAY_API_KEY.",
      "invalid_api_key",
    );
  if (status === 402)
    return new AiGatewayError(
      402,
      "Vercel AI Gateway is out of credits, or a budget was reached.",
      "insufficient_credits",
    );
  if (status === 429)
    return new AiGatewayError(
      429,
      "AI rate limit reached. Please try again in a moment.",
      "rate_limited",
    );
  if (status === 403)
    return new AiGatewayError(403, `Vercel refused this request: ${detail}`, "provider_forbidden");
  if (status === 404)
    return new AiGatewayError(503, `Vercel can't serve this model: ${detail}`, "no_endpoints");
  if (/context length|context window/i.test(detail))
    return new AiGatewayError(
      413,
      "The request is larger than the model's context window.",
      "context_exceeded",
    );
  if (status >= 500)
    return new AiGatewayError(502, detail || "AI provider error", "provider_error");
  return new AiGatewayError(status || 502, detail || "AI provider error", "invalid_request");
}

function headers(): Record<string, string> {
  return { Authorization: `Bearer ${getVercelKey()}`, "Content-Type": "application/json" };
}

const transportError = ({ kind, detail }: { kind: string; detail: string }) =>
  kind === "timeout"
    ? new AiGatewayError(504, "AI provider timed out. Please retry.", "timeout")
    : new AiGatewayError(502, `Network error contacting AI provider: ${detail}`, "network_error");

export async function vercelTransport(
  body: Record<string, unknown>,
  opts: TransportOpts,
): Promise<any> {
  const res = await fetchWithRetry(
    `${VERCEL_BASE}/chat/completions`,
    { method: "POST", headers: headers(), body: JSON.stringify(toVercelBody(body)) },
    {
      timeoutMs: opts.timeoutMs,
      retries: opts.retries,
      retryOnTimeout: opts.retryOnTimeout,
      retryableStatuses: [429, 500, 502, 503, 504, 529],
      onTransportError: transportError,
    },
  );
  if (!res.ok) {
    const error = mapVercelError(res.status, await res.text().catch(() => ""));
    console.error("Vercel AI request failed", {
      route: opts.route,
      models: body.models,
      status: res.status,
      code: error.code,
    });
    throw error;
  }
  let json: VercelPayload | undefined;
  try {
    json = await res.json();
  } catch {
    throw new AiGatewayError(502, "AI provider returned malformed JSON.", "malformed_response");
  }
  if (!json?.choices?.[0]?.message) {
    throw new AiGatewayError(502, "AI provider returned no completion.", "malformed_response");
  }
  return fromVercelResponse(json);
}

/** A streaming reply in OpenAI's SSE shape; the timeout is to the first byte. */
export async function vercelStream(
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<ReadableStream<Uint8Array>> {
  const res = await fetchWithTimeout(
    `${VERCEL_BASE}/chat/completions`,
    { method: "POST", headers: headers(), body: JSON.stringify(toVercelBody(body)) },
    { timeoutMs, onTransportError: transportError },
  );
  if (!res.ok || !res.body) {
    throw mapVercelError(res.status, await res.text().catch(() => ""));
  }
  return res.body;
}
