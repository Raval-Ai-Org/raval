// provider-funds.server.ts — how much money is left at each AI provider, and
// whether Mellox can make anything with it.
//
// Why this exists: from 26 November to 22 December 2026 every balance was empty
// and nobody knew. The picture check trusted KIE whenever its key was set,
// without reading its balance, so jobs kept starting and failing, and people
// were told it was "a few minutes".
//
// Balances are free reads, cached for a minute. Every check fails open: a
// balance that can't be read never blocks work and never sends an alert.
import "server-only";
import { aiProvider } from "@/lib/ai-provider.server";
import { cache } from "@/server/cache/store";

export type FundedProvider = "openrouter" | "kie" | "vercel";

const BALANCE_SECONDS = 60;
const READ_TIMEOUT_MS = 5_000;
/** At or under this no provider answers even a short text request. */
const EMPTY_USD = 0.01;
const DEFAULT_LOW_USD = 10;

export const PROVIDER_LABEL: Record<FundedProvider, string> = {
  openrouter: "OpenRouter",
  kie: "KIE",
  vercel: "Vercel AI Gateway",
};

const TOP_UP: Record<FundedProvider, string> = {
  openrouter: "https://openrouter.ai/settings/credits",
  kie: "https://kie.ai/billing",
  vercel: "https://vercel.com/dashboard/ai-gateway",
};

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function amount(name: string, fallback: number): number {
  const raw = env(name);
  const value = Number(raw);
  return raw && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function keyFor(provider: FundedProvider): string {
  if (provider === "kie") return env("KIE_API_KEY");
  if (provider === "vercel") return env("AI_GATEWAY_API_KEY");
  return env("OPENROUTER_MANAGEMENT_API_KEY") || env("OPENROUTER_API_KEY");
}

const balanceKey = (provider: FundedProvider) => `provider-funds:${provider}`;

/** Forget a cached balance, so the next check reads the real one. */
export async function forgetBalance(provider: FundedProvider): Promise<void> {
  await cache.del(balanceKey(provider)).catch(() => {});
}

async function readBalance(provider: FundedProvider, key: string): Promise<number | null> {
  const url = {
    openrouter: "https://openrouter.ai/api/v1/credits",
    kie: "https://api.kie.ai/api/v1/chat/credit",
    vercel: "https://ai-gateway.vercel.sh/v1/credits",
  }[provider];
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    code?: number;
    data?: unknown;
    balance?: string | number | null;
  };
  let usd = NaN;
  if (provider === "openrouter") {
    const data = json.data as { total_credits?: number; total_usage?: number } | undefined;
    usd = Number(data?.total_credits) - Number(data?.total_usage);
  } else if (provider === "kie") {
    // A plain number of credits; anything else is not a balance.
    if (json.code === 200 && typeof json.data === "number")
      usd = json.data * (amount("KIE_USD_PER_CREDIT", 0) || 0.005);
  } else if (json.balance !== null && json.balance !== undefined && json.balance !== "") {
    usd = Number(json.balance);
  }
  return Number.isFinite(usd) ? usd : null;
}

/** US dollars left at a provider, or null when it isn't set up or can't be read. */
export async function balanceUsd(provider: FundedProvider): Promise<number | null> {
  const key = keyFor(provider);
  if (!key) return null;
  try {
    const hit = await cache.get<{ usd: number | null }>(balanceKey(provider));
    if (hit) return hit.usd;
  } catch {
    /* read it live */
  }
  const usd = await readBalance(provider, key).catch(() => null);
  await cache.set(balanceKey(provider), { usd }, BALANCE_SECONDS).catch(() => {});
  return usd;
}

/** True only when the balance was read and is under `floorUsd`. */
export async function isShort(provider: FundedProvider, floorUsd: number): Promise<boolean> {
  const usd = await balanceUsd(provider);
  return usd !== null && usd < floorUsd;
}

/** The providers a text request can end up at (ai-gateway.server.ts), first choice first. */
export function textProviders(): FundedProvider[] {
  const order: FundedProvider[] = [aiProvider(), "openrouter", "kie"];
  return [...new Set(order)].filter((provider) => Boolean(keyFor(provider)));
}

/** True when no provider can pay for a written answer. */
export async function textFundsOut(): Promise<boolean> {
  const providers = textProviders();
  if (!providers.length) return false;
  const short = await Promise.all(providers.map((provider) => isShort(provider, EMPTY_USD)));
  return short.every(Boolean);
}

export type FundsProblem = {
  provider: FundedProvider;
  label: string;
  level: "low" | "empty";
  usd: number;
  topUpUrl: string;
};

/** Providers Mellox really uses whose balance needs a person: low, or empty. */
export async function fundsProblems(): Promise<FundsProblem[]> {
  const low = amount("PROVIDER_LOW_BALANCE_USD", DEFAULT_LOW_USD);
  // Every provider that can answer text; the same accounts pay for pictures and video.
  const found = await Promise.all(
    textProviders().map(async (provider): Promise<FundsProblem | null> => {
      const usd = await balanceUsd(provider);
      if (usd === null || usd >= low) return null;
      return {
        provider,
        label: PROVIDER_LABEL[provider],
        level: usd < 1 ? "empty" : "low",
        usd,
        topUpUrl: TOP_UP[provider],
      };
    }),
  );
  return found.filter((problem): problem is FundsProblem => problem !== null);
}
