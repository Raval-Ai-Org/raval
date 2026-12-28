// Changing one slide of a finished carousel draws one picture, and a set that
// stopped halfway is finished from what was made. Providers are mocked.
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ prompt: vi.fn(), render: vi.fn(), link: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("./job-writer.server", () => ({ studioJobWriter: (client: unknown) => client }));
vi.mock("@/lib/feature-flags", () => ({
  isAudienceAutoScoreEnabled: () => false,
  isVideoStoryboardEnabled: () => false,
  creativeSkillsFor: () => ({}),
  isMemeTemplatesEnabled: () => true,
  isTrackedLinksEnabled: () => false,
}));
vi.mock("@/lib/ai", () => ({
  runStructuredPrompt: mocks.prompt,
  AiOutputError: class extends Error {},
  AiGatewayError: class extends Error {},
}));
vi.mock("@/lib/openrouter-image.server", () => ({
  startImageTask: mocks.render,
  checkImageTask: vi.fn(),
  isImageTask: () => true,
}));
vi.mock("@/server/assets/persist.server", () => ({
  signAssetPath: async (path: string) => `https://owned.test/${path.split("/").pop()}`,
  linkAssetToContent: mocks.link,
  persistAsset: vi.fn(),
}));
vi.mock("@/server/research/web-search.server", () => ({ webSearch: vi.fn() }));
vi.mock("@/server/brand-look/resolve.server", () => ({ loadBrandLook: async () => null }));
vi.mock("@/server/memory/context.server", () => ({ loadMemories: async () => [] }));
vi.mock("@/server/guardrails/media-safety.server", () => ({
  assertSafeMediaImages: vi.fn(),
  assertSafeMediaPrompt: vi.fn(),
  MediaSafetyError: class extends Error {},
}));
vi.mock("@/server/brand-visuals/service.server", () => ({
  loadGenerationVisualSnapshot: async () => null,
  loadVisualFeedbackRules: async () => "",
  resolveVisualReferenceUrls: async () => [],
}));
vi.mock("@/lib/studio/naturalize.server", () => ({
  naturalizeVariants: async (variants: unknown) => variants,
}));
vi.mock("./context.server", async () => {
  const { emptyContext } = await import("@/lib/studio/prompts");
  return {
    loadStudioContext: async () => emptyContext("Coffee brand"),
    invalidateStudioContext: vi.fn(),
  };
});
import { createStudioJob } from "./runner.server";
import { CreateJobSchema } from "@/lib/studio/jobs";

const workspace = "00000000-0000-4000-8000-000000000001";
const parentId = "00000000-0000-4000-8000-000000000002";

function database(missing: number[] = []) {
  const now = new Date().toISOString();
  const jobs: Record<string, unknown>[] = [
    {
      id: parentId,
      workspace_id: workspace,
      type: "carousel",
      status: missing.length ? "failed" : "succeeded",
      group_id: "group",
      stage: "polish",
      stage_at: now,
      input: { controls: { platforms: ["instagram"] }, intent: { brief: "Three coffee tips" } },
      output: {
        title: "Tips",
        carouselLook: "Cream paper, black serif type",
        carousel: { design: { flow: "designed" } },
        slides: [0, 1, 2].map((i) => ({
          heading: `Heading ${i}`,
          body: `Body ${i}`,
          role: "point",
        })),
        variants: [{ platform: "instagram", title: "Tips", body: "Old caption", hashtags: [] }],
        media: [0, 1, 2].map((i) => ({
          slot: `slide:${i}`,
          kind: "image",
          ratio: "4:5",
          status: missing.includes(i) ? "failed" : "ready",
          ...(missing.includes(i)
            ? {}
            : {
                assetId: `asset-${i}`,
                storagePath: `workspace/${workspace}/assets/a${i}/slide${i}.png`,
              }),
        })),
      },
      content_item_ids: ["post"],
      asset_ids: [],
      attempt: 1,
      created_at: now,
      idempotency_key: "original-key",
      parent_job_id: null,
    },
  ];
  const posts: Record<string, unknown>[] = [
    {
      id: "post",
      workspace_id: workspace,
      status: "pending",
      title: "Tips",
      body: "Old caption",
      hashtags: [],
      meta: {
        platform: "instagram",
        asset_storage_paths: ["a", "b", "c"],
        carousel: { render_mode: "model", slide_hash: "kept" },
      },
    },
  ];
  const client = {
    from(table: string) {
      const rows = table === "studio_jobs" ? jobs : table === "content_items" ? posts : [];
      const filters: ((row: Record<string, unknown>) => boolean)[] = [];
      let patch: Record<string, unknown> | null = null;
      let inserted: Record<string, unknown> | null = null;
      const run = () => {
        if (inserted) {
          const row = { id: "revision", created_at: now, stage_at: now, ...inserted };
          rows.push(row);
          inserted = null;
          return { data: [row], error: null };
        }
        const found = rows.filter((row) => filters.every((f) => f(row)));
        if (patch) for (const row of found) Object.assign(row, patch);
        return { data: found, error: null };
      };
      const one = async () => ({ data: run().data[0] ?? null, error: null });
      const query: Record<string, unknown> = {
        select: () => query,
        limit: () => query,
        insert: (v: Record<string, unknown>) => ((inserted = v), query),
        update: (v: Record<string, unknown>) => ((patch = v), query),
        eq: (k: string, v: unknown) => (filters.push((row) => row[k] === v), query),
        in: (k: string, v: unknown[]) => (filters.push((row) => v.includes(row[k])), query),
        single: one,
        maybeSingle: one,
        then: (ok: (r: unknown) => void) => ok(run()),
      };
      return query;
    },
  };
  return { client, jobs, posts };
}

const revise = (db: ReturnType<typeof database>, instruction: string, target: string) =>
  createStudioJob({
    client: db.client,
    workspaceId: workspace,
    userId: "user",
    input: CreateJobSchema.parse({
      workspaceId: workspace,
      type: "carousel",
      parentJobId: parentId,
      idempotencyKey: `edit-${target}-key`,
      intent: { brief: "Three coffee tips" },
      controls: { platforms: ["instagram"] },
      refine: { instruction, target },
    }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.render.mockImplementation(async () => ({ taskId: "t", model: "m", fallbacks: [] }));
});

it("redraws one slide from its own picture with slide 1 beside it", async () => {
  const db = database();
  const job = await revise(db, "make slide 3 darker", "slide:2");
  expect(job.error ?? null).toBeNull();
  expect(mocks.prompt).not.toHaveBeenCalled();
  expect(mocks.render).toHaveBeenCalledTimes(1);
  const call = mocks.render.mock.calls[0][0];
  expect(call.referenceAssets).toEqual([
    "https://owned.test/slide2.png",
    "https://owned.test/slide0.png",
  ]);
  expect(call.prompt).toContain("make slide 3 darker");
  expect(call.prompt).toContain('"Heading 2"');
  const made = db.jobs[1].output as { media: { slot: string; status: string }[] };
  expect(made.media.map((m) => `${m.slot} ${m.status}`)).toEqual([
    "slide:0 ready",
    "slide:1 ready",
    "slide:2 pending",
  ]);
  // The post keeps its words and pictures until the new slide is ready.
  expect(db.posts[0].body).toBe("Old caption");
});

it("rewrites that slide's words first when they are what changes", async () => {
  const db = database();
  mocks.prompt.mockResolvedValue({ kicker: "", heading: "Grind it fresh", body: "Body 1" });
  await revise(db, 'change the headline on slide 2 to "Grind it fresh"', "slide:1");
  expect(mocks.prompt).toHaveBeenCalledTimes(1);
  expect(mocks.render).toHaveBeenCalledTimes(1);
  expect(mocks.render.mock.calls[0][0].prompt).toContain('"Grind it fresh"');
  const { slides } = db.jobs[1].output as { slides: { heading: string }[] };
  expect(slides.map((s) => s.heading)).toEqual(["Heading 0", "Grind it fresh", "Heading 2"]);
});

it("changes a carousel's caption without touching a picture", async () => {
  const db = database();
  mocks.prompt.mockResolvedValue({
    title: "Tips",
    variants: [{ platform: "instagram", body: "A shorter caption for the tips.", hashtags: [] }],
  });
  const job = await revise(db, "shorter caption", "captions");
  expect(job.error ?? null).toBeNull();
  expect(job.status).toBe("succeeded");
  expect(mocks.render).not.toHaveBeenCalled();
  expect(mocks.link).not.toHaveBeenCalled();
  expect(db.posts[0].body).toContain("shorter caption");
  expect(db.posts[0].meta).toMatchObject({ asset_storage_paths: ["a", "b", "c"] });
  expect((db.posts[0].meta as { carousel: unknown }).carousel).toMatchObject({
    render_mode: "model",
    slide_hash: "kept",
  });
});

it("finishes a stopped set from slide 1, with the same words", async () => {
  const db = database([2]);
  await revise(db, "Finish the missing pictures.", "unfinished");
  expect(mocks.prompt).not.toHaveBeenCalled();
  expect(mocks.render).toHaveBeenCalledTimes(1);
  const call = mocks.render.mock.calls[0][0];
  expect(call.referenceAssets).toEqual(["https://owned.test/slide0.png"]);
  expect(call.prompt).toContain('"Heading 2"');
  expect(call.prompt).not.toContain("Finish the missing");
});

it("starts again from slide 1 when slide 1 is what is missing", async () => {
  const db = database([0, 1, 2]);
  await revise(db, "Finish the missing pictures.", "unfinished");
  // The others wait for slide 1.
  expect(mocks.render).toHaveBeenCalledTimes(1);
  expect(mocks.render.mock.calls[0][0].prompt).toContain('"Heading 0"');
});

it("sends only faulty words back, and keeps the picture idea", async () => {
  const db = database();
  const plan = {
    title: "Coffee",
    concept: "A barista pouring coffee slowly in warm morning light, close on the hands. ".repeat(
      4,
    ),
    onImageText: "Our coffee is really very fresh every single morning for you",
    onImageLines: [],
    altText: "Coffee",
    variants: [
      { platform: "instagram", title: "Coffee", body: "Coffee, fresh today.", hashtags: [] },
    ],
  };
  mocks.prompt.mockImplementation(async (args: { system: string }) =>
    args.system.includes("sent back for its words only")
      ? { lines: [{ name: "headline", text: "Coffee, fresh today" }] }
      : plan,
  );
  const job = await createStudioJob({
    client: db.client,
    workspaceId: workspace,
    userId: "user",
    input: CreateJobSchema.parse({
      workspaceId: workspace,
      type: "image",
      idempotencyKey: "new-image-key",
      intent: { brief: "Post about our fresh coffee" },
      controls: { platforms: ["instagram"] },
    }),
  });
  expect(job.error ?? null).toBeNull();
  const repairs = mocks.prompt.mock.calls.filter(([args]) =>
    args.system.includes("sent back for its words only"),
  );
  expect(repairs).toHaveLength(1);
  expect(repairs[0][0].user).not.toContain("barista");
  expect(job.output.onImageText).toBe("Coffee, fresh today");
  expect(job.output.concept).toContain("barista");
  expect(job.output.rewriteReason).toContain("headline has");
});
