import { beforeEach, describe, expect, it } from "vitest";
import { KieGatewayError } from "@/lib/kie-gateway.server";
import { UGC_MODELS } from "@/lib/ugc/models";
import {
  createRenderEngine,
  MAX_SUBMIT_ATTEMPTS,
  SUBMIT_UNKNOWN,
  UNKNOWN_SUBMIT_GRACE_MS,
} from "./engine.server";
import { signRenderRef, verifiedRenderRef } from "./webhook.server";
import { buildKieInput, kieFailure, kieGenerationType, kieModelId } from "./providers/kie.server";
import type {
  ProviderCheck,
  SubmitResult,
  VideoProvider,
  VideoRenderRequest,
} from "./providers/types";
import { MemoryUgcStore } from "./store.memory";
import type { NewRenderRow } from "./store";

class FakeProvider implements VideoProvider {
  id = "kie";
  submits: VideoRenderRequest[] = [];
  submitResults: SubmitResult[] = [];
  checks: ProviderCheck[] = [];
  generationType = kieGenerationType;
  async submit(req: VideoRenderRequest) {
    this.submits.push(req);
    return (
      this.submitResults.shift() ?? {
        ok: true as const,
        taskId: `task-${this.submits.length}`,
        request: {},
        provider: "kie" as const,
        providerModel: "veo-3-1",
      }
    );
  }
  async check() {
    return this.checks.shift() ?? { state: "pending" as const, providerState: "generating" };
  }
}

const success: ProviderCheck = {
  state: "success",
  providerState: "success",
  videoUrl: "https://tempfile.aiquickdraw.com/v/x.mp4",
  costUsd: 0.3,
  meta: { creditsConsumed: 60 },
};

let clock: number;
let store: MemoryUgcStore;
let provider: FakeProvider;
let engine: ReturnType<typeof createRenderEngine>;

function newRow(overrides: Partial<NewRenderRow> = {}): NewRenderRow {
  return {
    id: `r-${Math.random().toString(36).slice(2)}`,
    workspace_id: "ws1",
    project_id: "p1",
    created_by: "u1",
    idempotency_key: `k-${Math.random()}`,
    model_key: "veo-3-1-fast",
    provider: "kie",
    provider_model: "veo-3-1",
    provider_variant: "veo3_fast",
    generation_type: "TEXT_2_VIDEO",
    duration_sec: 8,
    aspect_ratio: "9:16",
    resolution: "720p",
    audio: true,
    reference_asset_ids: [],
    script: { hook: "Hook", postCaption: "Caption" },
    settings: {},
    prompt: "A UGC ad",
    reservation_id: null,
    est_cost_usd: 0.3,
    ...overrides,
  };
}

async function start(overrides: Partial<NewRenderRow> = {}) {
  const hold = await store.reserve({
    sourceId: overrides.idempotency_key ?? `src-${Math.random()}`,
  } as never);
  const { row } = await store.insertRender(
    newRow({ reservation_id: hold.ok ? hold.id : null, ...overrides }),
  );
  return row;
}

/** Advance by claiming, as a worker would, after moving the clock. */
async function tick(id: string, ms = 60_000) {
  clock += ms;
  return engine.runDue({ worker: "w", budgetMs: 10_000, max: 5, id });
}

beforeEach(() => {
  clock = Date.parse("2026-09-16T10:00:00Z");
  store = new MemoryUgcStore(() => clock);
  provider = new FakeProvider();
  engine = createRenderEngine({
    store,
    provider,
    now: () => clock,
    log: { info() {}, warn() {}, error() {} },
    callbackUrl: () => "https://app.example/api/public/hooks/kie",
  });
});

describe("UGC render engine", () => {
  it("freezes the absence of a visual profile instead of changing an original retry", async () => {
    const row = await start({ prompt: "Original product brief" });
    let active = false;
    let reads = 0;
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
      visualContext: async () => {
        reads++;
        return active
          ? {
              rules: "New direction",
              urls: ["https://owned.test/new.png"],
              snapshot: { profileId: "new" },
            }
          : null;
      },
    });
    provider.submitResults = [{ ok: false, code: "temporary", message: "Retry", retryable: true }];
    await tick(row.id, 0);
    active = true;
    await tick(row.id);
    expect(reads).toBe(1);
    expect(provider.submits.map((req) => req.prompt)).toEqual([
      "Original product brief",
      "Original product brief",
    ]);
    expect(provider.submits[1].imageUrls).toEqual([]);
    expect((await store.getRender(row.id))?.provider_meta).toMatchObject({
      visualTaste: null,
      visualTasteResolved: true,
    });
  });
  it("keeps retries started before the visual layer on their original request", async () => {
    const row = await start({ prompt: "Existing retry brief" });
    await store.transition(row.id, ["queued"], { submit_attempts: 1 });
    let reads = 0;
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
      visualContext: async () => {
        reads++;
        return { rules: "New direction", urls: [], snapshot: { profileId: "new" } };
      },
    });
    await tick(row.id, 0);
    expect(reads).toBe(0);
    expect(provider.submits[0].prompt).toBe("Existing retry brief");
  });
  it("retains the original request when the optional visual layer is unavailable", async () => {
    const row = await start({ prompt: "Original product brief", reference_asset_ids: ["img1"] });
    const urls = ["https://signed.example/img1.png"];
    store.signImageAssets = async () => urls;
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
      visualContext: async () => {
        throw new Error("Evidence store unavailable");
      },
    });
    await tick(row.id, 0);
    expect(provider.submits[0].prompt).toBe("Original product brief");
    expect(provider.submits[0].imageUrls).toBe(urls);
    expect(provider.submits[0]).not.toHaveProperty("requireReferences");
    expect(provider.submits[0]).not.toHaveProperty("requiredReferenceCount");
    expect((await store.getRender(row.id))?.status).toBe("processing");
  });
  it("retains the frozen visual profile through provider submission and retries", async () => {
    const row = await start();
    let profile = { profileId: "original" };
    const snapshots: unknown[] = [];
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
      visualContext: async (current) => {
        const snapshot = current.provider_meta.visualTaste ?? profile;
        snapshots.push(snapshot);
        return {
          rules: "Keep the painted landscape",
          urls: ["https://owned.test/ref.png"],
          snapshot,
        };
      },
    });
    provider.submitResults = [{ ok: false, code: "temporary", message: "Retry", retryable: true }];
    await tick(row.id, 0);
    profile = { profileId: "changed" };
    await tick(row.id);
    expect(snapshots).toEqual([{ profileId: "original" }, { profileId: "original" }]);
    expect((await store.getRender(row.id))?.provider_meta.visualTaste).toEqual({
      profileId: "original",
    });
    expect(provider.submits[1].imageUrls).toContain("https://owned.test/ref.png");
  });
  it("cannot claim a render until billing activates it", async () => {
    const row = await start({ billing_ready: false });
    await engine.runDue({ worker: "w", budgetMs: 10_000, max: 5, id: row.id });
    expect(provider.submits).toHaveLength(0);
    await store.transition(row.id, ["queued"], { billing_ready: true });
    await engine.runDue({ worker: "w", budgetMs: 10_000, max: 5, id: row.id });
    expect(provider.submits).toHaveLength(1);
  });

  it("submits, polls, stores the video and captures the allowance exactly once", async () => {
    const row = await start();
    provider.checks = [{ state: "pending", providerState: "generating" }, success];

    await engine.runDue({ worker: "w", budgetMs: 10_000, max: 5, id: row.id });
    let current = (await store.getRender(row.id))!;
    expect(current.status).toBe("processing");
    expect(current.provider_task_id).toBe("task-1");
    expect(provider.submits[0].callbackUrl).toContain("/api/public/hooks/kie");

    await tick(row.id);
    expect((await store.getRender(row.id))!.status).toBe("processing");

    await tick(row.id);
    current = (await store.getRender(row.id))!;
    expect(current.status).toBe("succeeded");
    expect(current.asset_id).toBe(`asset-ugc:${row.id}:task-1`);
    expect(current.actual_cost_usd).toBe(0.3);
    expect(store.usageEvents).toEqual([{ reservationId: row.reservation_id, cost: 0.3 }]);

    // A late callback / cron pass changes nothing and never charges again.
    await tick(row.id);
    expect(store.usageEvents).toHaveLength(1);
    expect(store.persisted).toHaveLength(1);
    expect(provider.submits).toHaveLength(1);
  });

  it("a lease stops two workers from advancing the same render at once", async () => {
    const row = await start();
    const first = await store.claim("a", 5, 120, row.id);
    const second = await store.claim("b", 5, 120, row.id);
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(0);
  });

  it("releases the allowance when the provider fails the render", async () => {
    const row = await start();
    provider.checks = [
      {
        state: "failed",
        providerState: "fail",
        meta: {},
        code: "render_failed",
        message: "Blocked by safety filter",
        retryable: false,
      },
    ];
    await tick(row.id, 0);
    await tick(row.id);
    const current = (await store.getRender(row.id))!;
    expect(current.status).toBe("failed");
    expect(current.error_message).toBe("Blocked by safety filter");
    expect([...store.holds.values()][0]).toMatchObject({
      state: "released",
      reason: "render_failed",
    });
    expect(store.usageEvents).toHaveLength(0);
  });

  it("submits again when the provider's render ends in an outage, never on a refusal", async () => {
    const row = await start();
    provider.checks = [
      {
        state: "failed",
        providerState: "fail",
        meta: {},
        code: "render_failed",
        message: "Internal server error, please try again",
        retryable: true,
      },
      success,
    ];
    await tick(row.id, 0);
    await tick(row.id);
    let current = (await store.getRender(row.id))!;
    expect(current).toMatchObject({ status: "submitting", provider_task_id: null });
    expect([...store.holds.values()][0].state).not.toBe("released");
    await tick(row.id);
    expect(provider.submits).toHaveLength(2);
    await tick(row.id);
    await tick(row.id);
    current = (await store.getRender(row.id))!;
    expect(current.status).toBe("succeeded");
    expect(store.usageEvents).toHaveLength(1);
  });

  it("retries transient submit errors with backoff, then fails and releases", async () => {
    const row = await start();
    const transient: SubmitResult = {
      ok: false,
      code: "provider_network",
      message: "down",
      retryable: true,
    };
    provider.submitResults = Array.from({ length: MAX_SUBMIT_ATTEMPTS }, () => transient);

    await tick(row.id, 0);
    let current = (await store.getRender(row.id))!;
    expect(current.status).toBe("submitting");
    expect(current.submit_attempts).toBe(1);
    // Not due yet: backoff is respected.
    await tick(row.id, 1_000);
    expect(provider.submits).toHaveLength(1);

    for (let i = 0; i < MAX_SUBMIT_ATTEMPTS; i++) await tick(row.id, 10 * 60_000);
    current = (await store.getRender(row.id))!;
    expect(current.status).toBe("failed");
    expect(provider.submits).toHaveLength(MAX_SUBMIT_ATTEMPTS);
    expect([...store.holds.values()][0].state).toBe("released");
  });

  it("fails fast on a non-retryable rejection", async () => {
    const row = await start();
    provider.submitResults = [
      { ok: false, code: "provider_rejected", message: "Ratio error", retryable: false },
    ];
    await tick(row.id, 0);
    const current = (await store.getRender(row.id))!;
    expect(current).toMatchObject({ status: "failed", error_code: "provider_rejected" });
    expect(provider.submits).toHaveLength(1);
  });

  it("keeps an accepted render alive past the old timeout and stores a late result", async () => {
    const row = await start();
    await tick(row.id, 0);
    await tick(row.id, 31 * 60_000);
    expect((await store.getRender(row.id))!).toMatchObject({
      status: "processing",
      provider_state: "generating",
    });
    expect([...store.holds.values()][0].state).toBe("held");

    provider.checks = [success];
    await tick(row.id, 60_000);
    expect((await store.getRender(row.id))!).toMatchObject({ status: "succeeded" });
    expect([...store.holds.values()][0].state).toBe("captured");
    expect(provider.submits).toHaveLength(1);
  });

  it("retries storage, and never re-renders or double-charges while doing so", async () => {
    const row = await start();
    provider.checks = [success];
    store.persistFailures = 2;
    await tick(row.id, 0);
    await tick(row.id);
    expect((await store.getRender(row.id))!.status).toBe("persisting");
    await tick(row.id, 2 * 60_000);
    await tick(row.id, 3 * 60_000);
    const current = (await store.getRender(row.id))!;
    expect(current.status).toBe("succeeded");
    expect(provider.submits).toHaveLength(1);
    expect(store.usageEvents).toHaveLength(1);
  });

  it("sends signed reference images and fails clearly when they are gone", async () => {
    store.images.set("img1", "https://signed.example/img1.png");
    const withImage = await start({ reference_asset_ids: ["img1", "missing"] });
    await tick(withImage.id, 0);
    expect(provider.submits[0].imageUrls).toEqual(["https://signed.example/img1.png"]);

    const gone = await start({ reference_asset_ids: ["missing"] });
    await tick(gone.id, 0);
    expect(await store.getRender(gone.id)).toMatchObject({
      status: "failed",
      error_code: "reference_missing",
    });
  });

  it("the same idempotency key returns the same render", async () => {
    const a = await store.insertRender(newRow({ idempotency_key: "click-1" }));
    const b = await store.insertRender(newRow({ idempotency_key: "click-1" }));
    expect(a.created).toBe(true);
    expect(b.created).toBe(false);
    expect(b.row.id).toBe(a.row.id);
  });

  it("cancels only before rendering starts, returning the allowance", async () => {
    const queued = await start();
    expect((await engine.cancel(queued)).ok).toBe(true);
    expect([...store.holds.values()][0].state).toBe("released");

    const running = await start();
    await tick(running.id, 0);
    const result = await engine.cancel((await store.getRender(running.id))!);
    expect(result.ok).toBe(false);
    expect(result.row.status).toBe("processing");
  });
});

describe("Kie provider mapping", () => {
  const base = {
    prompt: "p",
    durationSec: 8,
    aspectRatio: "9:16" as const,
    resolution: "720p" as const,
  };

  it("builds Veo 3.1 reference-to-video input with the tier in input.model", () => {
    expect(
      buildKieInput({
        ...base,
        model: UGC_MODELS.draft,
        imageUrls: ["a", "b", "c", "d"],
      }),
    ).toEqual({
      prompt: "p",
      model: "veo3_lite",
      generation_type: "REFERENCE_2_VIDEO",
      image_urls: ["a", "b", "c"],
      aspect_ratio: "9:16",
      resolution: "720p",
      duration: 8,
      enable_translation: false,
    });
  });

  it.each(["standard", "long", "cinematic"] as const)("makes %s on Muse Video 2", (key) => {
    const model = UGC_MODELS[key];
    const input = buildKieInput({ ...base, model, imageUrls: ["a"] });
    expect(input).toMatchObject({
      reference_images: ["a"],
      ratio: "9:16",
      resolution: "720p",
      duration: 8,
    });
    expect(String(input.prompt)).toContain("@Image1");
    expect(String(input.prompt)).toMatch(/\np$/);
    expect(kieModelId(model, 1, base)).toBe("muse/video-2-0");
    expect(kieModelId(model, 0, base)).toBe("muse/video-2-0");
    // No picture: the prompt goes as it is.
    expect(buildKieInput({ ...base, model, imageUrls: [] })).toMatchObject({ prompt: "p" });
  });

  it("continues a chained clip on Muse from the clip before", () => {
    const req = {
      ...base,
      model: UGC_MODELS.standard,
      imageUrls: ["frame", "product"],
      firstFrame: true,
      previousVideoUrl: "https://kie/clip.mp4",
    };
    const input = buildKieInput(req);
    expect(input).toMatchObject({
      previous_video: "https://kie/clip.mp4",
      reference_images: ["product"],
    });
    expect(String(input.prompt)).toContain("Continue the previous video");
    expect(kieModelId(req.model, 2, req)).toBe("muse/video-2-0");
  });

  it("keeps exact openings and big sizes on the model that can make them", () => {
    const framed = { ...base, firstFrame: true };
    expect(kieModelId(UGC_MODELS.standard, 1, framed)).toBe("grok-imagine-video-1-5-preview");
    expect(kieModelId(UGC_MODELS.long, 1, framed)).toBe("wan/3-0-video");
    expect(kieModelId(UGC_MODELS.long, 0, { ...base, resolution: "1080p" })).toBe("wan/3-0-video");
    // MiniMax has no exact opening, so Cinematic opens on @Image1 with Muse.
    expect(kieModelId(UGC_MODELS.cinematic, 1, framed)).toBe("muse/video-2-0");
    expect(
      buildKieInput({ ...framed, model: UGC_MODELS.cinematic, imageUrls: ["post"] }).prompt,
    ).toContain("opens directly on @Image1");
  });

  it("opens Standard on exact first and last frames with Grok Imagine 1.5", () => {
    const framed = buildKieInput({
      ...base,
      model: UGC_MODELS.standard,
      imageUrls: ["post"],
      firstFrame: true,
      lastFrameUrl: "end",
    });
    expect(framed).toMatchObject({ first_frame_url: "post", last_frame_url: "end" });
    expect(framed).not.toHaveProperty("image_urls");
    const long = buildKieInput({
      ...base,
      model: UGC_MODELS.standard,
      prompt: "x".repeat(6000),
      imageUrls: ["post"],
      firstFrame: true,
    });
    expect(String(long.prompt).length).toBeLessThanOrEqual(4096);
  });

  it("opens Veo on the exact picture, and settles on the last one, when asked", () => {
    expect(
      buildKieInput({
        ...base,
        model: UGC_MODELS.draft,
        imageUrls: ["post", "style"],
        firstFrame: true,
        lastFrameUrl: "post-again",
      }),
    ).toMatchObject({
      generation_type: "FIRST_AND_LAST_FRAMES_2_VIDEO",
      image_urls: ["post", "post-again"],
    });
    expect(
      buildKieInput({ ...base, model: UGC_MODELS.draft, imageUrls: ["frame"], firstFrame: true }),
    ).toMatchObject({ generation_type: "FIRST_AND_LAST_FRAMES_2_VIDEO", image_urls: ["frame"] });
    // Without the flag a picture is still a reference.
    expect(kieGenerationType(UGC_MODELS.draft, 1)).toBe("REFERENCE_2_VIDEO");
  });

  it("builds Gemini Omni 1.2 input: references only, integer duration, 6 images max", () => {
    const refs = Array.from({ length: 9 }, (_, i) => `i${i}`);
    const input = buildKieInput({ ...base, model: UGC_MODELS.premium, imageUrls: refs });
    expect(input).toEqual({
      prompt: "p",
      image_urls: refs.slice(0, 6),
      duration: 8,
      aspect_ratio: "9:16",
      resolution: "720p",
    });
    // A first frame can't be combined with references, so it is never sent.
    expect(input).not.toHaveProperty("first_frame_url");
    expect(kieModelId(UGC_MODELS.premium, 2)).toBe("google/gemini-omni-flash-1-2");
  });

  it("builds MiniMax H3 input for 2K and picks text- or reference-to-video", () => {
    expect(
      buildKieInput({ ...base, model: UGC_MODELS.cinematic, resolution: "2k", imageUrls: ["a"] }),
    ).toEqual({
      prompt: "p",
      reference_image_urls: ["a"],
      aspect_ratio: "9:16",
      resolution: "2K",
      duration: 8,
    });
    expect(kieModelId(UGC_MODELS.cinematic, 0, { ...base, resolution: "2k" })).toBe(
      "minimax-h3/text-to-video",
    );
    expect(kieModelId(UGC_MODELS.cinematic, 2, { ...base, resolution: "2k" })).toBe(
      "minimax-h3/reference-to-video",
    );
  });

  it("uses text-to-video for the Veo draft tier without images", () => {
    expect(buildKieInput({ ...base, model: UGC_MODELS.draft, imageUrls: [] })).toMatchObject({
      model: "veo3_lite",
      generation_type: "TEXT_2_VIDEO",
    });
  });

  it("builds Wan 3.0 input for a Long take at 1080p", () => {
    expect(
      buildKieInput({
        ...base,
        resolution: "1080p",
        durationSec: 12,
        model: UGC_MODELS.long,
        imageUrls: ["a"],
      }),
    ).toEqual({
      prompt: "p",
      reference_image_urls: ["a"],
      aspect_ratio: "9:16",
      resolution: "1080P",
      duration: 12,
      audio: true,
      nsfw_checker: true,
    });
  });

  it("opens Wan animation on its keyframe and Gemini Omni on an exact first frame", () => {
    expect(
      buildKieInput({ ...base, durationSec: 8, model: UGC_MODELS.animation, imageUrls: ["k"] }),
    ).toMatchObject({ first_frame_url: "k", duration: 8 });
    const omni = buildKieInput({
      ...base,
      durationSec: 8,
      model: UGC_MODELS.premium,
      imageUrls: ["post", "ref"],
      firstFrame: true,
      lastFrameUrl: "end",
    });
    expect(omni).toMatchObject({ first_frame_url: "post", last_frame_url: "end", duration: 8 });
    expect(omni).not.toHaveProperty("image_urls");
    // Without a first frame, product photos stay references.
    expect(
      buildKieInput({ ...base, durationSec: 8, model: UGC_MODELS.premium, imageUrls: ["a", "b"] }),
    ).toMatchObject({ image_urls: ["a", "b"] });
  });

  it("maps Kie errors to retryable / final failures", () => {
    expect(kieFailure(new KieGatewayError(400, "no credits", "request", 402))).toMatchObject({
      code: "provider_credits",
      retryable: false,
      definite: true,
    });
    expect(kieFailure(new KieGatewayError(502, "blip", "provider", 500)).retryable).toBe(true);
    // An unknown outcome is never "definite": Kie may already be rendering it.
    expect(kieFailure(new KieGatewayError(504, "timed out", "timeout")).definite).toBeUndefined();
    expect(kieFailure(new KieGatewayError(502, "reset", "network")).definite).toBeUndefined();
    expect(kieFailure(new KieGatewayError(422, "Ratio error", "request", 422))).toMatchObject({
      code: "provider_rejected",
      message: "That combination of settings didn't work. Try changing one of them.",
      retryable: false,
    });
    expect(kieFailure(new KieGatewayError(503, "x", "configuration")).retryable).toBe(false);
  });
});

describe("a create call with an unknown outcome is never paid for twice blindly", () => {
  const timeout: SubmitResult = {
    ok: false,
    code: "provider_timeout",
    message: "timed out",
    retryable: true,
  };

  it("names the render in the callback URL it hands the provider", async () => {
    const seen: string[] = [];
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
      callbackUrl: (row) => {
        seen.push(row.id);
        return `https://app.example/api/public/hooks/kie?render=${row.id}`;
      },
    });
    const row = await start();
    await tick(row.id, 0);
    expect(seen).toEqual([row.id]);
    expect(provider.submits[0].callbackUrl).toContain(row.id);
  });

  it("waits for the callback before submitting again", async () => {
    const row = await start();
    provider.submitResults = [timeout];
    await tick(row.id, 0);
    let current = (await store.getRender(row.id))!;
    expect(current).toMatchObject({ status: "submitting", error_code: SUBMIT_UNKNOWN });
    // The usual 30 s backoff would have submitted again by now.
    await tick(row.id, 5 * 60_000);
    expect(provider.submits).toHaveLength(1);
    // No callback within the grace period: one more submission.
    await tick(row.id, UNKNOWN_SUBMIT_GRACE_MS);
    expect(provider.submits).toHaveLength(2);
    current = (await store.getRender(row.id))!;
    expect(current.status).toBe("processing");
  });

  it("adopts the task its callback names, and finishes without a second submission", async () => {
    const row = await start();
    provider.submitResults = [timeout];
    await tick(row.id, 0);
    const adopted = await engine.adopt(row.id, "orphan-task", "kie");
    expect(adopted).toMatchObject({ status: "processing", provider_task_id: "orphan-task" });
    provider.checks = [success];
    await tick(row.id, 1_000);
    await tick(row.id, 1_000);
    const current = (await store.getRender(row.id))!;
    expect(current.status).toBe("succeeded");
    expect(provider.submits).toHaveLength(1);
  });

  it("an interrupted create waits for its callback and is never sent twice", async () => {
    const row = await start();
    let sent = 0;
    provider.submit = () => {
      sent++;
      return new Promise<SubmitResult>(() => {}); // the process dies mid-call
    };
    void tick(row.id, 0);
    await expect.poll(() => sent).toBe(1);
    expect(await store.getRender(row.id)).toMatchObject({
      status: "submitting",
      error_code: SUBMIT_UNKNOWN,
      submit_attempts: 1,
    });
    // The lease has ended, so another worker may look: it must not send it again.
    await tick(row.id, 5 * 60_000);
    expect(sent).toBe(1);
    expect(await engine.adopt(row.id, "orphan-task", "kie")).toMatchObject({
      status: "processing",
      provider_task_id: "orphan-task",
    });
  });

  it("a create that throws part way waits like a timeout", async () => {
    const row = await start();
    let sent = 0;
    provider.submit = async () => {
      sent++;
      throw new Error("socket closed");
    };
    await tick(row.id, 0);
    await tick(row.id, 5 * 60_000);
    expect(sent).toBe(1);
    expect(await store.getRender(row.id)).toMatchObject({
      error_code: SUBMIT_UNKNOWN,
      submit_attempts: 1,
    });
  });

  it("adopts nothing for a render that wasn't waiting on an unknown create", async () => {
    const row = await start();
    expect(await engine.adopt(row.id, "t", "kie")).toBeNull(); // still queued
    await tick(row.id, 0); // submitted fine
    expect(await engine.adopt(row.id, "other", "kie")).toBeNull();
    expect((await store.getRender(row.id))?.provider_task_id).toBe("task-1");
  });

  it("keeps the quick retry for a definite refusal (rate limit)", async () => {
    const row = await start();
    provider.submitResults = [
      {
        ok: false,
        code: "provider_rate_limit",
        message: "slow down",
        retryable: true,
        definite: true,
      },
    ];
    await tick(row.id, 0);
    await tick(row.id, 60_000);
    expect(provider.submits).toHaveLength(2);
  });

  it("without a callback there is nothing to wait for: quick retry as before", async () => {
    engine = createRenderEngine({
      store,
      provider,
      now: () => clock,
      log: { info() {}, warn() {}, error() {} },
    });
    const row = await start();
    provider.submitResults = [timeout];
    await tick(row.id, 0);
    await tick(row.id, 60_000);
    expect(provider.submits).toHaveLength(2);
  });

  it("only trusts a render reference it signed", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const ref = signRenderRef(id, "key");
    const url = (r: string) => new URL(`https://app.example/h?render=${id}&ref=${r}`);
    expect(verifiedRenderRef(url(ref), "key")).toBe(id);
    expect(verifiedRenderRef(url(ref), "other-key")).toBeNull();
    expect(verifiedRenderRef(url("forged"), "key")).toBeNull();
    expect(verifiedRenderRef(url(ref), undefined)).toBeNull();
    expect(
      verifiedRenderRef(new URL(`https://app.example/h?render=x&ref=${ref}`), "key"),
    ).toBeNull();
  });
});
