import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clipPlan } from "@/lib/studio/video/lengths";
import { StoryboardSchema } from "@/lib/studio/video/storyboard";

const mocks = vi.hoisted(() => ({ judge: vi.fn(), sample: vi.fn(), probe: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai", () => ({ runStructuredPrompt: mocks.judge }));
vi.mock("./finish.server", () => ({ probeVideo: mocks.probe, sampleFrames: mocks.sample }));
vi.mock("@/server/ugc/providers/assemble.server", () => ({ DISSOLVE_SECONDS: 0.5 }));
const { checkStudioVideo } = await import("./qa.server");

const plan = clipPlan(16, "standard");
const storyboard = StoryboardSchema.parse({
  logline: "A bottle in the morning.",
  bible: {
    cast: [],
    product: "green bottle",
    setting: "shelf",
    lighting: "window",
    palette: "",
    camera: "",
  },
  clips: plan.map(() => ({
    opensOn: "the bottle",
    shots: [{ start: 0, end: 8, camera: "macro", action: "light moves" }],
    endsOn: "the bottle in sun",
    sound: "",
  })),
});

beforeEach(async () => {
  vi.clearAllMocks();
  const frame = await sharp({
    create: { width: 320, height: 568, channels: 3, background: "#3a6" },
  })
    .jpeg()
    .toBuffer();
  mocks.probe.mockResolvedValue({
    duration: 16,
    width: 720,
    height: 1280,
    hasAudio: false,
    black: [],
    frozen: [],
  });
  mocks.sample.mockImplementation(async (_url: string, times: number[]) => times.map(() => frame));
  mocks.judge.mockResolvedValue({ clips: [] });
});

const args = {
  dataUrl: "data:video/mp4;base64,AAAA",
  kind: "product-motion" as const,
  plan,
  storyboard,
  audio: false,
};

describe("video check contact sheets", () => {
  it("sends one 4 × 2 sheet per clip instead of three frames each", async () => {
    await checkStudioVideo({ ...args, contactSheets: true });
    const call = mocks.judge.mock.calls[0][0];
    expect(call.images).toHaveLength(plan.length);
    const meta = await sharp(Buffer.from(call.images[0].data, "base64")).metadata();
    expect(meta.width).toBe(384 * 4);
    expect(meta.height).toBe(Math.round((384 * 568) / 320) * 2);
    expect(call.user).toMatch(/contact sheet/);
  });

  it("keeps the three single frames per clip with sheets off", async () => {
    await checkStudioVideo(args);
    expect(mocks.judge.mock.calls[0][0].images).toHaveLength(plan.length * 3);
  });
});
