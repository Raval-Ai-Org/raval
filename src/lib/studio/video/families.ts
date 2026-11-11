// What each video model family accepts, as far as Mellox has verified it
// (ADR-0047). Pure and browser-safe. Every value here is read from the KIE
// input builder (src/server/ugc/providers/kie.server.ts `buildKieInput`);
// anything not verified there is left out rather than guessed, and a family
// with no entry takes the plain path (no budget, prompt as written).

export type VideoFamilyId = "veo" | "seedance" | "gemini" | "minimax" | "kling" | "grok" | "wan";

export type VideoFamily = {
  id: VideoFamilyId;
  /** The input builder cuts the prompt here; null: sent as written. */
  promptCut: number | null;
  /** Opens on an exact first frame. */
  firstFrame: boolean;
  /** Reference images it takes when there is no first frame (0: none). */
  references: number;
  /** A first frame and references can't be sent together. */
  firstFrameOrReferences: boolean;
};

export const VIDEO_FAMILIES: Partial<Record<VideoFamilyId, VideoFamily>> = {
  // `prompt: req.prompt` with `image_urls` frames (veoImages).
  veo: {
    id: "veo",
    promptCut: null,
    firstFrame: true,
    references: 0,
    firstFrameOrReferences: true,
  },
  // `prompt.slice(0, 20_000)`; first_frame_url, else up to 7 image_urls.
  gemini: {
    id: "gemini",
    promptCut: 20_000,
    firstFrame: true,
    references: 7,
    firstFrameOrReferences: true,
  },
  // `prompt.slice(0, 20_000)`; first_frame_url, else up to 10 reference_image_urls.
  wan: {
    id: "wan",
    promptCut: 20_000,
    firstFrame: true,
    references: 10,
    firstFrameOrReferences: true,
  },
  // `prompt.slice(0, 7_000)`; up to 9 reference_image_urls, no first frame.
  minimax: {
    id: "minimax",
    promptCut: 7_000,
    firstFrame: false,
    references: 9,
    firstFrameOrReferences: false,
  },
};

/**
 * Room left at the end of every clip prompt for "FIX FROM THE LAST TRY",
 * which the redo appends after the prompt was built; it must never be the
 * part a provider cuts off.
 */
export const REDO_HEADROOM = 900;

export function videoFamily(id: string | null | undefined): VideoFamily | null {
  return (id && VIDEO_FAMILIES[id as VideoFamilyId]) || null;
}

/** The longest a clip prompt may be for this family, or null for no limit. */
export function clipPromptBudget(id: string | null | undefined): number | null {
  const family = videoFamily(id);
  return family?.promptCut ? family.promptCut - REDO_HEADROOM : null;
}
