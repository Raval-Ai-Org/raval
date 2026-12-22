// Live, free check of the AI balances (GET requests only): prints what is left
// at each provider in use, and whether Mellox can write, draw and film.
//   npx vitest run --config vitest.live.config.ts tests/live/provider-funds.live.ts
import { describe, expect, it } from "vitest";
import { imageFundsPaused, videoFundsPaused } from "@/server/ai/image-funds.server";
import {
  balanceUsd,
  fundsProblems,
  textFundsOut,
  textProviders,
} from "@/server/ai/provider-funds.server";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env: the check below says no provider is set up.
}

describe("AI provider balances", () => {
  it("reads every provider in use", async () => {
    const providers = textProviders();
    expect(providers.length).toBeGreaterThan(0);
    for (const provider of providers) {
      const usd = await balanceUsd(provider);
      console.log(provider, usd === null ? "could not be read" : `$${usd.toFixed(2)}`);
      expect(usd, `${provider} balance should be readable`).not.toBeNull();
    }
    console.log("paused", {
      writing: await textFundsOut(),
      pictures: await imageFundsPaused(),
      videos: await videoFundsPaused(),
    });
    console.log(
      "alerts",
      (await fundsProblems()).map((p) => `${p.label}: ${p.level}`),
    );
  });
});
