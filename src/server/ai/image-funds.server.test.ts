import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearImageFundsPause,
  imageFundsPaused,
  kieImagesReady,
  markKieImageFundsOut,
  PICTURES_PAUSED,
  videoFundsPaused,
} from "./image-funds.server";
import { forgetBalance, fundsProblems, textFundsOut } from "./provider-funds.server";

/** What each provider's own balance page answers; null = it can't be read. */
function balances(left: {
  openrouter?: number | null;
  kie?: number | null;
  vercel?: number | null;
}) {
  const fetchMock = vi.fn(async (url: string | URL) => {
    const at = String(url);
    const usd = at.includes("openrouter")
      ? left.openrouter
      : at.includes("kie")
        ? left.kie
        : left.vercel;
    if (usd === null || usd === undefined) return new Response("no", { status: 500 });
    if (at.includes("openrouter"))
      return Response.json({ data: { total_credits: 54, total_usage: 54 - usd } });
    if (at.includes("kie")) return Response.json({ code: 200, msg: "success", data: usd / 0.005 });
    return Response.json({ balance: String(usd), total_used: "0" });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(async () => {
  for (const name of [
    "AI_PROVIDER",
    "IMAGE_PROVIDER",
    "IMAGE_PROVIDER_FALLBACK",
    "VIDEO_PROVIDER",
    "VIDEO_PROVIDER_FALLBACK",
    "AI_GATEWAY_API_KEY",
    "OPENROUTER_MANAGEMENT_API_KEY",
    "KIE_USD_PER_CREDIT",
    "PROVIDER_LOW_BALANCE_USD",
  ])
    vi.stubEnv(name, "");
  vi.stubEnv("AI_PROVIDER", "openrouter");
  vi.stubEnv("VIDEO_PROVIDER_FALLBACK", "openrouter");
  vi.stubEnv("OPENROUTER_API_KEY", "or-test");
  vi.stubEnv("KIE_API_KEY", "kie-test");
  await clearImageFundsPause();
  await forgetBalance("vercel");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("pictures", () => {
  it("are still made when OpenRouter is short and KIE has money", async () => {
    balances({ openrouter: 1.19, kie: 1.46 });
    expect(kieImagesReady()).toBe(true);
    expect(await imageFundsPaused()).toBe(false);
  });

  it("are refused when KIE has a key but no money either (the December outage)", async () => {
    balances({ openrouter: -0.08, kie: -0.006 });
    expect(await imageFundsPaused()).toBe(true);
  });

  it("move to OpenRouter when KIE draws but is empty", async () => {
    vi.stubEnv("IMAGE_PROVIDER", "kie");
    balances({ openrouter: 40, kie: -0.006 });
    expect(await imageFundsPaused()).toBe(false);
    vi.stubEnv("IMAGE_PROVIDER_FALLBACK", "none");
    expect(await imageFundsPaused()).toBe(true);
  });

  it("need money for the whole set before any of it is written", async () => {
    vi.stubEnv("IMAGE_PROVIDER", "kie");
    balances({ openrouter: 0, kie: 0.2 });
    expect(await imageFundsPaused(1)).toBe(false);
    expect(await imageFundsPaused(6)).toBe(true);
  });

  it("remember a KIE refusal until its balance shows money", async () => {
    vi.stubEnv("IMAGE_PROVIDER", "kie");
    balances({ openrouter: 0, kie: null });
    expect(await imageFundsPaused()).toBe(false);
    await markKieImageFundsOut();
    expect(await imageFundsPaused()).toBe(true);
    await forgetBalance("kie");
    balances({ openrouter: 0, kie: 5 });
    expect(await imageFundsPaused()).toBe(false);
  });

  it("are refused on a low balance with KIE turned off", async () => {
    vi.stubEnv("IMAGE_PROVIDER_FALLBACK", "none");
    balances({ openrouter: 1.19, kie: 50 });
    expect(kieImagesReady()).toBe(false);
    expect(await imageFundsPaused()).toBe(true);
  });

  it("are never refused over a balance that can't be read", async () => {
    balances({ openrouter: null, kie: null });
    expect(await imageFundsPaused()).toBe(false);
    await clearImageFundsPause();
    balances({ openrouter: -1, kie: null });
    expect(await imageFundsPaused()).toBe(false);
  });

  it("promise no time in the message", () => {
    expect(PICTURES_PAUSED).toContain("Nothing was charged");
    expect(PICTURES_PAUSED).not.toMatch(/minute|shortly/i);
  });
});

describe("videos and writing", () => {
  it("a video waits only when its fallback is empty too", async () => {
    balances({ openrouter: 20, kie: 0 });
    expect(await videoFundsPaused()).toBe(false);
    await clearImageFundsPause();
    balances({ openrouter: 0, kie: 0 });
    expect(await videoFundsPaused()).toBe(true);
  });

  it("writing stops only when every provider it can reach is empty", async () => {
    vi.stubEnv("AI_PROVIDER", "vercel");
    vi.stubEnv("AI_GATEWAY_API_KEY", "vercel-test");
    balances({ vercel: 0, openrouter: 0.5, kie: 0 });
    expect(await textFundsOut()).toBe(false);
    await clearImageFundsPause();
    balances({ vercel: 0, openrouter: -0.08, kie: -0.006 });
    expect(await textFundsOut()).toBe(true);
    await forgetBalance("vercel");
    balances({ vercel: null, openrouter: -0.08, kie: -0.006 });
    expect(await textFundsOut()).toBe(false);
  });
});

describe("fundsProblems", () => {
  it("names low and empty balances, and never one it couldn't read", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vercel-test");
    vi.stubEnv("AI_PROVIDER", "vercel");
    balances({ vercel: null, openrouter: 6, kie: -0.006 });
    const found = await fundsProblems();
    expect(found.map((p) => [p.provider, p.level])).toEqual([
      ["openrouter", "low"],
      ["kie", "empty"],
    ]);
  });

  it("stays quiet on healthy balances and on a provider that isn't used", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "vercel-test");
    balances({ vercel: 0, openrouter: 80, kie: 60 });
    expect(await fundsProblems()).toEqual([]);
  });
});
