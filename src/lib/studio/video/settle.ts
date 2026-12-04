// Settles what a new AI video will be before it is priced: its kind, the
// model it is made on and its length in whole clips. Pure and browser-safe:
// the composer, the quote route and createBilledStudioJob all call it, so the
// price a person sees is the price of what really runs.

import type { StudioControls } from "../jobs";
import type { StudioType } from "../formats";
import {
  peoplePolicy,
  pickVideoKind,
  studioVideoModelFor,
  usableKind,
  type KindSource,
} from "./kinds";
import { snapLength } from "./lengths";
import { readBrief } from "../brief-read";

/** A new AI video (not the brand's own clips, photos or website). */
export function isAiVideo(
  type: StudioType,
  controls: Pick<StudioControls, "videoMode" | "storyMode">,
) {
  if (type === "story") return controls.storyMode === "video";
  return type === "video" && (!controls.videoMode || controls.videoMode === "generate");
}

export type SettleArgs = {
  type: StudioType;
  controls: StudioControls;
  brief?: string;
  template?: string;
  source?: KindSource;
  /** Whether the Inspo reference the video follows shows people. */
  reference?: "none" | "people";
};

/**
 * The controls with `videoKind`, `videoModelKey` and `durationSec` decided.
 * Anything else is returned as it was. A motion post is not an AI video and
 * keeps its kind for the own-footage path to pick up.
 */
export function settleVideoControls(args: SettleArgs): StudioControls {
  const { type, controls } = args;
  if (!isAiVideo(type, controls)) return controls;
  const source: KindSource = {
    ...args.source,
    // The brief read once (readBrief) before any keyword list.
    read: args.source?.read ?? (args.brief?.trim() ? readBrief(args.brief) : undefined),
  };
  const picked = controls.videoKind ?? pickVideoKind(args.brief ?? "", source, args.template);
  // A kind drawn by code (a motion post, a motion graphic) is never made by
  // a video model. A photo the person attached can be chosen to come alive
  // like a post's picture (it is never picked for them: product photos are
  // attached too).
  const kind = usableKind(picked, {
    ...source,
    picture: Boolean(source.picture || controls.referenceAssetIds?.length),
  });
  const videoModelKey = studioVideoModelFor(kind, controls.videoModelKey);
  return {
    ...controls,
    videoKind: kind,
    videoModelKey,
    durationSec: snapLength(controls.durationSec, videoModelKey, kind),
    // Settled once (the composer, then the server again): an earlier decision
    // for the same kind is kept, so a picked-for-you kind never reads as chosen.
    videoPeople:
      controls.videoPeople && kind === controls.videoKind
        ? controls.videoPeople
        : peoplePolicy(kind, {
            brief: args.brief,
            chosen: kind === controls.videoKind || !!source.script,
            reference: args.reference,
          }),
  };
}
