// The paid half of the creative eval (ADR-0047): each picture case in
// evals/creative/cases.json is rendered twice through the real image gateway,
// once with the old prompt (the brief and brand lines, no direction) and once
// with the Creative Director's direction and product identity line, and both
// are scored by the real image reviewer's rubric. It prints a side-by-side
// table and fails only if the new path scores clearly worse on average.
//
// Spends money (two pictures and two reviews per case), so it runs only
// behind CREATIVE_LIVE_AI=yes and stops before CREATIVE_LIVE_MAX_USD (default
// $15). It has not been run as part of the work that added it.
//   CREATIVE_LIVE_AI=yes npx vitest run --config vitest.live.config.ts tests/live/creative-eval.live.ts
import { describe, expect, it } from "vitest";
import cases from "../../evals/creative/cases.json";
import type { EvalCase } from "@/lib/studio/creative/eval";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env — the suite skips below.
}

const describeLive =
  process.env.OPENROUTER_API_KEY && process.env.CREATIVE_LIVE_AI === "yes"
    ? describe
    : describe.skip;

const MAX_USD = Number(process.env.CREATIVE_LIVE_MAX_USD ?? 15);

describeLive("Creative Director, old against new (live, paid)", () => {
  it(
    "renders every picture case both ways and scores them with the rubric",
    async () => {
      const { generateImage } = await import("@/lib/openrouter-image.server");
      const { reviewGeneratedImage } = await import("@/server/studio/image-review.server");
      const { directCreative, directionLines } = await import("@/lib/studio/creative/director");
      const { understandProduct, identityLine } = await import("@/lib/studio/creative/product");
      const { RUBRIC_AXES } = await import("@/lib/studio/creative/verdict");

      const size = (ratio: string) =>
        ratio === "4:5"
          ? ("1024x1280" as const)
          : ratio === "2:3"
            ? ("1024x1536" as const)
            : ratio === "9:16"
              ? ("1024x1792" as const)
              : ratio === "16:9"
                ? ("1792x1024" as const)
                : ("1024x1024" as const);
      const mean = (scores: Record<string, number> | undefined) => {
        if (!scores) return null;
        const values = RUBRIC_AXES.map((a) => scores[a]).filter(
          (v): v is number => typeof v === "number",
        );
        return values.length ? values.reduce((n, v) => n + v, 0) / values.length : null;
      };

      let spent = 0;
      const rows: { id: string; old: number | null; next: number | null }[] = [];
      for (const c of (cases.cases as EvalCase[]).filter((x) => x.type !== "video")) {
        if (spent >= MAX_USD) {
          console.info(`[live] stopped at $${spent.toFixed(2)} (cap $${MAX_USD})`);
          break;
        }
        const product = understandProduct(c.product);
        const surface = c.type === "ad" ? "ad" : product ? "hero" : "post";
        const plan = directCreative({
          surface,
          brief: c.brief,
          objective: c.objective,
          product,
          sellsPhysical: !!product?.physical,
          seed: c.id,
        });
        const base = [
          `Make a finished ${c.platform} ${c.type === "ad" ? "ad picture" : "post picture"} for ${c.brand}, a ${c.industry} brand.`,
          `Brief: ${c.brief}.`,
          c.product ? `Product: ${c.product.name}. ${c.product.description ?? ""}` : "",
          "No words, letters or logos in the picture.",
        ].filter(Boolean);
        const prompts = {
          old: base.join("\n"),
          next: [
            ...base,
            c.product ? identityLine(c.product.name, product) : "",
            ...directionLines(plan, { allowText: false }),
          ]
            .filter(Boolean)
            .join("\n"),
        };
        const scored: Record<"old" | "next", number | null> = { old: null, next: null };
        for (const key of ["old", "next"] as const) {
          const image = await generateImage({ prompt: prompts[key], size: size(c.ratio) });
          spent += image.costUsd;
          const review = await reviewGeneratedImage(
            `data:${image.mimeType};base64,${image.b64}`,
            c.brief,
          );
          scored[key] = mean(review?.scores);
        }
        rows.push({ id: c.id, ...scored });
        console.info(
          `[live] ${c.id} (${plan.category}): old ${scored.old?.toFixed(1) ?? "-"} · new ${scored.next?.toFixed(1) ?? "-"} · $${spent.toFixed(2)}`,
        );
      }

      const both = rows.filter((r) => r.old !== null && r.next !== null);
      const avg = (k: "old" | "next") => both.reduce((n, r) => n + r[k]!, 0) / both.length;
      console.table(rows);
      if (both.length) {
        console.info(
          `[live] mean rubric: old ${avg("old").toFixed(2)} · new ${avg("next").toFixed(2)}`,
        );
        // A judge is noisy; only a clear drop fails.
        expect(avg("next")).toBeGreaterThanOrEqual(avg("old") - 0.5);
      }
    },
    60 * 60 * 1000,
  );
});
