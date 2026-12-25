import { beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";
const mocks = vi.hoisted(() => ({
  check: vi.fn(),
  start: vi.fn(),
  review: vi.fn(),
  logo: vi.fn(),
  save: vi.fn(),
  download: vi.fn(),
  events: [] as string[],
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
// Job writes go through the same authorized fixture the test passes in.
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
vi.mock("./logo-overlay.server", () => ({
  overlayBrandLogo: mocks.logo,
  placeBrandLogo: async (image: string, ...rest: unknown[]) => ({
    dataUrl: await mocks.logo(image, ...rest),
    placement: { corner: "bottom-right", moved: false, skipped: false },
  }),
}));
vi.mock("@/server/assets/storage.server", async (original) => ({
  ...(await original<typeof import("@/server/assets/storage.server")>()),
  downloadAssetObject: mocks.download,
}));
vi.mock("@/server/assets/persist.server", () => ({
  persistAsset: mocks.save,
  signAssetPath: vi.fn(),
  linkAssetToContent: vi.fn(),
}));
import { advanceStudioJob } from "./runner.server";
type Row = Parameters<typeof advanceStudioJob>[1];
const workspace = "00000000-0000-4000-8000-000000000001";
function fixture(reviewAttempts = 1) {
  const references = ["https://owned.test/original-reference.png"];
  const row = {
    id: "job",
    workspace_id: workspace,
    type: "image",
    status: "running",
    stage: "render",
    title: "Original title",
    input: { approve: true, controls: {} },
    content_item_ids: ["post"],
    asset_ids: [],
    output: {
      concept: "Original concept",
      media: [{ slot: "main", kind: "image", ratio: "1:1", status: "pending" }],
    },
    provider_tasks: [
      {
        slot: "main",
        kind: "image",
        taskId: "original-task",
        model: "original-model",
        fallbacks: ["next-model"],
        ratio: "1:1",
        prompt: "Original artwork prompt",
        referenceAssets: references,
        reviewAttempts,
        logo: { url: "https://owned.test/logo.png", corner: "bottom-right" },
        startedAt: Date.now(),
        state: "pending",
      },
    ],
  } as unknown as Row;
  const contentWrites: Record<string, unknown>[] = [];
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
          if (patch) {
            if (table === "studio_jobs") Object.assign(row, patch);
            else contentWrites.push(patch);
          }
          resolve({
            data:
              table === "studio_jobs"
                ? [{ id: "job" }]
                : [{ id: "post", status: "pending", meta: {} }],
            error: null,
          });
        },
      };
      return builder;
    },
  };
  return { row, client, references, contentWrites };
}
beforeEach(async () => {
  vi.clearAllMocks();
  mocks.events.length = 0;
  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#123456" } })
    .png()
    .toBuffer();
  mocks.check.mockResolvedValue({
    state: "success",
    dataUrl: `data:image/png;base64,${png.toString("base64")}`,
  });
  mocks.review.mockImplementation(async () => {
    mocks.events.push("review");
    return { status: "warn", issues: ["Headline could be clearer."] };
  });
  mocks.logo.mockImplementation(async (image: string) => {
    mocks.events.push("logo");
    return image;
  });
  mocks.save.mockImplementation(async () => {
    mocks.events.push("save");
    return {
      ok: true,
      asset: { id: "asset", storage_path: `workspace/${workspace}/assets/asset/original.png` },
    };
  });
  mocks.start.mockResolvedValue({ taskId: "next-task", model: "next-model", fallbacks: [] });
});
it("retains legacy review, logo placement, saving and requested approval with advisory warnings", async () => {
  const { row, client, contentWrites } = fixture();
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(mocks.events).toEqual(["review", "logo", "save"]);
  expect(contentWrites).toContainEqual(expect.objectContaining({ status: "approved" }));
  expect(result.output?.warnings).toContain("Visual review: Headline could be clearer.");
  expect(mocks.start).not.toHaveBeenCalled();
});
it("keeps a taste note as a note instead of paying for a second render", async () => {
  const { row, client } = fixture(0);
  const result = await advanceStudioJob(client, row);
  expect(mocks.start).not.toHaveBeenCalled();
  expect(result.output?.warnings).toContain("Visual review: Headline could be clearer.");
});
it("re-renders a hard defect once, fix first, with the exact reference packet", async () => {
  const { row, client, references } = fixture(0);
  mocks.review.mockImplementation(async () => {
    mocks.events.push("review");
    return { status: "warn", issues: ['The headline is misspelled: "Sumer".'] };
  });
  await advanceStudioJob(client, row);
  expect(mocks.start).toHaveBeenCalledTimes(1);
  expect(mocks.start.mock.calls[0][0].referenceAssets).toBe(references);
  expect(mocks.start.mock.calls[0][0].meterRoute).toBe("studio.image.rerender");
  const repair: string = mocks.start.mock.calls[0][0].prompt;
  // The fix comes before the artwork prompt so the image model's limit can't cut it.
  expect(repair.indexOf("The previous render was rejected")).toBeLessThan(
    repair.indexOf("Original artwork prompt"),
  );
  expect(repair).toContain('- The headline is misspelled: "Sumer".');
  expect(mocks.logo).not.toHaveBeenCalled();
  // The first picture is kept aside, unlinked, so the better of the two ships.
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(mocks.save.mock.calls[0][0]).toMatchObject({
    contentItemIds: [],
    metadata: { source: "studio_review_first" },
  });
  expect(row.provider_tasks[0].reviewAttempts).toBe(1);
});
it("retains existing model fallback and references when the original image provider fails", async () => {
  const { row, client, references } = fixture();
  mocks.check.mockResolvedValue({ state: "failed", message: "Provider unavailable" });
  await advanceStudioJob(client, row);
  expect(mocks.start.mock.calls[0][0]).toEqual({
    prompt: "Original artwork prompt",
    size: "1024x1024",
    model: "next-model",
    referenceAssets: references,
    meterRoute: "studio.image.rerender",
  });
  expect(mocks.review).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
});
it.each([
  {
    code: "refusal",
    retryable: false,
    message: "This request is blocked by Mellox's AI safety policy.",
  },
  {
    code: "safety_unavailable",
    retryable: true,
    message: "Safety review could not complete. Generation is paused; try again later.",
  },
])("preserves $code and never switches models for safety decisions", async (failure) => {
  const { row, client } = fixture();
  mocks.check.mockResolvedValue({ state: "failed", ...failure });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("failed");
  expect(result.error).toEqual({
    category: "safety",
    message: failure.message,
    retryable: failure.retryable,
  });
  expect(mocks.start).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
});

it("saves new versions without touching the post, and a missed one is only a warning", async () => {
  const { row, client } = fixture();
  const task = row.provider_tasks[0];
  Object.assign(row, {
    parent_job_id: "parent",
    input: {
      controls: { variationCount: 2 },
      refine: { instruction: "More versions", target: "variations" },
    },
    output: {
      media: [
        { slot: "main", kind: "image", ratio: "1:1", status: "ready", assetId: "kept" },
        { slot: "option:0", kind: "image", ratio: "1:1", status: "pending" },
        { slot: "option:1", kind: "image", ratio: "1:1", status: "pending" },
      ],
    },
    provider_tasks: [
      { ...task, slot: "option:0", taskId: "v0" },
      { ...task, slot: "option:1", taskId: "v1", fallbacks: [] },
    ],
  });
  mocks.review.mockResolvedValue({ status: "pass", issues: [] });
  // The first version renders like any picture; the second is refused by the
  // model (a burst refusal would be sent again, image-retry.ts).
  const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#123456" } })
    .png()
    .toBuffer();
  mocks.check.mockReset();
  mocks.check
    .mockResolvedValueOnce({
      state: "success",
      dataUrl: `data:image/png;base64,${png.toString("base64")}`,
    })
    .mockResolvedValueOnce({
      state: "failed",
      message: "Provider unavailable",
      code: "refusal",
      retryable: false,
    });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(mocks.save.mock.calls[0][0].contentItemIds).toEqual([]);
  const media = result.output?.media ?? [];
  expect(media.find((m) => m.slot === "main")?.assetId).toBe("kept");
  expect(media.find((m) => m.slot === "option:0")?.status).toBe("ready");
  expect(result.output?.warnings).toContain(
    "1 of 2 versions couldn't be made. You weren't charged for them.",
  );
});

/* ───────── a finished picture is never lost to its follow-up ───────── */

const FIRST_PATH = `workspace/${workspace}/assets/first/original.png`;
const firstRender = (hard: boolean) => ({
  storagePath: FIRST_PATH,
  score: 6.2,
  hard,
  review: { status: "warn", issues: ["The light is flat."] },
});
/** The first take's own bytes, unlike the redo's, so a test can tell them apart. */
async function storedFirst() {
  const bytes = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#fff" } })
    .png()
    .toBuffer();
  mocks.download.mockResolvedValue({ data: new Blob([new Uint8Array(bytes)]), error: null });
  return `data:image/png;base64,${bytes.toString("base64")}`;
}
const savedPicture = () => mocks.save.mock.calls.at(-1)![0].dataUrl;

it("works from the row its lease returned, never the older one it was handed", async () => {
  const { row, client } = fixture();
  const stale = structuredClone(row);
  row.provider_tasks[0].taskId = "redo-already-started";
  const leasing = {
    from(table: string) {
      const builder = client.from(table);
      const then = builder.then.bind(builder);
      builder.then = (resolve) =>
        then((value) => resolve(table === "studio_jobs" ? { data: [row], error: null } : value));
      return builder;
    },
  };
  mocks.check.mockResolvedValue({ state: "pending" });
  await advanceStudioJob(leasing, stale);
  expect(mocks.check.mock.calls.map((call) => call[0])).toEqual(["redo-already-started"]);
  expect(mocks.start).not.toHaveBeenCalled();

  // Another poll finished everything in between: nothing is checked or reviewed again.
  mocks.check.mockClear();
  row.provider_tasks[0].state = "done";
  await advanceStudioJob(leasing, stale);
  expect(mocks.check).not.toHaveBeenCalled();
  expect(mocks.review).not.toHaveBeenCalled();
});

it("keeps a finished picture when its redo cannot start", async () => {
  const { row, client } = fixture(0);
  mocks.review.mockResolvedValue({
    status: "warn",
    issues: ['The headline is misspelled: "Sumer".'],
  });
  mocks.start.mockRejectedValue(new Error("no budget left"));
  const result = await advanceStudioJob(client, row);
  expect(mocks.start).toHaveBeenCalledTimes(1);
  expect(result.status).toBe("succeeded");
  expect(result.output?.media?.[0].status).toBe("ready");
  expect(result.output?.warnings).toContain('Visual review: The headline is misspelled: "Sumer".');
});

it("puts the first picture back when its redo is lost for good", async () => {
  const { row, client } = fixture();
  const first = await storedFirst();
  Object.assign(row.provider_tasks[0], {
    firstRender: firstRender(false),
    lostRestarts: 1,
    startedAt: Date.now() - 24 * 60 * 60_000,
  });
  mocks.check.mockResolvedValue({ state: "pending" });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(savedPicture()).toBe(first);
  expect(mocks.start).not.toHaveBeenCalled();
});

it.each([
  { code: "safety_unavailable", status: "succeeded" },
  { code: "refusal", status: "failed" },
])("a redo ended by $code leaves the job $status", async ({ code, status }) => {
  const { row, client } = fixture();
  await storedFirst();
  Object.assign(row.provider_tasks[0], { firstRender: firstRender(false), fallbacks: [] });
  mocks.check.mockResolvedValue({ state: "failed", message: "Stopped", code, retryable: false });
  expect((await advanceStudioJob(client, row)).status).toBe(status);
});

it("puts the first picture back when the redo's stand-in model cannot start", async () => {
  const { row, client } = fixture();
  const first = await storedFirst();
  Object.assign(row.provider_tasks[0], { firstRender: firstRender(false) });
  mocks.check.mockResolvedValue({ state: "failed", message: "Provider unavailable" });
  mocks.start.mockRejectedValue(new Error("no budget left"));
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(savedPicture()).toBe(first);
});

it.each([
  { hard: false, keepsFirst: true },
  { hard: true, keepsFirst: false },
])("an unreviewed redo of a first take (hard: $hard)", async ({ hard, keepsFirst }) => {
  const { row, client } = fixture();
  const first = await storedFirst();
  Object.assign(row.provider_tasks[0], { firstRender: firstRender(hard) });
  mocks.review.mockResolvedValue(null);
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(savedPicture() === first).toBe(keepsFirst);
  expect(
    result.output?.warnings?.some((note) => note.startsWith("Visual review was unavailable")),
  ).toBe(!keepsFirst);
});

it("saves a reviewed picture again after a storage hiccup, without another render", async () => {
  const { row, client } = fixture();
  mocks.save.mockResolvedValueOnce({ ok: false, status: 502, message: "supabase upload 502" });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(mocks.save).toHaveBeenCalledTimes(2);
  expect(mocks.review).toHaveBeenCalledTimes(1);
  expect(mocks.start).not.toHaveBeenCalled();
});

it("fails plainly when a picture still can't be saved", async () => {
  const { row, client } = fixture();
  mocks.save.mockResolvedValue({ ok: false, status: 502, message: "supabase upload 502" });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("failed");
  expect(mocks.save).toHaveBeenCalledTimes(3);
  expect(result.error).toMatchObject({ category: "provider", retryable: true });
  expect(JSON.stringify([result.error, result.output?.media])).not.toMatch(/supabase/i);
});

it("never shows a supplier's own words on a post kept without its picture", async () => {
  const { row, client } = fixture();
  Object.assign(row, { type: "social" });
  Object.assign(row.provider_tasks[0], { fallbacks: [], resubmits: 2 });
  mocks.check.mockResolvedValue({
    state: "failed",
    message: "OpenRouter is out of credits. Add credits in OpenRouter.",
    code: "insufficient_credits",
    retryable: false,
  });
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect(result.output?.partial?.[0].target).toBe("media");
  expect(JSON.stringify(result.output)).not.toMatch(/openrouter/i);
});
