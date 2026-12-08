// Round 9 blind benchmark (ADR-0053). PAID: run only after the owner agreed
// to a USD quote. It makes every frozen blind case (evals/creative/blind-cases.ts)
// once per arm through the real director path (buildPostPlanPrompt →
// runStructuredPrompt → postImagePrompt → generateImage), on one pinned image
// model, then a vision judge compares each pair blind, both ways round.
//
//   IMAGE_PROVIDER=openrouter CREATIVE_BLIND_IMAGE_MODEL=<pinned id> //   CREATIVE_BLIND_LIVE=yes CREATIVE_BLIND_ARMS="off,relevance+type+sectors" \
//   CREATIVE_BLIND_MAX_USD=18 npx vitest run --config vitest.live.config.ts tests/live/creative-blind.live.ts
//
// Image-model arm (Round 9): end an arm with "@<model id>" to pin that arm's
// image model, e.g. CREATIVE_BLIND_ARMS="off@<recraft id>,off@<gpt image id>".
// When both arms have the same skills the director's plan is written once
// per case and reused, so the two pictures differ only by the model.
// Paid: quote the run in USD and get the owner's yes before running it.
//
// CREATIVE_BLIND_SET: default | regional | formats | all. `formats` judges
// carousels (the cover), Stories (the first frame) and ads, with all their
// words beside the picture. Prompts are built by evals/creative/blind-build.ts;
// check them for free first:
//   npx vitest run --config vitest.bench.config.ts tests/bench/blind-build.bench.ts
//
// Output in .live-out/blind/<run>/: pictures named by hash, key.json (which
// arm is left, kept apart from the pictures), judge.json, and gallery.html
// is opened from scripts/creative-benchmark/ for the owner's blind vote.
// Score with: node scripts/creative-benchmark/score.mjs .live-out/blind/<run>
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CreativeSkills } from "@/lib/feature-flags";

try {
  process.loadEnvFile(".env");
} catch {
  /* no .env */
}

const RUN = process.env.CREATIVE_BLIND_LIVE === "yes";
const MAX_USD = Number(process.env.CREATIVE_BLIND_MAX_USD || "18");
const LIMIT = Number(process.env.CREATIVE_BLIND_LIMIT || "0");
const ARMS = (process.env.CREATIVE_BLIND_ARMS || "off,relevance+type+sectors")
  .split(",")
  .map((a) => a.trim())
  .filter(Boolean)
  .slice(0, 2);
const RUN_ID =
  process.env.CREATIVE_BLIND_RUN || new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const OUT = path.resolve(".live-out/blind", RUN_ID);
/** One image model for both arms, so only the prompts differ. */
const PINNED_MODEL = process.env.CREATIVE_BLIND_IMAGE_MODEL || "";

/** The skills part of an arm ("relevance+type@model" → "relevance+type"). */
export function armSkillsPart(arm: string): string {
  return arm.split("@")[0].trim() || "off";
}

/** The image model an arm pins ("off@model" → "model"), else the run's pinned model. */
export function armModel(arm: string, fallback: string = PINNED_MODEL): string {
  const at = arm.indexOf("@");
  return at >= 0 ? arm.slice(at + 1).trim() || fallback : fallback;
}

export function armSkills(arm: string): CreativeSkills {
  const part = armSkillsPart(arm);
  if (part === "off") return {};
  const out: CreativeSkills = {};
  for (const pack of part.split("+")) (out as Record<string, boolean>)[pack.trim()] = true;
  return out;
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

let spent = 0;

const JUDGE_SYSTEM = `You judge two finished social posts made for the same brief and brand. You do not know how either was made.
Score each picture 1-10 on: relevance (clearly this business and this brief), words (the drawn words fit the brief and sell), clarity (the point lands in one second), type (the type suits this brand; note its category), craft (a top agency would post it), brand (its colours and world), accuracy (words spelled right, nothing invented).
Then say which is better overall: "A", "B" or "tie". A clever picture that is unclear or off-brief loses.
Return JSON only: {"a": {"relevance": n, "words": n, "clarity": n, "type": n, "typeCategory": string, "craft": n, "brand": n, "accuracy": n}, "b": {same}, "better": "A" | "B" | "tie", "why": string}`;

/**
 * A carousel, Story or ad is more than the picture shown: the judge also reads
 * all of its words, and scores "words", "clarity" and "relevance" on the whole.
 */
export function wordsBeside(c: { kind: string }, a: string, b: string): string {
  if (!a && !b) return "";
  const what =
    c.kind === "carousel"
      ? "carousel (the picture is its cover)"
      : c.kind === "story"
        ? "Story (the picture is its first frame)"
        : "paid ad set (the picture is the ad)";
  return `\nEach is a ${what}. Judge the whole piece: score words, clarity and relevance on all of its words below, including whether it holds a reader to the end.\n\nAll words of A:\n${a}\n\nAll words of B:\n${b}`;
}

const describeLive = RUN ? describe : describe.skip;

describeLive("creative blind benchmark (paid)", () => {
  it(
    "makes every case in both arms and judges them blind",
    async () => {
      expect(ARMS.length).toBe(2);
      const { runStructuredPrompt } = await import("@/lib/ai");
      const { llmJson } = await import("@/lib/ai-gateway.server");
      const { generateImage } = await import("@/lib/openrouter-image.server");
      const build = await import("../../evals/creative/blind-build");
      const base = await import("../../evals/creative/blind-cases");
      const regional = await import("../../evals/creative/regional-cases");
      // CREATIVE_BLIND_SET=regional judges brands from every Tier 1 market in
      // their own language, "formats" carousels, Stories and ads; "all" runs every set.
      const formats = await import("../../evals/creative/format-cases");
      const SET = process.env.CREATIVE_BLIND_SET || "default";
      const sets = [
        { name: "default", cases: base.BLIND_CASES, controls: base.CONTROL_IDS },
        {
          name: "regional",
          cases: regional.REGIONAL_CASES,
          controls: regional.REGIONAL_CONTROL_IDS,
        },
        { name: "formats", cases: formats.FORMAT_CASES, controls: formats.FORMAT_CONTROL_IDS },
      ].filter((s) => SET === "all" || s.name === SET);
      expect(sets.length).toBeGreaterThan(0);
      const BLIND_CASES = sets.flatMap((s) => s.cases);
      const CONTROL_IDS = sets.flatMap((s) => s.controls);
      const blindBrand = (id: string) =>
        regional.REGIONAL_BRANDS.find((b) => b.id === id) ?? base.blindBrand(id);
      const BLIND_VERSION =
        SET === "default"
          ? base.BLIND_VERSION
          : `${base.BLIND_VERSION}+regional${regional.REGIONAL_VERSION}+formats${formats.FORMAT_VERSION}:${SET}`;
      mkdirSync(path.join(OUT, "img"), { recursive: true });

      const cases = LIMIT ? BLIND_CASES.slice(0, LIMIT) : BLIND_CASES;
      const key: Record<string, { left: string; right: string; control: boolean }> = {};
      const made: Record<
        string,
        Record<string, { file: string; headline: string; model: string }>
      > = {};
      const log: string[] = [];
      // One plan per case + skills + brand, shared by arms that differ only by model.
      type Plan = {
        writer: ReturnType<typeof build.blindWriter>;
        plan: Record<string, unknown>;
      };
      const plans = new Map<string, Promise<Plan>>();

      async function make(caseId: string, arm: string, workspaceId: string) {
        const c = cases.find((x) => x.id === caseId)!;
        const brand = blindBrand(c.brand);
        const skills = armSkills(arm);
        const planKey = `${caseId}:${armSkillsPart(arm)}:${workspaceId}`;
        if (!plans.has(planKey)) plans.set(planKey, writePlan());
        const { writer, plan } = await plans.get(planKey)!;
        async function writePlan(): Promise<Plan> {
          const writer = build.blindWriter({ c, brand, skills, workspaceId });
          const { built } = writer;
          const write = async (user: string) =>
            (await runStructuredPrompt({
              route: built.route,
              system: built.system,
              user,
              schema: built.schema,
              maxTokens: built.maxTokens,
            } as never)) as Record<string, unknown>;
          let plan = await write(built.user);
          // Studio's one extra take for the packs' free checks, when they fire.
          const reason = build.blindRetryReason(c, writer, skills, plan);
          if (reason)
            plan = await write(
              `${built.user}\n\n## Required correction\nThe previous candidate was rejected: ${reason} Keep the subject, purpose and facts of the person's brief exactly.`,
            );
          return { writer, plan };
        }
        const picture = build.blindPicture(c, brand, writer, plan);
        const { prompt, headline } = picture;
        const built = writer.built;
        if (spent > MAX_USD) throw new Error(`spend cap reached ($${spent.toFixed(2)})`);
        const img = await generateImage({
          prompt,
          size: picture.size,
          quality: picture.quality,
          budgeted: true,
          maxAttempts: 1,
          meterRoute: "studio.image.render",
          // `model` forces one model with no fallback; run with IMAGE_PROVIDER=openrouter.
          ...(armModel(arm) ? { model: armModel(arm) } : {}),
          routing: { referenceAssets: [], hasReference: false },
        } as never);
        spent += img.costUsd ?? 0;
        const file = `${sha(`${RUN_ID}:${caseId}:${arm}:${workspaceId}`)}.png`;
        writeFileSync(path.join(OUT, "img", file), Buffer.from(img.b64, "base64"));
        writeFileSync(
          path.join(OUT, "img", `${file}.txt`),
          `${built.system}\n----\n${built.user}\n====\n${prompt}\n====\n${picture.text}`,
        );
        log.push(`${caseId}\t${arm}\t${img.model}\t$${(img.costUsd ?? 0).toFixed(4)}\t${headline}`);
        return {
          file,
          headline,
          model: String(img.model ?? ""),
          b64: img.b64 as string,
          technique: plan.technique,
          text: picture.text,
        };
      }

      const armSides = (a: string, b: string) =>
        [a, b].map((arm) => ({ skills: armSkills(arm), model: armModel(arm) }));
      const judged: unknown[] = [];
      for (const c of cases) {
        const control = CONTROL_IDS.includes(c.id);
        // The same brand id for both arms keeps the type voice the brand would really get.
        const ws = `blind-${c.brand}`;
        const armA = ARMS[0];
        const armB = control ? ARMS[0] : ARMS[1];
        // A pack that does not apply to a case sends the same thing in both arms:
        // nothing to judge, so nothing is spent on it.
        if (!control && !build.armsDiffer(c, blindBrand(c.brand), ws, armSides(armA, armB))) {
          log.push(`${c.id}	skipped: same prompt in both arms`);
          continue;
        }
        const a = await make(c.id, armA, ws);
        const b = await make(c.id, armB, control ? `${ws}-ctl` : ws);
        made[c.id] = { [armA]: a, [`${armB}${control ? "#2" : ""}`]: b };
        const flip = parseInt(sha(`${RUN_ID}:${c.id}:side`).slice(0, 2), 16) % 2 === 1;
        const [left, right] = flip ? [b, a] : [a, b];
        key[c.id] = { left: flip ? armB : armA, right: flip ? armA : armB, control };
        const brand = blindBrand(c.brand);
        // Judged both ways round; a win counts only when both orders agree.
        const verdicts = [];
        for (const [x, y] of [
          [left, right],
          [right, left],
        ]) {
          const v = await llmJson<Record<string, unknown>>({
            route: "bench.creative.judge",
            fallback: {},
            system: JUDGE_SYSTEM,
            user: `Brand: ${brand.name}, ${brand.industry}.\nBrief: ${c.brief}\nPicture A is the first image, picture B the second.${wordsBeside(c, x.text, y.text)}`,
            images: [
              { mediaType: "image/png", data: x.b64 },
              { mediaType: "image/png", data: y.b64 },
            ],
          } as never);
          verdicts.push(v);
        }
        judged.push({ id: c.id, leftFile: left.file, rightFile: right.file, verdicts });
        writeFileSync(path.join(OUT, "judge.json"), JSON.stringify(judged, null, 2));
        writeFileSync(
          path.join(OUT, "key.json"),
          JSON.stringify({ version: BLIND_VERSION, arms: ARMS, key }, null, 2),
        );
        writeFileSync(path.join(OUT, "log.tsv"), log.join("\n"));
      }
      writeFileSync(
        path.join(OUT, "pairs.json"),
        JSON.stringify(
          Object.entries(key).map(([id, k]) => ({
            id,
            brief: cases.find((c) => c.id === id)?.brief,
            left: (judged.find((j) => (j as { id: string }).id === id) as { leftFile: string })
              ?.leftFile,
            right: (judged.find((j) => (j as { id: string }).id === id) as { rightFile: string })
              ?.rightFile,
          })),
          null,
          2,
        ),
      );
      console.log(`blind run ${RUN_ID}: ${cases.length} cases, $${spent.toFixed(2)} spent`);
    },
    6 * 60 * 60 * 1000,
  );
});
