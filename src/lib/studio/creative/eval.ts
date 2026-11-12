// The free half of the creative eval (ADR-0047): structural checks run over
// the synthetic cases in evals/creative/cases.json, old path (the director
// off) against new. Pure: no model call, no render, no spend. It measures what
// code decides (variety, fit, what survives a prompt cut), not how a picture
// looks; that is the paid comparison in tests/live/creative-eval.live.ts.
import { getAdFormat, pickAdFormat, AD_FORMATS } from "../ad-formats";
import { clipPlan } from "../video/lengths";
import { REDO_HEADROOM, VIDEO_FAMILIES, type VideoFamilyId } from "../video/families";
import { StoryboardSchema, clipPrompt, fitStoryboard, storyboardIssues } from "../video/storyboard";
import { pickVideoKind, kindForCategory } from "../video/kinds";
import { assemblePrompt, IMAGE_PROMPT_BUDGET } from "./assemble";
import { categoryFits, creativeCategory, type CreativeSurface } from "./categories";
import { MIN_DIFFERENT_AXES, directCreative } from "./director";
import { understandProduct, type ProductFacts } from "./product";

export type EvalCase = {
  id: string;
  industry: string;
  brand: string;
  type: "image" | "ad" | "video";
  brief: string;
  product: ProductFacts | null;
  objective: string | null;
  platform: string;
  ratio: string;
  /** A kind of creative the case picks itself (as a person would in the Direction tab). */
  category?: string;
};

export type EvalCheck = { id: string; old: boolean | null; next: boolean; note?: string };

export type EvalResult = {
  id: string;
  surface: CreativeSurface;
  category: string;
  directions: string[];
  checks: EvalCheck[];
};

/** Provider prompt cut for pictures (openrouter-image.server.ts). */
const IMAGE_PROVIDER_CUT = 10_000;
/** The "old" path's habit: notes appended after a long builder prompt. */
const REPAIR_NOTE = "FIX FROM REVIEW: the label must read exactly as on the photo.";

function axesDiffer(a: Record<string, unknown>, b: Record<string, unknown>): number {
  return (["layout", "light", "camera", "set", "grade"] as const).filter((k) => a[k] !== b[k])
    .length;
}

function surfaceOf(c: EvalCase): CreativeSurface {
  if (c.type === "ad") return "ad";
  if (c.type === "video") return "video";
  return c.product ? "hero" : "post";
}

/** A long brand block, as a detailed Brand DNA and look produce. */
function longBrandText(c: EvalCase): string {
  return Array.from(
    { length: 40 },
    (_, i) =>
      `${c.brand} brand rule ${i + 1}: keep the voice calm, the colours true and the type clean.`,
  ).join("\n");
}

const STORYBOARD = {
  logline: "The product in one quiet scene.",
  bible: {
    cast: [],
    product: "the product exactly as in its photo",
    setting: "a simple studio set",
    lighting: "soft key light",
    palette: "brand colours",
    camera: "50mm",
  },
};

export function evaluateCase(c: EvalCase): EvalResult {
  const surface = surfaceOf(c);
  const product = understandProduct(c.product);
  const plan = directCreative({
    surface,
    brief: c.brief,
    objective: c.objective,
    product,
    sellsPhysical: !!product?.physical,
    chosenCategory: c.category ?? null,
    seed: c.id,
  });
  const checks: EvalCheck[] = [];

  // 1. Three directions that really differ. The old path had one hash pick.
  const [a, b, d] = plan.directions;
  const distinct =
    plan.directions.length === 3 &&
    axesDiffer(a, b) >= MIN_DIFFERENT_AXES &&
    axesDiffer(a, d) >= MIN_DIFFERENT_AXES &&
    axesDiffer(b, d) >= MIN_DIFFERENT_AXES;
  checks.push({ id: "three-distinct-directions", old: false, next: distinct });

  // 2. The category fits the product (never a hand or a bottle for software).
  checks.push({
    id: "category-fits-product",
    old: null,
    next: categoryFits(creativeCategory(plan.category), surface, product),
    note: plan.category,
  });

  // 3. A repair note survives the provider's prompt cut.
  const builder = [`TASK: ${c.brief}`, ...Array.from({ length: 4 }, () => longBrandText(c))].join(
    "\n",
  );
  const oldPrompt = `${builder}\n\n${REPAIR_NOTE}`.slice(0, IMAGE_PROVIDER_CUT);
  const nextPrompt = assemblePrompt([
    { id: "repair", text: REPAIR_NOTE, priority: "must" },
    { id: "task", text: `TASK: ${c.brief}`, priority: "must" },
    { id: "brand", text: builder, priority: "low", shrink: "tail" },
  ]).prompt;
  checks.push({
    id: "repair-note-survives-cut",
    old: oldPrompt.includes(REPAIR_NOTE),
    next: nextPrompt.includes(REPAIR_NOTE) && nextPrompt.length <= IMAGE_PROMPT_BUDGET,
  });

  if (surface === "ad") {
    // 4. Layouts that need a product are reachable when one is picked.
    const needs = AD_FORMATS.filter((f) => f.needsProduct);
    const reachable = (hasProduct: boolean) =>
      needs.some(
        (f) => getAdFormat(pickAdFormat({ chosen: f.id, hasProduct, seed: c.id }).id)?.needsProduct,
      );
    checks.push({
      id: "product-ad-layouts-reachable",
      old: c.product ? reachable(false) : null,
      next: c.product ? reachable(true) : !reachable(false),
    });
  }

  if (surface === "video") {
    // 5. Every clip prompt fits each verified family's cut, with room for a redo note.
    const kind =
      kindForCategory(plan.category, c.brief) ?? pickVideoKind(c.brief, { product: !!product });
    const clips = clipPlan(8, "standard");
    const sb = fitStoryboard(
      StoryboardSchema.parse({
        ...STORYBOARD,
        clips: clips.map(() => ({
          opensOn: "the product",
          shots: [
            { start: 0, end: 3, camera: "macro push-in", action: "light sweeps across it" },
            { start: 3, end: 8, camera: "slow orbit", action: "it turns into full light" },
          ],
          endsOn: "the product in full light",
          sound: "",
        })),
        endCard: { headline: c.brand, detail: "" },
      }),
      clips,
    );
    const extra = [longBrandText(c), longBrandText(c), longBrandText(c)];
    const fits = (Object.keys(VIDEO_FAMILIES) as VideoFamilyId[]).every((family) => {
      const cut = VIDEO_FAMILIES[family]!.promptCut;
      if (!cut) return true;
      const prompt = clipPrompt(sb, 0, {
        kind,
        plan: clips,
        brandName: c.brand,
        ratio: c.ratio,
        chained: false,
        audio: true,
        family,
        extra,
      });
      return prompt.length <= cut - REDO_HEADROOM;
    });
    const oldFits = (Object.keys(VIDEO_FAMILIES) as VideoFamilyId[]).every((family) => {
      const cut = VIDEO_FAMILIES[family]!.promptCut;
      if (!cut) return true;
      const prompt = clipPrompt(sb, 0, {
        kind,
        plan: clips,
        brandName: c.brand,
        ratio: c.ratio,
        chained: false,
        audio: true,
        extra,
      });
      return prompt.length <= cut - REDO_HEADROOM;
    });
    checks.push({ id: "clip-prompts-fit-every-family", old: oldFits, next: fits, note: kind });
    // 6. A plain storyboard fixture passes the checks for the kind picked.
    checks.push({
      id: "storyboard-fixture-passes",
      old: null,
      next: storyboardIssues(sb, { kind, plan: clips, knownFacts: "" }).length === 0,
    });
  }

  return {
    id: c.id,
    surface,
    category: plan.category,
    directions: plan.directions.map((x) => x.id),
    checks,
  };
}

export type EvalSummary = {
  cases: number;
  checks: {
    id: string;
    old: number;
    next: number;
    of: number;
    /** Cases where the old path could be measured at all. */
    oldMeasured: number;
  }[];
  results: EvalResult[];
};

export function runCreativeEval(cases: readonly EvalCase[]): EvalSummary {
  const results = cases.map(evaluateCase);
  const byId = new Map<string, { old: number; next: number; of: number; oldMeasured: number }>();
  for (const r of results)
    for (const ch of r.checks) {
      const row = byId.get(ch.id) ?? { old: 0, next: 0, of: 0, oldMeasured: 0 };
      row.of += 1;
      if (ch.old) row.old += 1;
      if (ch.old !== null) row.oldMeasured += 1;
      if (ch.next) row.next += 1;
      byId.set(ch.id, row);
    }
  return {
    cases: cases.length,
    checks: [...byId].map(([id, row]) => ({ id, ...row })),
    results,
  };
}
