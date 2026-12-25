import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ video: vi.fn(), image: vi.fn(), create: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("@/server/studio/runner.server", () => ({ createStudioJob: mocks.create }));
vi.mock("@/server/ai/provider-funds.server", () => ({ textFundsOut: async () => false }));
vi.mock("@/server/ai/image-funds.server", () => ({
  imageFundsPaused: mocks.image,
  videoFundsPaused: mocks.video,
  PICTURES_PAUSED: "pictures paused",
  VIDEOS_PAUSED: "videos paused",
  WRITING_PAUSED: "writing paused",
}));
// The first thing after the funds checks: reaching it means the job was let through.
vi.mock("./business-kind.server", () => ({
  workspaceSellsService: async () => {
    throw new Error("let through");
  },
}));

import type { CreateJobInput } from "@/lib/studio/jobs";
import { createBilledStudioJob } from "./billed.server";

const make = (type: CreateJobInput["type"], controls: Record<string, unknown>, extra = {}) =>
  createBilledStudioJob({
    client: {},
    workspaceId: "00000000-0000-4000-8000-0000000000aa",
    userId: "user",
    role: "editor",
    input: {
      type,
      idempotencyKey: "key",
      intent: { brief: "Our new spring menu" },
      controls: { noProduct: true, ...controls },
      ...extra,
    } as unknown as CreateJobInput,
  });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.video.mockResolvedValue(true);
  mocks.image.mockResolvedValue(false);
});

describe("a video while no provider can pay for one", () => {
  it.each([
    ["an AI video", "video", {}],
    ["its storyboard", "video", { videoMode: "generate", videoPreview: true }],
    ["a video Story", "story", { storyMode: "video" }],
    ["a recap that animates photos", "video", { videoMode: "recap", recapMotion: "ai" }],
  ] as const)("refuses %s before anything is spent", async (_name, type, controls) => {
    await expect(make(type, controls)).rejects.toMatchObject({
      status: 503,
      message: "videos paused",
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each([
    ["a motion graphic", "video", { videoMode: "motion" }],
    ["a camera-move recap", "video", { videoMode: "recap", recapMotion: "camera" }],
    ["the website reel", "video", { videoMode: "site" }],
    ["the brand's own clips", "video", { videoMode: "brand" }],
    ["a picture post", "image", {}],
    ["a picture Story", "story", {}],
  ] as const)("still makes %s", async (_name, type, controls) => {
    await expect(make(type, controls)).rejects.toThrow("let through");
    expect(mocks.video).not.toHaveBeenCalled();
  });

  it("still edits the words of a finished video", async () => {
    await make(
      "video",
      {},
      { parentJobId: "parent", refine: { target: "caption", instruction: "Shorter" } },
    ).catch(() => {});
    expect(mocks.video).not.toHaveBeenCalled();
  });

  it("lets the video through when there is money, or the check fails", async () => {
    mocks.video.mockResolvedValue(false);
    await expect(make("video", {})).rejects.toThrow("let through");
    mocks.video.mockRejectedValue(new Error("balance read failed"));
    await expect(make("video", {})).rejects.toThrow("let through");
  });
});
