// A Story or carousel whose pictures are partly refused by the image provider
// (low balance, rate limit) is finished, not failed: the refused pictures are
// sent again one at a time. All providers are mocked; nothing is paid.
import { beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";

const mocks = vi.hoisted(() => ({
  check: vi.fn(),
  start: vi.fn(),
  review: vi.fn(),
  save: vi.fn(),
  linkStory: vi.fn(),
  linkCarousel: vi.fn(),
  photos: vi.fn(),
  style: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("./job-writer.server", () => ({ studioJobWriter: (client: unknown) => client }));
vi.mock("@/lib/feature-flags", () => ({
  isAudienceAutoScoreEnabled: () => false,
  creativeSkillsFor: () => ({}),
}));
vi.mock("@/lib/openrouter-image.server", () => ({
  isImageTask: () => true,
  checkImageTask: mocks.check,
  startImageTask: mocks.start,
}));
vi.mock("./image-review.server", () => ({ reviewGeneratedImage: mocks.review }));
vi.mock("./story-assets.server", () => ({
  linkGeneratedStory: mocks.linkStory,
  storeStoryFrames: vi.fn(),
}));
vi.mock("./carousel-assets.server", () => ({
  linkGeneratedCarousel: mocks.linkCarousel,
  storeCarouselSlides: vi.fn(),
}));
vi.mock("./references.server", async (original) => ({
  ...(await original<typeof import("./references.server")>()),
  resolveStudioReferences: mocks.photos,
}));
vi.mock("@/server/brand-visuals/service.server", async (original) => ({
  ...(await original<typeof import("@/server/brand-visuals/service.server")>()),
  resolveVisualReferenceUrls: mocks.style,
}));
vi.mock("@/server/assets/persist.server", () => ({
  persistAsset: mocks.save,
  signAssetPath: vi.fn(async () => "https://owned.test/signed.png"),
  linkAssetToContent: vi.fn(),
}));
import { storyFramePrompt } from "./visual-prompts.server";
import { advanceStudioJob } from "./runner.server";

type Row = Parameters<typeof advanceStudioJob>[1];
const workspace = "00000000-0000-4000-8000-000000000001";

function seriesRow(type: "story" | "carousel", slots: string[]) {
  const row = {
    id: "job",
    workspace_id: workspace,
    type,
    status: "running",
    stage: "render",
    title: "Series",
    input: { approve: false, controls: {} },
    content_item_ids: ["post"],
    asset_ids: [],
    output: {
      ...(type === "story"
        ? {
            story: {
              mode: "frames",
              frames: slots.map((_, i) => ({ heading: `Frame ${i + 1}`, body: "" })),
            },
          }
        : {
            slides: slots.map((_, i) => ({ heading: `Slide ${i + 1}`, body: "" })),
            carousel: { design: { flow: "designed" } },
          }),
      media: slots.map((slot) => ({ slot, kind: "image", ratio: "9:16", status: "pending" })),
    },
    provider_tasks: slots.map((slot) => ({
      slot,
      kind: "image",
      taskId: `task:${slot}`,
      model: "image-model",
      fallbacks: [],
      ratio: "9:16",
      prompt: `Prompt for ${slot}`,
      referenceAssets: [],
      reviewAttempts: 1,
      startedAt: Date.now(),
      state: "pending",
    })),
  } as unknown as Row;
  const client = {
    from(table: string) {
      let patch: Record<string, unknown> | null = null;
      const builder = {
        update(value: Record<string, unknown>) {
          patch = value;
          return this;
        },
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in() {
          return this;
        },
        or() {
          return this;
        },
        maybeSingle: async () => ({ data: row, error: null }),
        then(resolve: (value: unknown) => void) {
          if (patch && table === "studio_jobs") Object.assign(row, patch);
          resolve({
            data:
              table === "studio_jobs"
                ? [{ id: "job" }]
                : [{ id: "post", status: "draft", meta: {} }],
            error: null,
          });
        },
      };
      return builder;
    },
  };
  return { row, client };
}

let png = "";
let restarted = 0;
beforeEach(async () => {
  vi.clearAllMocks();
  restarted = 0;
  const bytes = await sharp({
    create: { width: 9, height: 16, channels: 3, background: "#123456" },
  })
    .png()
    .toBuffer();
  png = `data:image/png;base64,${bytes.toString("base64")}`;
  mocks.review.mockResolvedValue({ status: "pass", issues: [] });
  mocks.save.mockImplementation(async (args: { idempotencyKey: string }) => ({
    ok: true,
    asset: {
      id: args.idempotencyKey,
      storage_path: `workspace/${workspace}/assets/${args.idempotencyKey.replace(/[^a-z0-9]/gi, "")}.png`,
    },
  }));
  mocks.start.mockImplementation(async () => ({
    taskId: `retry:${++restarted}`,
    model: "image-model",
    fallbacks: [],
  }));
  mocks.linkStory.mockResolvedValue(true);
  mocks.linkCarousel.mockResolvedValue(true);
  mocks.photos.mockImplementation(async (_client: unknown, _workspace: string, ids?: string[]) =>
    (ids ?? []).map((id) => ({ id, url: `https://owned.test/${id}.png` })),
  );
  mocks.style.mockResolvedValue(["https://owned.test/old-post.png"]);
});

it("finishes a Story whose last frame was refused while the others were made", async () => {
  const { row, client } = seriesRow("story", ["frame:0", "frame:1", "frame:2"]);
  mocks.check.mockImplementation(async (taskId: string) =>
    taskId === "task:frame:2"
      ? { state: "failed", message: "Bad request", code: "invalid_request", retryable: false }
      : { state: "success", dataUrl: png },
  );
  const first = await advanceStudioJob(client, row);
  expect(first.status).toBe("running");
  expect(mocks.start).toHaveBeenCalledTimes(1);
  const retried = first.provider_tasks.find((t) => t.slot === "frame:2")!;
  expect(retried.taskId).toBe("retry:1");
  expect(retried.resubmits).toBe(1);

  mocks.check.mockResolvedValue({ state: "success", dataUrl: png });
  const second = await advanceStudioJob(client, { ...first, lease_until: null } as Row);
  expect(second.status).toBe("succeeded");
  expect(mocks.linkStory).toHaveBeenCalledTimes(1);
});

it("never deadlocks a carousel whose slides were refused together", async () => {
  const slots = ["slide:0", "slide:1", "slide:2", "slide:3", "slide:4"];
  const { row, client } = seriesRow("carousel", slots);
  // Slide 1 is made; the four sent with it are refused for balance in a second.
  mocks.check.mockImplementation(async (taskId: string) =>
    taskId === "task:slide:0"
      ? { state: "success", dataUrl: png }
      : taskId.startsWith("retry:")
        ? { state: "success", dataUrl: png }
        : {
            state: "failed",
            message: "Out of credits",
            code: "insufficient_credits",
            retryable: false,
          },
  );
  let job = await advanceStudioJob(client, row);
  // One refused slide is sent again at a time, until all are made.
  for (let poll = 0; poll < 12 && job.status === "running"; poll++)
    job = await advanceStudioJob(client, { ...job, lease_until: null } as Row);
  expect(job.status).toBe("succeeded");
  expect(restarted).toBe(4);
  expect(mocks.linkCarousel).toHaveBeenCalledTimes(1);
});

it("still fails a set when a refused picture keeps being refused", async () => {
  const { row, client } = seriesRow("story", ["frame:0", "frame:1"]);
  mocks.check.mockImplementation(async (taskId: string) =>
    taskId === "task:frame:0"
      ? { state: "success", dataUrl: png }
      : { state: "failed", message: "Out of credits", code: "insufficient_credits" },
  );
  let job = await advanceStudioJob(client, row);
  for (let poll = 0; poll < 8 && job.status === "running"; poll++)
    job = await advanceStudioJob(client, { ...job, lease_until: null } as Row);
  expect(job.status).toBe("failed");
  expect(restarted).toBe(2);
});

it("renders no further slides once slide 1 has failed for good", async () => {
  const { row, client } = seriesRow("carousel", ["slide:0", "slide:1", "slide:2"]);
  for (const task of row.provider_tasks.slice(1)) task.anchor = { slot: "slide:0" };
  mocks.check.mockResolvedValue({
    state: "failed",
    message: "Not allowed",
    code: "refusal",
    retryable: false,
  });
  const job = await advanceStudioJob(client, row);
  expect(job.status).toBe("failed");
  expect(job.error?.category).toBe("safety");
  expect(mocks.start).not.toHaveBeenCalled();
});

it("gives every directed slide the person's photo and never an old brand picture", async () => {
  const { row, client } = seriesRow("carousel", ["slide:0", "slide:1"]);
  Object.assign(row, {
    input: { approve: false, controls: { referenceAssetIds: ["shop"] } },
    output: { ...row.output, visualTaste: { rules: "Learned style", direction: {} } },
  });
  for (const task of row.provider_tasks)
    Object.assign(task, {
      referenceAssets: undefined,
      styleReferences: false,
      reviewAttempts: 0,
    });
  row.provider_tasks[1].anchor = { slot: "slide:0" };
  mocks.check.mockResolvedValue({ state: "success", dataUrl: png });
  const wanted = ["https://owned.test/signed.png", "https://owned.test/shop.png"];

  const first = await advanceStudioJob(client, row);
  expect(mocks.start).toHaveBeenCalledTimes(1);
  expect(mocks.start.mock.calls[0][0].referenceAssets).toEqual(wanted);

  // Its one redo starts from the same pictures, slide 1 first.
  mocks.review.mockResolvedValue({ status: "warn", issues: ["The headline is misspelled."] });
  await advanceStudioJob(client, { ...first, lease_until: null } as Row);
  expect(mocks.start).toHaveBeenCalledTimes(2);
  expect(mocks.start.mock.calls[1][0].referenceAssets).toEqual(wanted);
});

it("keeps the style references of a picture that was started with them", async () => {
  const { row, client } = seriesRow("story", ["frame:0"]);
  Object.assign(row, {
    output: { ...row.output, visualTaste: { rules: "Learned style", direction: {} } },
  });
  row.provider_tasks[0].reviewAttempts = 0;
  mocks.check.mockResolvedValue({ state: "success", dataUrl: png });
  mocks.review.mockResolvedValue({ status: "warn", issues: ["The headline is misspelled."] });
  await advanceStudioJob(client, row);
  expect(mocks.start.mock.calls[0][0].referenceAssets).toEqual(["https://owned.test/old-post.png"]);
});

it("reviews a Story frame against its exact words and reply choices", async () => {
  const { row, client } = seriesRow("story", ["frame:0"]);
  const frame = {
    role: "hook",
    heading: "Which roast wakes you up?",
    body: "Tell us in a reply.",
    options: ["Dark", "Light"],
  };
  row.output!.story!.frames = [frame] as never;
  row.provider_tasks[0].prompt = storyFramePrompt({
    frame,
    frames: [frame],
    index: 0,
    brandName: "Rosa",
    brandContext: "Coffee roaster. ".repeat(80),
    style: null,
  } as never);
  mocks.check.mockResolvedValue({ state: "success", dataUrl: png });
  await advanceStudioJob(client, row);
  const brief = (mocks.review.mock.calls[0][1] as string).slice(0, 2400);
  expect(brief).toContain(
    'Exact words: "Which roast wakes you up?", "Tell us in a reply.", "Dark", "Light". No other words.',
  );
});
