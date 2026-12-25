import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const runStructuredPrompt = vi.hoisted(() => vi.fn());
const sampleFrames = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai", () => ({ runStructuredPrompt }));
vi.mock("./finish.server", async (original) => ({
  ...(await original<typeof import("./finish.server")>()),
  probeVideo: async () => ({
    duration: 8,
    width: 720,
    height: 1280,
    hasAudio: true,
    black: [],
    frozen: [],
  }),
  sampleFrames,
}));

import { LETTERBOX_REASON } from "@/lib/studio/video/checks";
import { StoryboardSchema } from "@/lib/studio/video/storyboard";
import { endCardColours, frameForVideo } from "./finish.server";
import { checkStudioVideo } from "./qa.server";

/** A busy, photo-like picture: random blocks of colour. */
async function busyPicture(width: number, height: number): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height * 3);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let by = 0; by < height; by += 16)
    for (let bx = 0; bx < width; bx += 16) {
      const c = [rand() * 255, rand() * 255, rand() * 255];
      for (let y = by; y < Math.min(height, by + 16); y++)
        for (let x = bx; x < Math.min(width, bx + 16); x++) pixels.set(c, (y * width + x) * 3);
    }
  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .jpeg()
    .toBuffer();
}

const check = (reference: Buffer | null) =>
  checkStudioVideo({
    dataUrl: "data:video/mp4;base64,",
    kind: "living-picture",
    plan: [{ start: 0, seconds: 8 }],
    storyboard: StoryboardSchema.parse({
      logline: "The picture moves",
      bible: {},
      clips: [{ shots: [{ action: "steam rises" }] }],
    }),
    audio: true,
    reference,
  });

describe("bars around a video", () => {
  beforeEach(() => {
    runStructuredPrompt.mockReset().mockResolvedValue({
      clips: [{ clip: 1, sameSubject: 9, clean: 9, followsPlan: 9, framing: 2, problem: "" }],
      ending: 9,
      sourceFaithful: 9,
      summary: "",
    });
    sampleFrames.mockReset();
  });

  it("pass when the opening picture was shown whole on purpose", async () => {
    const whole = await frameForVideo(await busyPicture(1024, 1024), "9:16");
    sampleFrames.mockResolvedValue([whole, whole, whole]);
    expect((await check(whole)).failures).toEqual([]);
    expect(runStructuredPrompt.mock.calls[0][0].user).toMatch(/on purpose/);
  });

  it("still fail when the opening picture filled the frame, or there was none", async () => {
    const barred = await frameForVideo(await busyPicture(1024, 1024), "9:16");
    sampleFrames.mockResolvedValue([barred, barred, barred]);
    for (const reference of [await busyPicture(720, 1280), null])
      expect((await check(reference)).failures.map((f) => f.reason)).toContain(LETTERBOX_REASON);
  });
});

describe("end card colours", () => {
  it("never puts white on yellow, or a detail line in the background's colour", () => {
    expect(endCardColours({ background: "#FFE14D", ink: "#ffffff", accent: "#FFE14D" })).toEqual({
      background: "#FFE14D",
      ink: "#111111",
      accent: "#111111",
    });
  });

  it("keeps a brand's colours that already read well", () => {
    const good = { background: "#101820", ink: "#f5f5f5", accent: "#c6ff3d" };
    expect(endCardColours(good)).toEqual(good);
  });
});
