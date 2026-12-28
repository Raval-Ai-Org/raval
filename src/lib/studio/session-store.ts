"use client";

// Studio session store — the client source of truth for everything being
// created. A session is one piece of work moving through
// intent → generating → review. Sessions persist across navigation and reload
// (localStorage), a single poller advances every active job, and the composer,
// minimized dock, and rail all read from here, so minimizing or closing the
// composer never loses work.
import { useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";
import { emitAppEvent } from "@/lib/app-events";
import { isCaptionRevision } from "@/lib/billing/creation";
import { userSafeMessage } from "@/lib/user-errors";
import { getActiveWorkspaceId } from "@/lib/authed-fetch";
import type { PlatformId } from "@/lib/social-platforms";
import { recommendedRatio } from "./aspect";
import { studioApi, readBrandPayload, StudioApiError } from "./client";
import { STUDIO_FORMATS, type StudioType } from "./formats";
import { categoryById, type CategoryId } from "./categories";
import { getTemplate, templateFits } from "./templates";
import { resolveEdit, planEdit, type EditAim, type EditTurn } from "./edit-chat";
import { canFinish, FINISH_TARGET, sameRequest, seriesPictures } from "./series-edit";
import { needsStoryboard, withStoryboard } from "./video/board";
import {
  isActiveJob,
  newIdempotencyKey,
  type GoalId,
  type StudioControls,
  type StudioJob,
  type StudioRefine,
  type ScriptOutput,
} from "./jobs";

export type ComposerWindow = "open" | "maximized" | "minimized";
/** intent → description + settings; then generating → review. Formats are picked in the Create launcher. */
export type SessionStep = "intent" | "generating" | "review";

export type StudioSession = {
  id: string;
  workspaceId: string;
  type: StudioType;
  step: SessionStep;
  brief: string;
  goal?: GoalId;
  ideaId?: string;
  ideaSource?: string;
  /** StudioTemplate id — structure the generator follows. */
  template?: string;
  /** The kind of post (categories.ts) — how it is written and how it looks. */
  category?: CategoryId;
  /** Repurposing: the content item this piece is made from. */
  sourceContentId?: string;
  /** What the composer shows for it ("Made from your carousel …"); display only. */
  sourceLabel?: string;
  sourceScript?: ScriptOutput;
  controls: StudioControls;
  /** Current job (latest generate / regenerate / refine). */
  job: StudioJob | null;
  /** Last job that succeeded — what review shows while a revision runs. */
  lastGood: StudioJob | null;
  /** Idempotency key of a create request that hasn't returned yet. */
  pendingKey: string | null;
  pendingKind: "generate" | "regenerate" | "refine" | null;
  /** An uncertain network response must retry the same billed request. */
  retryKey?: string | null;
  retrySignature?: string | null;
  uploadingReference?: boolean;
  error: string | null;
  /** The plan or balance stopped the last Generate: show an upgrade option, not an error. */
  billing?: { code: string; feature?: string; requiredPlan?: string; meter?: string } | null;
  window: ComposerWindow;
  /** Where the work started. Chat-started work shows in the chat and rail, not the dock. */
  origin?: "chat" | "studio";
  /** The edit chat beside the finished piece (edit-chat.ts), oldest first. */
  edits?: EditTurn[];
  createdAt: number;
  updatedAt: number;
};

type State = {
  sessions: StudioSession[];
  activeId: string | null;
  /** Recent jobs for the workspace (rail "In progress"). */
  jobs: StudioJob[];
};

const STORAGE_KEY = "studio:sessions:v2";
const MAX_SESSIONS = 8;

let state: State = { sessions: [], activeId: null, jobs: [] };
const listeners = new Set<() => void>();
let hydrated = false;

function emit() {
  for (const l of listeners) l();
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    const sessions = state.sessions.slice(0, MAX_SESSIONS).map((s) => ({
      ...s,
      // Signed URLs expire; they're refreshed from the server on resume.
      job: s.job ? stripUrls(s.job) : null,
      lastGood: s.lastGood ? stripUrls(s.lastGood) : null,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, activeId: state.activeId }));
  } catch {
    /* quota — sessions still live in memory */
  }
}

function stripUrls(job: StudioJob): StudioJob {
  if (!job.output?.media?.length) return job;
  return {
    ...job,
    output: { ...job.output, media: job.output.media.map(({ url: _u, ...m }) => m) },
  };
}

function setState(next: Partial<State>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  emit();
  schedulePoll();
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { sessions?: StudioSession[]; activeId?: string | null };
      const sessions = (parsed.sessions ?? []).filter((s) => s && s.id && STUDIO_FORMATS[s.type]);
      // A reload never reopens a composer over the page; active work shows in the dock.
      state = {
        ...state,
        sessions: sessions.map((s) => ({
          ...s,
          uploadingReference: false,
          // Sessions saved on the retired start screen resume on the description.
          step: (s.step as string) === "start" ? "intent" : s.step,
          window: s.window === "minimized" ? "minimized" : "minimized",
        })),
        activeId: null,
      };
    }
  } catch {
    /* ignore */
  }
  schedulePoll();
}

export function subscribe(listener: () => void) {
  hydrate();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverSnapshot: State = { sessions: [], activeId: null, jobs: [] };

export function useStudioStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(serverSnapshot),
  );
}

export function getStudioState(): State {
  hydrate();
  return state;
}

/*
 * Workspace isolation: the store is shared by the whole tab, but every session
 * and job carries the workspace it was created in. Views only ever read their
 * own workspace's slice through these selectors, and every server call uses
 * the session's / job's own workspace id — never the page's current one.
 */
export function sessionsForWorkspace(s: State, workspaceId: string | null): StudioSession[] {
  return workspaceId ? s.sessions.filter((x) => x.workspaceId === workspaceId) : [];
}

export function jobsForWorkspace(s: State, workspaceId: string | null): StudioJob[] {
  return workspaceId ? s.jobs.filter((j) => j.workspace_id === workspaceId) : [];
}

/** The open composer session, only if it belongs to this workspace. */
export function activeSessionForWorkspace(
  s: State,
  workspaceId: string | null,
): StudioSession | null {
  const active = s.activeId ? s.sessions.find((x) => x.id === s.activeId) : null;
  return active && active.workspaceId === workspaceId ? active : null;
}

/**
 * Entering a workspace: a composer left open for another workspace is
 * minimized (it keeps generating and saving into ITS workspace, but is never
 * shown here).
 */
export function enterWorkspace(workspaceId: string) {
  hydrate();
  const active = state.activeId ? state.sessions.find((x) => x.id === state.activeId) : null;
  if (active && active.workspaceId !== workspaceId) {
    setState({
      activeId: null,
      sessions: state.sessions.map((x) =>
        x.id === active.id ? { ...x, window: "minimized" as const } : x,
      ),
    });
  }
}

/* ───────────────────────── session actions ───────────────────────── */

const CONTROLS_KEY = "studio:last-controls:";

type RememberedControls = Pick<StudioControls, "platforms" | "ratio" | "includeImage">;

/** The platforms and size last used for a format, so the next one starts there. */
function rememberedControls(type: StudioType): Partial<RememberedControls> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONTROLS_KEY + type);
    return raw ? (JSON.parse(raw) as Partial<RememberedControls>) : null;
  } catch {
    return null;
  }
}

function rememberControls(type: StudioType, controls: StudioControls) {
  try {
    const value: RememberedControls = {
      platforms: controls.platforms,
      ratio: controls.ratio,
      includeImage: controls.includeImage,
    };
    localStorage.setItem(CONTROLS_KEY + type, JSON.stringify(value));
  } catch {
    /* private mode or quota — defaults still work */
  }
}

function defaultControls(type: StudioType, platforms?: PlatformId[]): StudioControls {
  const format = STUDIO_FORMATS[type];
  const remembered = platforms?.length ? null : rememberedControls(type);
  const picked = (platforms?.length ? platforms : (remembered?.platforms ?? [])).filter((p) =>
    format.platforms.includes(p),
  );
  const chosen = picked.length ? picked : format.defaultPlatforms;
  const controls: StudioControls = {
    platforms: format.multiPlatform ? chosen : chosen.slice(0, 1),
  };
  if (format.ratios.length) {
    controls.ratio =
      type === "carousel"
        ? "4:5"
        : recommendedRatio(controls.platforms, type === "video" ? "video" : "image", format.ratios);
  }
  if (remembered?.ratio && format.ratios.includes(remembered.ratio))
    controls.ratio = remembered.ratio;
  if (format.media === "optional-image" && typeof remembered?.includeImage === "boolean")
    controls.includeImage = remembered.includeImage;
  if (type === "carousel") controls.slideCount = 6;
  if (type === "story")
    Object.assign(controls, {
      ratio: "9:16",
      storyMode: "frames",
      frameCount: 3,
      durationSec: 10,
      videoResolution: "720P",
      audio: true,
    });
  if (type === "article") controls.length = "standard";
  if (type === "script") controls.durationSec = 30;
  if (type === "video")
    Object.assign(controls, { durationSec: 10, videoResolution: "720P", audio: true });
  return controls;
}

/** Starting settings for a format: remembered platforms and size, else sensible defaults. */
export function studioDefaultControls(type: StudioType): StudioControls {
  return defaultControls(type);
}

function storedLastType(): StudioType | null {
  try {
    const v = localStorage.getItem("studio:last-type");
    return v && v in STUDIO_FORMATS ? (v as StudioType) : null;
  } catch {
    return null;
  }
}

function patchSession(
  id: string,
  patch: Partial<StudioSession> | ((s: StudioSession) => Partial<StudioSession>),
) {
  const sessions = state.sessions.map((s) =>
    s.id === id
      ? { ...s, ...(typeof patch === "function" ? patch(s) : patch), updatedAt: Date.now() }
      : s,
  );
  setState({ sessions });
}

export function getSession(id: string | null): StudioSession | null {
  return state.sessions.find((s) => s.id === id) ?? null;
}

export function openComposer(
  opts: {
    type?: StudioType;
    brief?: string;
    goal?: GoalId;
    ideaId?: string;
    ideaSource?: string;
    template?: string;
    /** The kind of post to start on (categories.ts), e.g. from a Home card. */
    category?: CategoryId;
    platforms?: PlatformId[];
    sourceContentId?: string;
    sourceLabel?: string;
    sourceScript?: ScriptOutput;
    referenceAssetIds?: string[];
    referenceMode?: StudioControls["referenceMode"];
    durationSec?: number;
    ratio?: StudioControls["ratio"];
    /** Photo fidelity, clip and recap settings carried from chat or a place. */
    extraControls?: Pick<
      StudioControls,
      | "photoFidelity"
      | "videoMode"
      | "sourceVideoAssetIds"
      | "recapMotion"
      | "videoKind"
      | "videoPeople"
      | "endFrameAssetId"
    >;
  } = {},
): string | null {
  hydrate();
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) {
    toast.error("Choose a workspace first", {
      description: "Studio creates content for one brand at a time.",
    });
    return null;
  }
  // The format is chosen before a composer opens (Create launcher, chat, links);
  // without one, fall back to the last format used.
  const type = opts.type ?? storedLastType() ?? "social";
  const step: SessionStep = "intent";

  // Reuse an untouched session instead of stacking empty ones.
  const reusable = state.sessions.find(
    (s) =>
      s.workspaceId === workspaceId &&
      s.type === type &&
      s.step === step &&
      !s.brief.trim() &&
      !s.job,
  );
  const now = Date.now();
  const session: StudioSession = reusable
    ? {
        ...reusable,
        brief: opts.brief ?? reusable.brief,
        goal: opts.goal ?? reusable.goal,
        ideaId: opts.ideaId,
        ideaSource: opts.ideaSource,
        template: opts.template,
        category: opts.category ?? reusable.category,
        sourceContentId: opts.sourceContentId,
        sourceLabel: opts.sourceContentId ? opts.sourceLabel : undefined,
        sourceScript: opts.sourceScript,
        type,
        controls:
          opts.platforms || reusable.type !== type
            ? defaultControls(type, opts.platforms)
            : reusable.controls,
        step,
        window: "open",
        updatedAt: now,
      }
    : {
        id: `s-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        workspaceId,
        type,
        step,
        brief: opts.brief ?? "",
        goal: opts.goal,
        ideaId: opts.ideaId,
        ideaSource: opts.ideaSource,
        template: opts.template,
        category: opts.category,
        sourceContentId: opts.sourceContentId,
        sourceLabel: opts.sourceContentId ? opts.sourceLabel : undefined,
        sourceScript: opts.sourceScript,
        controls: defaultControls(type, opts.platforms),
        job: null,
        lastGood: null,
        pendingKey: null,
        pendingKind: null,
        error: null,
        window: "open",
        createdAt: now,
        updatedAt: now,
      };
  if (opts.referenceAssetIds)
    session.controls = {
      ...session.controls,
      referenceAssetIds: opts.referenceAssetIds,
      referenceMode: opts.referenceMode ?? "preserve",
      ...(type === "social" ? { includeImage: true } : {}),
    };
  if (opts.durationSec)
    session.controls = {
      ...session.controls,
      durationSec: Math.min(60, Math.max(4, opts.durationSec)),
    };
  if (opts.ratio) session.controls = { ...session.controls, ratio: opts.ratio };
  if (opts.extraControls) session.controls = { ...session.controls, ...opts.extraControls };
  const others = state.sessions
    .filter((s) => s.id !== session.id)
    .map((s) => (s.window === "minimized" ? s : { ...s, window: "minimized" as const }));
  setState({ sessions: [session, ...others].slice(0, MAX_SESSIONS), activeId: session.id });
  return session.id;
}

/**
 * Start creating without opening the composer — the chat's "make me a …" path.
 * The session is created minimized (the Studio rail and the chat card show its
 * progress), an open composer is left alone, and generation starts at once.
 * Returns the session id, or null when there is no workspace or brief.
 */
export function startInBackground(opts: {
  workspaceId: string;
  type: StudioType;
  brief: string;
  goal?: GoalId;
  platforms?: PlatformId[];
  referenceAssetIds?: string[];
  referenceMode?: StudioControls["referenceMode"];
  extraControls?: Pick<
    StudioControls,
    | "photoFidelity"
    | "videoMode"
    | "sourceVideoAssetIds"
    | "recapMotion"
    | "videoKind"
    | "videoPeople"
  >;
  origin?: StudioSession["origin"];
  /** A finished piece to start from (checked against the workspace on the server). */
  sourceContentId?: string;
  sourceLabel?: string;
}): string | null {
  hydrate();
  const brief = opts.brief.trim().slice(0, 4000);
  if (!opts.workspaceId || brief.length < 3) return null;
  const now = Date.now();
  const session: StudioSession = {
    id: `s-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    workspaceId: opts.workspaceId,
    type: opts.type,
    step: "intent",
    brief,
    goal: opts.goal,
    sourceContentId: opts.sourceContentId,
    sourceLabel: opts.sourceContentId ? opts.sourceLabel : undefined,
    controls: {
      ...defaultControls(opts.type, opts.platforms),
      ...(opts.referenceAssetIds?.length
        ? {
            referenceAssetIds: opts.referenceAssetIds,
            referenceMode: opts.referenceMode ?? "preserve",
            ...(opts.type === "social" ? { includeImage: true } : {}),
          }
        : {}),
      ...opts.extraControls,
    },
    job: null,
    lastGood: null,
    pendingKey: null,
    pendingKind: null,
    error: null,
    window: "minimized",
    origin: opts.origin ?? "chat",
    createdAt: now,
    updatedAt: now,
  };
  setState({ sessions: [session, ...state.sessions].slice(0, MAX_SESSIONS) });
  void studioApi
    .paymentSource(session.workspaceId)
    .then((paymentSource) => {
      const latest = getSession(session.id);
      if (!latest || latest.pendingKey || latest.job) return;
      updateSession(session.id, { controls: { ...latest.controls, paymentSource } });
      return generate(session.id, { kind: "generate" });
    })
    .catch(() =>
      patchSession(session.id, {
        error: "Could not load the generation price. Open this brief and try again.",
      }),
    );
  return session.id;
}

/** Open review for an existing job (from the rail, a deep link, or a notification). */
/** Opens already on their way, by job: repeated clicks join, never add a second session. */
const opening = new Map<string, Promise<string | null>>();

export function openJob(jobId: string, workspaceId?: string | null): Promise<string | null> {
  const ws = workspaceId ?? getActiveWorkspaceId();
  const key = `${ws}:${jobId}`;
  const pending = opening.get(key);
  if (pending) return pending;
  const run = openJobNow(jobId, ws).finally(() => opening.delete(key));
  opening.set(key, run);
  return run;
}

async function openJobNow(jobId: string, ws: string | null): Promise<string | null> {
  hydrate();
  if (!ws) return null;
  const existing = state.sessions.find(
    (s) => s.workspaceId === ws && (s.job?.id === jobId || s.lastGood?.id === jobId),
  );
  if (existing) {
    focusSession(existing.id);
    void refreshSessionJob(existing.id);
    return existing.id;
  }
  try {
    const job = await studioApi.getJob(ws, jobId);
    const now = Date.now();
    const session: StudioSession = {
      id: `s-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      workspaceId: ws,
      type: job.type,
      step: isActiveJob(job)
        ? "generating"
        : job.status === "succeeded"
          ? "review"
          : job.parent_job_id
            ? "review"
            : "intent",
      brief: job.input?.intent?.brief ?? "",
      goal: job.input?.intent?.goal,
      category: job.input?.intent?.category,
      template: job.input?.intent?.template,
      sourceContentId: job.input?.intent?.sourceContentId,
      sourceScript: job.input?.intent?.sourceScript,
      controls: job.input?.controls ?? defaultControls(job.type),
      job,
      lastGood: job.status === "succeeded" ? job : null,
      pendingKey: null,
      pendingKind: null,
      error:
        job.status === "failed"
          ? userSafeMessage(job.error?.message, "Generation failed. Please try again.")
          : null,
      window: "open",
      createdAt: now,
      updatedAt: now,
    };
    const others = state.sessions.map((s) =>
      s.window === "minimized" ? s : { ...s, window: "minimized" as const },
    );
    setState({ sessions: [session, ...others].slice(0, MAX_SESSIONS), activeId: session.id });
    return session.id;
  } catch (error) {
    toast.error("Couldn't open this draft", {
      description: error instanceof Error ? error.message : undefined,
    });
    return null;
  }
}

export function updateSession(
  id: string,
  patch: Partial<
    Pick<
      StudioSession,
      | "brief"
      | "goal"
      | "ideaId"
      | "ideaSource"
      | "template"
      | "category"
      | "controls"
      | "type"
      | "error"
      | "uploadingReference"
      | "sourceContentId"
      | "sourceLabel"
    >
  >,
) {
  patchSession(id, (s) => {
    if (patch.type && patch.type !== s.type) {
      return {
        ...patch,
        controls: defaultControls(patch.type, s.controls.platforms),
        ideaId: undefined,
        ideaSource: undefined,
        sourceScript: patch.type === "video" ? s.sourceScript : undefined,
        template: patch.template ?? (templateFits(s.template, patch.type) ? s.template : undefined),
      };
    }
    return patch;
  });
}

export function focusSession(id: string) {
  const sessions = state.sessions.map((s) =>
    s.id === id
      ? { ...s, window: s.window === "maximized" ? "maximized" : ("open" as ComposerWindow) }
      : s.window === "minimized"
        ? s
        : { ...s, window: "minimized" as const },
  );
  setState({ sessions, activeId: id });
}

/** The composer that is open right now, if any. */
export function getActiveSessionId(): string | null {
  return state.activeId;
}

export function minimizeSession(id: string) {
  patchSession(id, { window: "minimized" });
  if (state.activeId === id) setState({ activeId: null });
}

export function toggleMaximize(id: string) {
  patchSession(id, (s) => ({ window: s.window === "maximized" ? "open" : "maximized" }));
}

/**
 * Close the composer. Anything still generating, or a brief the user typed
 * but hasn't generated, moves to the dock; finished work is already safe in
 * Needs Approval, so its session simply ends.
 */
export function closeSession(id: string) {
  const s = getSession(id);
  if (!s) return;
  const keep =
    s.pendingKey ||
    (s.job && isActiveJob(s.job)) ||
    (s.step === "intent" && s.brief.trim().length > 0 && !s.lastGood);
  if (keep) {
    minimizeSession(id);
    return;
  }
  setState({
    sessions: state.sessions.filter((x) => x.id !== id),
    activeId: state.activeId === id ? null : state.activeId,
  });
}

/** Remove a session entirely (after cancel, or dismissing a finished one). */
export function discardSession(id: string) {
  setState({
    sessions: state.sessions.filter((x) => x.id !== id),
    activeId: state.activeId === id ? null : state.activeId,
  });
}

/** Apply local edits that were saved to the content rows. */
export function patchJobOutput(id: string, output: StudioJob["output"], title?: string) {
  patchSession(id, (s) => {
    const base = s.lastGood ?? s.job;
    if (!base) return {};
    const next = { ...base, output, title: title ?? base.title };
    return { lastGood: next, job: s.job?.id === base.id ? next : s.job };
  });
}

/** Start screen → brief: settle the format (resetting format-specific settings). */
export function chooseType(
  id: string,
  type: StudioType,
  seed: {
    brief?: string;
    goal?: GoalId;
    ideaId?: string;
    ideaSource?: string;
    template?: string;
    platforms?: PlatformId[];
    controls?: Partial<StudioControls>;
  } = {},
) {
  patchSession(id, (s) => ({
    type,
    step: "intent",
    sourceScript: type === "video" ? s.sourceScript : undefined,
    controls: {
      ...defaultControls(
        type,
        seed.platforms ?? (s.type === type ? s.controls.platforms : undefined),
      ),
      ...(getTemplate(seed.template)?.controls ?? {}),
      ...(seed.controls ?? {}),
    },
    brief: seed.brief ?? s.brief,
    goal: seed.goal ?? s.goal,
    ideaId: seed.ideaId,
    ideaSource: seed.ideaSource,
    template:
      seed.template ?? (s.type === type && templateFits(s.template, type) ? s.template : undefined),
    error: null,
  }));
}

export function backToBrief(id: string) {
  patchSession(id, { step: "intent", error: null });
}

type TemplateState = Pick<StudioSession, "brief" | "goal" | "controls" | "template">;

/**
 * Apply a template to a brief: its starter text, goal and settings. Pass null
 * to detach the template and keep the brief. Returns what it replaced, so the
 * UI can offer Undo.
 */
export function applyTemplate(id: string, templateId: string | null): TemplateState | null {
  const s = getSession(id);
  if (!s) return null;
  const prev: TemplateState = {
    brief: s.brief,
    goal: s.goal,
    controls: s.controls,
    template: s.template,
  };
  if (!templateId) {
    patchSession(id, { template: undefined });
    return prev;
  }
  const t = getTemplate(templateId);
  if (!t || !t.types.includes(s.type)) return null;
  patchSession(id, {
    template: t.id,
    brief: t.starter,
    goal: t.goal ?? s.goal,
    controls: { ...s.controls, ...t.controls },
    error: null,
  });
  return prev;
}

export function restoreTemplateState(id: string, prev: TemplateState) {
  patchSession(id, prev);
}

/* ───────────────────────── generation ───────────────────────── */

function requestSignature(
  session: StudioSession,
  kind: StudioSession["pendingKind"],
  parentJobId?: string,
  refine?: StudioRefine,
) {
  return JSON.stringify({
    type: session.type,
    brief: session.brief.trim(),
    controls: session.controls,
    source: session.sourceContentId,
    sourceScript: session.sourceScript,
    kind,
    parentJobId,
    refine,
  });
}

/**
 * Whether Generate must wait for a provider price quote. Own clips, site
 * reels, camera-move recaps and animated recaps (priced per photo) are never
 * quoted, so they must never wait for one.
 */
export function needsVideoQuote(type: StudioSession["type"], c: StudioSession["controls"]) {
  const video = type === "video" || (type === "story" && c.storyMode === "video");
  if (!video || c.videoPreview || !c.videoModelKey) return false;
  if (type === "video" && (c.videoMode === "brand" || c.videoMode === "site")) return false;
  if (c.videoMode === "recap") return false;
  return true;
}

export async function generate(
  id: string,
  opts: {
    kind?: "generate" | "regenerate" | "refine";
    refine?: StudioRefine;
    /** Show the progress screen while it is made (a video from its storyboard), not review. */
    progress?: boolean;
  } = {},
) {
  const s = getSession(id);
  if (!s) return;
  if (s.uploadingReference) {
    toast.error("Wait for your reference photo to finish uploading.");
    return;
  }
  // A new long or premium video is made as its storyboard first, priced as
  // one: it waits for no video quote (Create on the storyboard does).
  const storyboardFirst =
    (opts.kind ?? "generate") === "generate" &&
    needsStoryboard({ type: s.type, controls: s.controls });
  if (!storyboardFirst && needsVideoQuote(s.type, s.controls) && !s.controls.videoQuote) {
    toast.error(
      "Wait for the video price before generating. If it cannot be quoted, choose another option.",
    );
    return;
  }
  if (s.pendingKey || (s.job && isActiveJob(s.job))) return; // never double-submit
  const kind = opts.kind ?? "generate";
  const brief = s.brief.trim();
  if (brief.length < 3) {
    patchSession(id, { error: "Tell Mellox what this should achieve first." });
    return;
  }
  if (kind === "generate") rememberControls(s.type, s.controls);
  // Asking again for the same set after it stopped halfway makes only what is
  // missing, with the same words and look, at the piece's one price.
  const unfinished =
    kind === "generate" &&
    s.job &&
    canFinish(s.job) &&
    s.job.type === s.type &&
    sameRequest(s.job, { brief, controls: s.controls })
      ? s.job
      : null;
  const refine = unfinished
    ? { instruction: "Finish the missing pictures.", target: FINISH_TARGET }
    : opts.refine;
  const parent = unfinished ?? (kind === "generate" ? null : (s.lastGood ?? s.job));
  const signature = requestSignature(s, kind, parent?.id, refine);
  const key = s.retrySignature === signature && s.retryKey ? s.retryKey : newIdempotencyKey();
  patchSession(id, {
    pendingKey: key,
    pendingKind: kind,
    step: kind === "generate" || opts.progress || s.step === "intent" ? "generating" : s.step,
    error: null,
    billing: null,
    retryKey: null,
    retrySignature: null,
  });
  await submit(id, key, kind, parent?.id, refine);
}

async function submit(
  id: string,
  key: string,
  kind: StudioSession["pendingKind"],
  parentJobId?: string,
  refine?: StudioRefine,
) {
  const s = getSession(id);
  if (!s) return;
  try {
    const job = await studioApi.createJob({
      workspaceId: s.workspaceId,
      type: s.type,
      idempotencyKey: key,
      includedCaptionEdit: Boolean(
        isCaptionRevision({ type: s.type, parentJobId, refine }) &&
        (s.lastGood ?? s.job)?.captionEditsRemaining &&
        s.controls.paymentSource === "creation",
      ),
      intent: {
        brief: s.brief.trim(),
        goal: s.goal,
        ideaId: s.ideaId,
        ideaSource: s.ideaSource,
        template: s.template,
        // A category that doesn't suit this format (picked before a format change) is left out.
        ...(s.category && categoryById(s.category)?.formats.includes(s.type)
          ? { category: s.category }
          : {}),
        ...(s.sourceContentId ? { sourceContentId: s.sourceContentId } : {}),
        ...(s.sourceScript ? { sourceScript: s.sourceScript } : {}),
      },
      // A new long or premium video is made as its storyboard first (board.ts).
      controls: kind === "generate" ? withStoryboard(s.type, s.controls) : s.controls,
      brand: readBrandPayload(s.workspaceId),
      parentJobId,
      refine,
      regenerate: kind === "regenerate",
    });
    applyJob(id, job, { fromCreate: true });
  } catch (error) {
    const uncertain =
      error instanceof StudioApiError &&
      (error.status === 0 || error.status >= 500 || error.status === 409);
    if (uncertain) {
      try {
        const existing = await studioApi.findJob(s.workspaceId, key);
        if (existing) {
          applyJob(id, existing, { fromCreate: true });
          return;
        }
      } catch {
        /* Retain the request key until the network is available again. */
      }
    }
    const message = userSafeMessage(
      error instanceof Error ? error.message : null,
      "Generation failed. Please try again.",
    );
    const current = getSession(id);
    if (!current || current.pendingKey !== key) return;
    const billing =
      error instanceof StudioApiError && error.status === 402 && error.payload?.code
        ? (error.payload as NonNullable<StudioSession["billing"]>)
        : null;
    patchSession(id, {
      pendingKey: null,
      pendingKind: null,
      step: current.lastGood ? "review" : "intent",
      error: billing ? null : message,
      billing,
      retryKey: uncertain ? key : null,
      retrySignature: uncertain ? requestSignature(s, kind, parentJobId, refine) : null,
      ...(error instanceof StudioApiError && error.status === 409 && s.controls.videoModelKey
        ? { controls: { ...current.controls, videoQuote: undefined } }
        : {}),
    });
    if (error instanceof StudioApiError && error.status === 409) void refreshSessionJob(id);
  } finally {
    upsertJobs([]);
  }
}

function applyJob(sessionId: string, job: StudioJob, opts: { fromCreate?: boolean } = {}) {
  const s = getSession(sessionId);
  if (!s) return;
  // The edit that asked for this job learns which job made it.
  const pendingEdit = [...(s.edits ?? [])].reverse().find((turn) => !turn.jobId && !turn.undone);
  const edits =
    pendingEdit && job.parent_job_id === pendingEdit.fromJobId
      ? s.edits!.map((turn) => (turn === pendingEdit ? { ...turn, jobId: job.id } : turn))
      : undefined;
  const wasActive = !!(s.job && isActiveJob(s.job)) || !!s.pendingKey;
  const active = isActiveJob(job);
  const patch: Partial<StudioSession> = {
    job,
    ...(edits ? { edits } : {}),
    pendingKey: opts.fromCreate || !active ? null : s.pendingKey,
    pendingKind: active ? s.pendingKind : null,
    retryKey: null,
    retrySignature: null,
  };
  if (active) {
    patch.step = s.lastGood && s.step === "review" ? "review" : "generating";
  } else if (job.status === "succeeded") {
    patch.step = "review";
    patch.lastGood = job;
    patch.error = null;
  } else if (job.status === "failed") {
    patch.step = s.lastGood ? "review" : "intent";
    patch.error = userSafeMessage(job.error?.message, "Generation failed. Please try again.");
  } else if (job.status === "cancelled") {
    patch.step = s.lastGood ? "review" : "intent";
  }
  patchSession(sessionId, patch);
  upsertJobs([job]);
  if (opts.fromCreate || (wasActive && !active)) emitAppEvent("billing:changed");

  if (wasActive && !active) {
    emitAppEvent("content:changed");
    // No toast here: the composer and the Studio panel show it, and
    // StudioActivityWatcher tells the person once while the panel is closed.
  }
}

/* ───────────────────────── edit chat ───────────────────────── */

/**
 * Send a message from the edit chat: decide what it changes (planEdit), keep
 * the turn so Undo knows which version to put back, then run it as an
 * ordinary revision (priced and approved like any other).
 */
export function sendEdit(
  id: string,
  text: string,
  opts: { aim?: EditAim; wordsTarget?: string; designedAd?: boolean; preset?: string } = {},
) {
  const s = getSession(id);
  const base = s?.lastGood;
  if (!s || !base || s.pendingKey || (s.job && isActiveJob(s.job))) return;
  const instruction = text.trim();
  if (instruction.length < 2) return;
  const media = base.output?.media;
  const hasPicture =
    !!media?.some((m) => m.slot === "main" && m.status === "ready") ||
    seriesPictures(s.type, media).length > 0;
  const plan = opts.aim
    ? { aim: opts.aim }
    : planEdit(instruction, { type: s.type, hasPicture, designedAd: opts.designedAd });
  const { target, aim, slide } = resolveEdit(instruction, plan.aim, {
    type: s.type,
    media,
    wordsTarget: opts.wordsTarget,
  });
  const turn: EditTurn = {
    id: crypto.randomUUID(),
    text: instruction,
    aim,
    ...(slide ? { slide } : {}),
    fromJobId: base.id,
    at: Date.now(),
  };
  patchSession(id, {
    edits: [...(s.edits ?? []), turn].slice(-30),
    ...(plan.aim === "versions"
      ? {
          controls: {
            ...s.controls,
            variationCount: "count" in plan && plan.count ? plan.count : s.controls.variationCount,
          },
        }
      : {}),
  });
  void generate(id, {
    kind: "refine",
    refine: { instruction, target, ...(opts.preset ? { preset: opts.preset } : {}) },
  });
}

/** Undo an edit: put back the version it was made from. Free. */
export async function undoEdit(id: string, turnId: string) {
  const s = getSession(id);
  const turn = s?.edits?.find((t) => t.id === turnId);
  const current = s?.lastGood;
  if (!s || !turn || !current || turn.undone) return;
  if (s.pendingKey || (s.job && isActiveJob(s.job))) {
    toast("Wait for the current change to finish first.");
    return;
  }
  try {
    const restored = await studioApi.restoreVersion(s.workspaceId, current.id, turn.fromJobId);
    const latest = getSession(id);
    patchSession(id, {
      job: restored,
      lastGood: restored,
      error: null,
      edits: (latest?.edits ?? []).map((t) =>
        t.at >= turn.at && !t.undone ? { ...t, undone: true } : t,
      ),
    });
    upsertJobs([restored]);
    emitAppEvent("content:changed");
    toast.success("Change undone", { description: "The earlier version is back." });
  } catch (error) {
    toast.error("Couldn't undo", {
      description: error instanceof Error ? error.message : "Try again.",
    });
  }
}

/** Make one of the versions the post's picture. Free. */
export async function chooseVersion(id: string, slot: string) {
  const s = getSession(id);
  const job = s?.lastGood;
  if (!s || !job) return;
  try {
    const next = await studioApi.chooseVariation(s.workspaceId, job.id, slot);
    patchSession(id, { lastGood: next, ...(s.job?.id === next.id ? { job: next } : {}) });
    upsertJobs([next]);
    emitAppEvent("content:changed");
  } catch (error) {
    toast.error("Couldn't use that version", {
      description: error instanceof Error ? error.message : "Try again.",
    });
  }
}

export async function cancelSession(id: string) {
  const s = getSession(id);
  if (!s) return;
  const job = s.job && isActiveJob(s.job) ? s.job : null;
  if (!job && s.pendingKey) {
    // The create request is still running; find its job and cancel that.
    try {
      const jobs = await studioApi.listJobs(s.workspaceId);
      const match = jobs.find((j) => j.idempotency_key === s.pendingKey);
      if (match) {
        const cancelled = await studioApi.cancelJob(s.workspaceId, match.id);
        patchSession(id, { pendingKey: null, pendingKind: null });
        applyJob(id, cancelled);
      } else {
        patchSession(id, {
          pendingKey: null,
          pendingKind: null,
          step: s.lastGood ? "review" : "intent",
        });
      }
    } catch (error) {
      toast.error("Couldn't cancel", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
    return;
  }
  if (!job) return;
  try {
    const cancelled = await studioApi.cancelJob(s.workspaceId, job.id);
    applyJob(id, cancelled);
    toast("Generation stopped", {
      description: s.lastGood ? "Your previous version is unchanged." : "Nothing was saved.",
    });
  } catch (error) {
    toast.error("Couldn't cancel", {
      description: error instanceof Error ? error.message : undefined,
    });
  }
}

export async function refreshSessionJob(id: string) {
  const s = getSession(id);
  const jobId = s?.job?.id;
  if (!s || !jobId) return;
  try {
    applyJob(id, await studioApi.getJob(s.workspaceId, jobId));
  } catch {
    /* transient */
  }
}

/** Keep the rail's job list current. */
function upsertJobs(jobs: StudioJob[]) {
  if (!jobs.length) return;
  const byId = new Map(state.jobs.map((j) => [j.id, j]));
  for (const j of jobs) byId.set(j.id, j);
  const merged = [...byId.values()]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 60);
  setState({ jobs: merged }, false);
}

/** Watch a job started outside a composer (approving a draft) so it advances and shows in the pipeline. */
export function trackJob(job: StudioJob) {
  hydrate();
  upsertJobs([job]);
}

export async function refreshWorkspaceJobs(workspaceId?: string | null) {
  const ws = workspaceId ?? getActiveWorkspaceId();
  if (!ws) return;
  try {
    const jobs = await studioApi.listJobs(ws, { lane: "poll" });
    // Replace only this workspace's jobs; other workspaces' stay as they were.
    const own = new Set(jobs.map((j) => j.id));
    setState(
      {
        jobs: [
          ...jobs.map((j) => ({ ...j, workspace_id: j.workspace_id ?? ws })),
          ...state.jobs.filter((j) => j.workspace_id !== ws && !own.has(j.id)),
        ],
      },
      false,
    );
    // Adopt server progress into sessions whose create request is still open.
    for (const s of state.sessions) {
      if (s.workspaceId !== ws) continue;
      const match = s.pendingKey
        ? jobs.find((j) => j.idempotency_key === s.pendingKey)
        : jobs.find((j) => j.id === s.job?.id);
      if (match) applyJob(s.id, match, { fromCreate: Boolean(s.pendingKey) });
    }
  } catch {
    /* transient */
  }
}

/* ───────────────────────── poller ───────────────────────── */

let pollTimer: number | null = null;
let polling = false;

function needsPolling(): boolean {
  return (
    state.sessions.some((s) => s.pendingKey || (s.job && isActiveJob(s.job))) ||
    state.jobs.some((j) => isActiveJob(j))
  );
}

function schedulePoll() {
  if (typeof window === "undefined" || pollTimer !== null || !needsPolling()) return;
  const hidden = document.visibilityState === "hidden";
  pollTimer = window.setTimeout(
    () => {
      pollTimer = null;
      void pollOnce();
    },
    hidden ? 8000 : 2000,
  );
}

async function pollOnce() {
  if (polling) return;
  polling = true;
  try {
    // Sessions with a create still in flight: read progress from each one's
    // own workspace (the user may have switched since starting it).
    const pendingWorkspaces = new Set(
      state.sessions.filter((s) => s.pendingKey && !s.job).map((s) => s.workspaceId),
    );
    for (const pendingWs of pendingWorkspaces) await refreshWorkspaceJobs(pendingWs);

    const tracked = new Set<string>();
    for (const s of state.sessions) {
      const job = s.job;
      if (!job || !isActiveJob(job) || s.pendingKey) continue;
      tracked.add(job.id);
      try {
        applyJob(s.id, await studioApi.getJob(s.workspaceId, job.id, { lane: "poll" }));
      } catch (error) {
        if (error instanceof StudioApiError && error.status === 404) {
          patchSession(s.id, { job: null, step: s.lastGood ? "review" : "intent" });
        }
      }
    }
    // Background jobs (another tab, or a closed session): advance them too so
    // renders finish even when no composer is watching.
    for (const job of state.jobs.filter(
      (j) => isActiveJob(j) && !tracked.has(j.id) && Boolean(j.workspace_id),
    )) {
      const pendingCreate = state.sessions.some((s) => s.pendingKey === job.idempotency_key);
      if (pendingCreate && job.stage !== "render" && job.stage !== "save") continue;
      try {
        const next = await studioApi.getJob(job.workspace_id, job.id, { lane: "poll" });
        upsertJobs([next]);
        if (!isActiveJob(next)) emitAppEvent("content:changed");
      } catch {
        /* transient */
      }
    }
  } finally {
    polling = false;
    schedulePoll();
  }
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && pollTimer !== null) {
      window.clearTimeout(pollTimer);
      pollTimer = null;
      void pollOnce();
    }
  });
}
