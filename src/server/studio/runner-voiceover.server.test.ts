// A video whose planned voiceover is missing says so. Nothing is paid here.
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ collect: vi.fn(), mix: vi.fn(), save: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("./job-writer.server", () => ({ studioJobWriter: (client: unknown) => client }));
vi.mock("@/lib/feature-flags", () => ({
  isAudienceAutoScoreEnabled: () => false,
  creativeSkillsFor: () => ({}),
}));
vi.mock("./audio/soundtrack.server", () => ({
  collectSoundtrack: mocks.collect,
  mixSoundtrack: mocks.mix,
  meterSoundtrack: vi.fn(),
}));
vi.mock("@/server/studio/video/qa.server", () => ({
  checkStudioVideo: async () => ({
    failures: [],
    technicalFailures: [],
    frames: [],
    visualUnavailable: false,
    probe: { duration: 8, width: 720, height: 1280, hasAudio: true },
  }),
}));
vi.mock("@/lib/studio/video/overlay", () => ({ textCues: () => [] }));
vi.mock("@/server/ugc/providers/routed.server", () => ({
  routedVideoProvider: {
    check: async () => ({
      state: "success",
      videoUrl: "https://owned.test/clip.mp4",
      downloaded: { dataUrl: "data:video/mp4;base64,AAAA" },
      costUsd: 0,
    }),
  },
}));
vi.mock("@/server/assets/persist.server", () => ({
  persistAsset: mocks.save,
  signAssetPath: vi.fn(),
  linkAssetToContent: vi.fn(),
}));
import { advanceStudioJob } from "./runner.server";
type Row = Parameters<typeof advanceStudioJob>[1];

function videoJob() {
  const row = {
    id: "job",
    workspace_id: "00000000-0000-4000-8000-000000000001",
    type: "video",
    status: "running",
    stage: "render",
    title: "Reel",
    created_at: new Date().toISOString(),
    stage_at: new Date().toISOString(),
    input: { approve: false, controls: {}, intent: { brief: "A reel" } },
    content_item_ids: ["post"],
    asset_ids: [],
    output: {
      videoPlan: { kind: "story", voice: true, clipSeconds: [8], storyboard: { scenes: [] } },
      media: [{ slot: "main", kind: "video", ratio: "9:16", status: "pending" }],
    },
    provider_tasks: [
      {
        slot: "main",
        kind: "video",
        provider: "kie",
        taskId: "clip",
        model: "video-model",
        fallbacks: [],
        ratio: "9:16",
        prompt: "A reel",
        startedAt: Date.now(),
        state: "pending",
        video: {
          audio: true,
          clipPrompts: ["One clip"],
          soundtrack: { voice: { taskId: "voice" }, music: { taskId: "music" } },
        },
      },
    ],
  } as unknown as Row;
  const client = {
    from(table: string) {
      let patch: Record<string, unknown> | null = null;
      const query = {
        update(value: Record<string, unknown>) {
          patch = value;
          return this;
        },
        select: () => query,
        eq: () => query,
        in: () => query,
        or: () => query,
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
      return query;
    },
  };
  return { row, client };
}

const NOTE = /voiceover couldn't be added/;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockResolvedValue({ ok: true, asset: { id: "video", storage_path: "path.mp4" } });
});

it.each([
  { name: "both parts are mixed", voiceUrl: "https://a.test/v.mp3", mixed: true, warns: false },
  { name: "the voice failed", voiceUrl: undefined, mixed: false, warns: true },
  {
    name: "the voice could not be downloaded",
    voiceUrl: "https://a.test/v.mp3",
    mixed: false,
    warns: true,
  },
])("delivers the video when $name (warning: $warns)", async ({ voiceUrl, mixed, warns }) => {
  mocks.collect.mockResolvedValue({
    voiceUrl,
    musicUrl: "https://a.test/m.mp3",
    pending: false,
    costs: [],
  });
  mocks.mix.mockImplementation(
    async (
      _video: string,
      _sound: unknown,
      opts: { onMixed?: (parts: { voice: boolean; music: boolean }) => void },
    ) => {
      opts.onMixed?.({ voice: mixed, music: true });
      return "data:video/mp4;base64,BBBB";
    },
  );
  const { row, client } = videoJob();
  const result = await advanceStudioJob(client, row);
  expect(result.status).toBe("succeeded");
  expect((result.output?.warnings ?? []).some((note) => NOTE.test(note))).toBe(warns);
});
