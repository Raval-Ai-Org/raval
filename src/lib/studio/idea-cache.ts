"use client";

// Ideas ready before anyone asks. The ideas call is a model call that takes
// 10–50 seconds; opening "Swipe ideas" used to start it and show a blank
// shimmer until it answered.
//
// - Ideas load when a person opens the deck (never on idle or hover: each
//   load is a model call); identical loads share one request.
// - The last batch is also kept in this browser (per workspace and format),
//   so after a reload the deck opens on it at once while a fresh batch loads
//   in the background (stale-while-revalidate).
// Suggestions are included work (no credits) and ride the background "ai"
// lane, so warming never crowds out what the person is doing.

import { onAppEvent } from "@/lib/app-events";
import { workspaceIdFromPath } from "@/lib/workspace/paths";
import { readBrandPayload, studioApi } from "./client";
import type { StudioType } from "./formats";
import type { StudioIdea } from "./ideas";
import { readSavedIdeas, readSkippedIdeas } from "./idea-deck";

/** A batch younger than this is not asked for again. */
const FRESH_MS = 10 * 60_000;
/** A stored batch older than this is not shown at all. */
const KEEP_MS = 3 * 24 * 60 * 60_000;
const STORE_PREFIX = "mellox:idea-batch:";

/** The route takes at most this many titles to avoid. */
const MAX_AVOID = 30;

type Entry = {
  at: number;
  /** The brand the batch was made for; another brand's batch is never shown. */
  brand: string;
  ideas?: StudioIdea[];
  promise?: Promise<StudioIdea[]>;
};
const entries = new Map<string, Entry>();

const keyFor = (workspaceId: string, type?: StudioType) => `${workspaceId}|${type ?? ""}`;

/** A short fingerprint of the brand details ideas are written from. */
function brandHash(workspaceId: string): string {
  const value = JSON.stringify(readBrandPayload(workspaceId));
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (Math.imul(h, 31) + value.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Forget a workspace's batches, here and in this browser's storage. */
function forgetIdeas(workspaceId: string) {
  const prefix = keyFor(workspaceId);
  for (const key of [...entries.keys()]) if (key.startsWith(prefix)) entries.delete(key);
  try {
    for (const key of Object.keys(window.localStorage))
      if (key.startsWith(STORE_PREFIX + prefix)) window.localStorage.removeItem(key);
  } catch {
    // Storage blocked: the brand check still hides an old batch.
  }
}

// A saved brand makes its old ideas stale, also for details the fingerprint
// doesn't hold (the look, the content language).
onAppEvent("brand-dna:saved", () => {
  const workspaceId = workspaceIdFromPath(window.location.pathname);
  if (workspaceId) forgetIdeas(workspaceId);
});

function readStored(key: string): Entry | null {
  try {
    const raw = window.localStorage.getItem(STORE_PREFIX + key);
    if (!raw) return null;
    const value = JSON.parse(raw) as { at?: unknown; brand?: unknown; ideas?: unknown };
    if (typeof value.at !== "number" || !Array.isArray(value.ideas)) return null;
    if (typeof value.brand !== "string") return null;
    if (Date.now() - value.at > KEEP_MS) return null;
    return { at: value.at, brand: value.brand, ideas: value.ideas as StudioIdea[] };
  } catch {
    return null;
  }
}

function writeStored(key: string, at: number, brand: string, ideas: StudioIdea[]) {
  try {
    window.localStorage.setItem(STORE_PREFIX + key, JSON.stringify({ at, brand, ideas }));
  } catch {
    // Storage full or blocked: the in-memory copy still works.
  }
}

function entryFor(key: string, brand: string): Entry | undefined {
  const held = entries.get(key);
  const e = held?.brand === brand ? held : undefined;
  if (e?.ideas || e?.promise || typeof window === "undefined") return e;
  const stored = readStored(key);
  if (stored?.brand !== brand) return e;
  entries.set(key, stored);
  return stored;
}

/**
 * Titles new ideas must not repeat, the latest skips last (the ones that say
 * most about what the person doesn't want). `shown` is the batch in hand.
 */
function titlesToAvoid(workspaceId: string, shown: StudioIdea[]): string[] {
  const kept = [...readSavedIdeas(workspaceId).slice(0, 10), ...shown.slice(0, 8)];
  const skipped = readSkippedIdeas(workspaceId).map((d) => d.title);
  const liked = [...new Set(kept.map((i) => i.title))].filter((t) => t && !skipped.includes(t));
  return [...liked, ...skipped.slice(-(MAX_AVOID - liked.length))];
}

function request(
  workspaceId: string,
  type: StudioType | undefined,
  refresh: boolean,
  shown: StudioIdea[],
) {
  return studioApi.ideas({
    workspaceId,
    type,
    brand: readBrandPayload(workspaceId),
    // Only a refresh names the batch in hand: the first load may be answered
    // with that same batch from the shared cache.
    dismissed: titlesToAvoid(workspaceId, refresh ? shown : []),
    refresh,
    limit: 8,
  });
}

/** The batch in hand (fresh or stored), with whether it is still fresh. */
export function cachedIdeas(
  workspaceId: string,
  type?: StudioType,
): { ideas: StudioIdea[]; fresh: boolean } | null {
  const e = entryFor(keyFor(workspaceId, type), brandHash(workspaceId));
  if (!e?.ideas?.length) return null;
  return { ideas: e.ideas, fresh: Date.now() - e.at < FRESH_MS };
}

/**
 * Ideas for this workspace and format: a fresh batch if there is one, the
 * request already on its way if one is, else a new request. `refresh` always
 * asks for a new batch (a person pressed "More ideas").
 */
export function loadIdeas(
  workspaceId: string,
  type?: StudioType,
  opts: { refresh?: boolean } = {},
): Promise<StudioIdea[]> {
  const key = keyFor(workspaceId, type);
  const brand = brandHash(workspaceId);
  const e = entryFor(key, brand);
  if (!opts.refresh) {
    if (e?.ideas?.length && Date.now() - e.at < FRESH_MS) return Promise.resolve(e.ideas);
    if (e?.promise) return e.promise;
  }
  // The request is over and left nothing to keep: back to the batch in hand.
  // A newer request, or a brand saved meanwhile, has its own entry (or none).
  const settle = () => {
    if (entries.get(key)?.promise === promise)
      entries.set(key, { at: e?.at ?? 0, brand, ideas: e?.ideas });
  };
  const promise: Promise<StudioIdea[]> = request(
    workspaceId,
    type,
    !!opts.refresh,
    e?.ideas ?? [],
  ).then(
    ({ ideas, generated }) => {
      // An empty answer never replaces a batch someone could still swipe, and
      // stand-in ideas (the model didn't answer) are shown once, never kept.
      if (ideas.length && generated !== "fallback" && entries.get(key)?.promise === promise) {
        const at = Date.now();
        entries.set(key, { at, brand, ideas });
        writeStored(key, at, brand, ideas);
      } else settle();
      return ideas;
    },
    (err) => {
      settle();
      throw err;
    },
  );
  entries.set(key, { at: e?.at ?? 0, brand, ideas: e?.ideas, promise });
  return promise;
}
