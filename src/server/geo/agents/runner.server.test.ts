import { describe, expect, it, vi } from "vitest";
import type { LlmToolLoopOpts, LlmToolLoopResult } from "@/lib/ai-gateway.tool-loop.server";
import { investigateBudget, meteredLoop } from "./runner.server";

vi.mock("server-only", () => ({}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));

const usage = (costUsd: number) => ({
  turns: 1,
  inputTokens: 10,
  outputTokens: 5,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  costUsd,
});

describe("a resumed run's spend", () => {
  it("counts every loop of the stage on top of what was spent before", async () => {
    const seen: number[] = [];
    const meter = meteredLoop(usage(0.5), async (opts) => {
      await opts.onTurn?.({ usage: usage(0.1) } as never);
      return { usage: usage(0.2) } as unknown as LlmToolLoopResult;
    });
    const opts = { onTurn: () => void seen.push(meter.spent().costUsd) };
    await meter.loop(opts as unknown as LlmToolLoopOpts);
    await meter.loop(opts as unknown as LlmToolLoopOpts);
    expect(seen).toEqual([0.6, 0.8]);
    expect(meter.spent().costUsd).toBe(0.9);
    expect(meter.ofStage().costUsd).toBe(0.4);
  });

  it("takes earlier spend off the investigation's share", () => {
    expect(investigateBudget(1.5, 0.4, 0, 0)).toBeCloseTo(0.6);
    expect(investigateBudget(1.5, 0.4, 0.5, 0.5)).toBeCloseTo(0.1);
    expect(investigateBudget(1.5, 0.4, 1.45, 0.1)).toBeCloseTo(0.05);
  });
});
