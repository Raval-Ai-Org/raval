// ai-provider.server.ts — which provider serves text, vision and pictures.
//
// Vercel AI Gateway is the default whenever AI_GATEWAY_API_KEY is set
// (2026-12-17: OpenRouter refused our cards); without it KIE (kie.ai) is, when
// KIE_API_KEY is set. AI_PROVIDER=openrouter is the instant rollback; IMAGE_PROVIDER still overrides pictures on its own.
// AI_PROVIDER=vercel sends text, vision and tool calls through Vercel AI Gateway
// with OpenRouter as the spare; pictures are not served there yet.
import "server-only";

export type AiProvider = "kie" | "openrouter" | "vercel";

export function aiProvider(): AiProvider {
  const chosen = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (chosen === "openrouter") return "openrouter";
  if (chosen === "vercel") return "vercel";
  if (chosen === "kie") return "kie";
  if (process.env.AI_GATEWAY_API_KEY?.trim()) return "vercel";
  return process.env.KIE_API_KEY?.trim() ? "kie" : "openrouter";
}

/**
 * Models that stay on KIE while text runs on OpenRouter (2026-11-28). From the
 * real bills, GPT-6.1 Sol costs about a quarter of OpenRouter's price on KIE,
 * and it only does analyst work nobody waits on per post (Brand DNA, strategy,
 * audience, campaign plans). Everything a post waits on stays on the faster
 * OpenRouter. AI_KIE_MODELS (comma list, or "none") overrides it.
 */
export const DEFAULT_KIE_TEXT_MODELS: readonly string[] = ["openai/gpt-6.1-sol"];

export function kieTextModels(): string[] {
  const raw = process.env.AI_KIE_MODELS?.trim();
  if (raw === undefined || raw === "") return [...DEFAULT_KIE_TEXT_MODELS];
  if (raw.toLowerCase() === "none") return [];
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

/** The provider a text request with this first model goes to. */
export function textProviderFor(primaryModel: string | undefined): AiProvider {
  const main = aiProvider();
  if (main === "kie") return "kie";
  if (!primaryModel || !process.env.KIE_API_KEY?.trim()) return main;
  return kieTextModels().includes(primaryModel) ? "kie" : main;
}

/** True when some text provider has a key (feature gates that need "AI is configured"). */
export function textAiConfigured(): boolean {
  const main = aiProvider();
  if (main === "kie") return Boolean(process.env.KIE_API_KEY?.trim());
  if (main === "vercel" && process.env.AI_GATEWAY_API_KEY?.trim()) return true;
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}
