"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "@/lib/toast";
import { Maximize2 } from "lucide-react";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  Eye,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Spinner,
  X,
  Video,
  PenLine,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DeliveryView } from "@/components/app/DeliveryView";
import { recordContentUse } from "@/lib/content-uses";
import { DownloadAssetButton } from "@/components/app/DownloadAssetButton";
import { ReportContent } from "@/components/app/ReportContent";
import { CanvaEditButton } from "./CanvaEditButton";
import { VisualFeedback } from "./VisualFeedback";
import { EditVisualText } from "./EditVisualText";
import { StudioPublishFlow } from "./StudioPublishFlow";
import { supabase } from "@/integrations/supabase/client";
import { addAppEventListener, emitAppEvent, removeAppEventListener } from "@/lib/app-events";
import { cn } from "@/lib/utils";
import { duration, ease } from "@/lib/motion";
import { updateContentItem } from "@/lib/content.functions";
import { publishContentItems, scheduleContentItems } from "@/lib/sdr.functions";
import { canDistribute, useSdrStatus } from "@/hooks/use-sdr-status";
import { PLATFORMS, type PlatformId } from "@/lib/social-platforms";
import { isDistributionPlatform, type DistributionPlatformId } from "@/lib/distribution-platforms";
import { RATIOS } from "@/lib/studio/aspect";
import { readBrandPayload } from "@/lib/studio/client";
import { STUDIO_FORMATS } from "@/lib/studio/formats";
import { isActiveJob, type StudioJob, type StudioJobOutput } from "@/lib/studio/jobs";
import { scriptToMarkdown } from "@/lib/studio/prompts";
import {
  cancelSession,
  chooseVersion,
  discardSession,
  focusSession,
  generate,
  getActiveSessionId,
  getSession,
  minimizeSession,
  openComposer,
  patchJobOutput,
  refreshSessionJob,
  updateSession,
  type StudioSession,
} from "@/lib/studio/session-store";
import { AdPreview } from "./previews/AdPreview";
import { ArticlePreview, SearchSnippet } from "./previews/ArticlePreview";
import { usePreviewBrand } from "./previews/brand";
import { CarouselPreview } from "./previews/CarouselPreview";
import { MediaLightbox } from "./previews/MediaLightbox";
import { ScriptPreview } from "./previews/ScriptPreview";
import { StoryPreview } from "./previews/StoryPreview";
import { StoryNotes } from "./StoryNotes";
import { storyText } from "@/lib/stories/frames";
import { PublishToSite } from "./PublishToSite";
import { useLookConformance } from "@/components/app/brain/brand/look/use-look-conformance";
import { conformanceFixInstruction } from "@/lib/brand-look/conformance";
import { SocialPostPreview } from "./previews/SocialPostPreview";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { Burst, DrawCheck, PlatformLogoGrid } from "./studio-ui";
import { AudienceInspector, AudienceScoreChip } from "@/components/app/audience/AudienceInspector";
import { useAudienceEnabled } from "@/components/app/audience/hooks";
import { studioPriceLabel } from "@/lib/studio/billing";
import { ScriptVideoActions } from "./ScriptVideoActions";
import { EditChat } from "./EditChat";
import { MakeMoreFrom } from "./MakeMoreFrom";
import { EmailDraft } from "./EmailDraft";
import { SendToApps } from "./SendToApps";
import { useConnectedApps } from "@/components/app/connectors/use-connected-apps";
import { useOptionalWorkspaceRole } from "@/components/workspace/WorkspaceProvider";
import { LitPicture } from "./making/MakingTile";
import { VersionStrip } from "./VersionStrip";
import { StoryboardView, type BoardFrame } from "./storyboard/StoryboardView";
import { boardFromStoryboard } from "@/lib/studio/video/board";
import { videoKind } from "@/lib/studio/video/kinds";

export type ReviewRow = {
  id: string;
  status: string;
  title: string | null;
  body: string | null;
  meta: Record<string, unknown> | null;
  scheduled_at: string | null;
};

/** Used only until the workspace's distribution status has loaded (and in fixtures). */
const FALLBACK_DELIVERABLE: PlatformId[] = ["linkedin", "twitter", "facebook", "instagram"];
const SHIPPABLE_TYPES = ["social", "image", "video", "carousel", "story"];

type Tone = "warn" | "ok" | "muted" | "danger";

const STATUS_COPY: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "muted" },
  pending: { label: "Needs approval", tone: "warn" },
  approved: { label: "Approved", tone: "ok" },
  scheduled: { label: "Scheduled", tone: "ok" },
  publishing: { label: "Publishing", tone: "ok" },
  published: { label: "Published", tone: "ok" },
  rejected: { label: "Discarded", tone: "muted" },
  failed: { label: "Failed", tone: "danger" },
  partial_failed: { label: "Partly published", tone: "danger" },
};

const TONE_PLATE: Record<Tone, string> = {
  warn: "bg-gradient-to-br from-warning-surface to-warning/25 text-warning ring-warning-border",
  ok: "studio-cta !overflow-visible text-primary-foreground ring-primary/40",
  danger: "bg-danger-surface text-danger ring-danger-border",
  muted: "bg-surface-2 text-muted-foreground ring-border",
};

const TOOL =
  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 max-sm:h-10 text-xs font-medium text-foreground transition-colors duration-[--motion-duration-fast] hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55 [&_svg]:size-3.5";
const TOOL_ICON =
  "grid size-8 place-items-center rounded-full max-sm:size-10 text-foreground/80 transition-colors duration-[--motion-duration-fast] hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55 [&_svg]:size-3.5";
const FLOAT =
  "rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)]/90 p-1 shadow-[var(--ds-card-shadow)] backdrop-blur-xl";

/** One storyboard line, short enough for a check row. */
function shortLine(text: string): string {
  const line = text.trim().replace(/\s+/g, " ");
  return line.length > 80 ? `${line.slice(0, 79).trimEnd()}…` : line;
}

function defaultScheduleTime(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function InspectorSection({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section data-no-rhythm className={cn("px-5 py-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="ui-eyebrow">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

type Check = {
  key: string;
  state: "ok" | "warn" | "fail" | "busy" | "info";
  label: React.ReactNode;
  detail?: React.ReactNode;
  action?: React.ReactNode;
};

function CheckRow({ check, index }: { check: Check; index: number }) {
  return (
    <motion.li
      className="flex items-center gap-3 py-1.5"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.15 + index * 0.06, duration: duration.slow, ease: ease.emphasized }}
    >
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full",
          check.state === "ok" && "bg-primary-surface text-primary-ink ring-1 ring-primary-border",
          check.state === "warn" && "bg-warning-surface text-warning ring-1 ring-warning-border",
          check.state === "fail" && "bg-danger-surface text-danger ring-1 ring-danger-border",
          check.state === "busy" && "bg-surface-2 text-muted-foreground ring-1 ring-border",
          check.state === "info" && "bg-surface-2 text-muted-foreground ring-1 ring-border",
        )}
      >
        {check.state === "ok" ? (
          <Check className="size-3" strokeWidth={3} />
        ) : check.state === "busy" ? (
          <Spinner className="size-3 animate-spin" />
        ) : check.state === "info" ? (
          <Info className="size-3" />
        ) : (
          <AlertTriangle className="size-3" />
        )}
      </span>
      <span
        className="min-w-0 flex-1 truncate text-sm text-foreground"
        title={typeof check.label === "string" ? check.label : undefined}
      >
        {check.label}
      </span>
      {check.detail ? (
        <span
          className={cn(
            "shrink-0 text-xs tabular-nums",
            check.state === "fail" ? "font-medium text-danger" : "text-muted-foreground",
          )}
        >
          {check.detail}
        </span>
      ) : null}
      {check.action}
    </motion.li>
  );
}

/**
 * Review: the result staged on a canvas exactly as it will ship, and beside it
 * an inspector that makes the state and the next step unmistakable — approve,
 * then schedule or publish — with checks and one-click improvements.
 */
export function ReviewPanel({
  session,
  fixtureRows,
  fixtureDistribution,
}: {
  session: StudioSession;
  /** Preview/testing: content rows to use instead of querying Supabase. */
  fixtureRows?: ReviewRow[];
  fixtureDistribution?: boolean;
}) {
  const job = (session.lastGood ?? session.job) as StudioJob;
  const format = STUDIO_FORMATS[session.type];
  const brand = usePreviewBrand(session.workspaceId);
  const hasBrand = useMemo(() => !!readBrandPayload(session.workspaceId), [session.workspaceId]);
  const reduce = useReducedMotion();
  const revising = !!session.pendingKey || !!(session.job && isActiveJob(session.job));
  const sdr = useSdrStatus(fixtureRows ? null : session.workspaceId);
  const connectedApps = useConnectedApps(fixtureRows ? null : session.workspaceId);
  const workspaceRole = useOptionalWorkspaceRole();
  const distributionReady = fixtureDistribution ?? canDistribute(sdr);

  const [rows, setRows] = useState<ReviewRow[]>(fixtureRows ?? []);
  const [rowsFailed, setRowsFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<StudioJobOutput>(job.output);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "approve" | "schedule" | "publish" | "discard">(
    null,
  );
  const [active, setActive] = useState<PlatformId | null>(null);
  const [scope, setScope] = useState<"one" | "all">("all");
  const [scheduleAt, setScheduleAt] = useState(defaultScheduleTime);
  const [publishMode, setPublishMode] = useState<"publish" | "schedule" | null>(null);
  // Articles: each press of the main Publish button presses PublishToSite's own.
  const [sitePublish, setSitePublish] = useState(0);
  const [expandChoices, setExpandChoices] = useState<PlatformId[]>([]);
  const [showExpand, setShowExpand] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // Holo: a finished picture is shown alone; "Show as post" brings the mock back.
  const [asPost, setAsPost] = useState(false);
  const [justApproved, setJustApproved] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // A result that finished moments ago gets a short "ready" beat on arrival.
  const [fresh, setFresh] = useState(
    () => !!job.completed_at && Date.now() - Date.parse(job.completed_at) < 8000,
  );

  useEffect(() => {
    if (!dirty) setDraft(job.output);
  }, [job.output, dirty]);
  useEffect(() => {
    if (!fresh) return;
    const t = window.setTimeout(() => setFresh(false), 4500);
    return () => window.clearTimeout(t);
  }, [fresh]);
  useEffect(() => {
    if (!confirmDiscard) return;
    const t = window.setTimeout(() => setConfirmDiscard(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmDiscard]);

  const loadRows = useCallback(async () => {
    if (fixtureRows) return;
    if (!job.content_item_ids?.length) return setRows([]);
    const { data, error } = await supabase
      .from("content_items")
      .select("id, status, title, body, meta, scheduled_at")
      .in("id", job.content_item_ids);
    // A failed read keeps what was already shown and says so, with a retry.
    setRowsFailed(!!error);
    if (error) return;
    setRows(
      ((data ?? []) as ReviewRow[]).sort(
        (a, b) => job.content_item_ids.indexOf(a.id) - job.content_item_ids.indexOf(b.id),
      ),
    );
  }, [job.content_item_ids, fixtureRows]);

  useEffect(() => {
    void loadRows();
    const on = () => void loadRows();
    addAppEventListener("content:changed", on);
    return () => removeAppEventListener("content:changed", on);
  }, [loadRows]);

  const platforms: PlatformId[] = useMemo(() => {
    const fromVariants = draft.variants?.map((v) => v.platform) ?? [];
    if (fromVariants.length) return fromVariants;
    return rows
      .map((r) => r.meta?.platform)
      .filter((p): p is PlatformId => typeof p === "string" && p in PLATFORMS);
  }, [draft.variants, rows]);
  const current = active && platforms.includes(active) ? active : (platforms[0] ?? null);
  const media = draft.media?.find((m) => m.slot === "main") ?? draft.media?.[0] ?? null;
  const ratio = media?.ratio ?? session.controls.ratio ?? format.ratios[0] ?? "1:1";
  const statuses = new Set(rows.map((r) => r.status));
  const groupStatus = rows.length
    ? statuses.size === 1
      ? rows[0].status
      : statuses.has("pending")
        ? "pending"
        : rows[0].status
    : "pending";
  const locked = rows.some((r) =>
    ["scheduled", "publishing", "published", "partial_failed"].includes(r.status),
  );
  const hasDelivery = rows.some((r) =>
    ["scheduled", "publishing", "published", "partial_failed", "failed"].includes(r.status),
  );
  const approvable = rows.some((r) => r.status === "pending" || r.status === "draft");
  const deliverablePlatforms: readonly string[] = sdr?.platforms?.length
    ? sdr.platforms
    : FALLBACK_DELIVERABLE;
  const deliverable = rows.filter((r) => deliverablePlatforms.includes(String(r.meta?.platform)));
  const readyToSend = deliverable.filter((row) =>
    ["draft", "pending", "approved"].includes(row.status),
  );
  // An article goes to the workspace's own website (PublishToSite), not to social accounts.
  const articleRow = session.type === "article" && !fixtureRows ? (rows[0] ?? null) : null;
  const shippableType = SHIPPABLE_TYPES.includes(session.type);
  const canShip = distributionReady && readyToSend.length > 0 && shippableType;
  const publishDestinations = readyToSend
    .filter((row): row is ReviewRow & { meta: { platform: DistributionPlatformId } } =>
      isDistributionPlatform(row.meta?.platform),
    )
    .map((row) => ({ id: row.id, platform: row.meta.platform }));
  const morePlatforms = ["social", "image", "video", "carousel"].includes(session.type)
    ? format.platforms.filter((platform) => !platforms.includes(platform))
    : [];
  const multi = platforms.length > 1;
  const defaultTextTarget = ["social", "image", "video", "ad"].includes(session.type)
    ? "captions"
    : "all";
  const refineTarget = multi && scope === "one" && current ? current : defaultTextTarget;
  const newTakePrice = studioPriceLabel({
    type: session.type,
    controls: session.controls,
    regenerate: true,
  });
  const mediaPrice = studioPriceLabel({
    type: session.type,
    controls: session.controls,
    parentJobId: job.id,
    refine: { instruction: "Remake visual", target: "media" },
    intent: { brief: session.brief },
  });

  const edit = (next: StudioJobOutput) => {
    setDraft(next);
    setDirty(true);
  };

  const visualChanged =
    (session.type === "carousel" &&
      JSON.stringify(draft.slides) !== JSON.stringify(job.output.slides)) ||
    (session.type === "story" &&
      draft.story?.mode === "frames" &&
      JSON.stringify(draft.story.frames) !== JSON.stringify(job.output.story?.frames));
  const save = async (): Promise<boolean> => {
    if (!dirty) return true;
    setBusy("save");
    try {
      for (const row of rows) {
        const platform = row.meta?.platform as PlatformId | undefined;
        const patch: Record<string, unknown> = {};
        if (session.type === "article" && draft.article) {
          Object.assign(patch, {
            title: draft.article.title,
            body: draft.article.markdown,
            meta: {
              article: {
                dek: draft.article.dek,
                metaDescription: draft.article.metaDescription,
                takeaways: draft.article.takeaways,
                wordCount: draft.article.markdown.split(/\s+/).filter(Boolean).length,
                faq: draft.article.faq ?? [],
                slug: draft.article.slug ?? "",
                category: draft.article.category ?? "",
                tags: draft.article.tags ?? [],
              },
            },
          });
        } else if (session.type === "script" && draft.script) {
          Object.assign(patch, {
            body: `${scriptToMarkdown(draft.script)}\n\n---\n\n${draft.script.caption}`,
            meta: { script: draft.script },
          });
        } else if (session.type === "story" && draft.story) {
          // meta merges one level deep: send the whole Story, keeping what the
          // server stored with it (its look, background and image hash).
          const stored = (row.meta?.story ?? {}) as Record<string, unknown>;
          Object.assign(patch, {
            body: draft.story.frames.length ? storyText(draft.story.frames) : (row.body ?? ""),
            meta: { story: { ...stored, frames: draft.story.frames } },
          });
        } else {
          const v = draft.variants?.find((x) => x.platform === platform);
          if (v) patch.body = v.body;
          if (session.type === "carousel") patch.meta = { slides: draft.slides ?? [] };
          if (session.type === "ad") patch.meta = { ad_variants: draft.ads ?? [] };
        }
        if (Object.keys(patch).length && !fixtureRows)
          await updateContentItem({ data: { id: row.id, patch: patch as never } });
      }
      patchJobOutput(
        session.id,
        draft,
        session.type === "article" ? draft.article?.title : undefined,
      );
      setDirty(false);
      setEditing(false);
      emitAppEvent("content:changed");
      toast.success("Changes saved", {
        description: visualChanged
          ? "Creating updated artwork for your words."
          : approvable
            ? undefined
            : "Edited work goes back for approval.",
      });
      if (visualChanged) {
        void generate(session.id, {
          kind: "refine",
          refine: {
            instruction: "Update the artwork to exactly match the saved slide or frame copy.",
            target: "media",
          },
        });
        return false;
      }
      return true;
    } catch (e) {
      toast.error("Couldn't save your edits", {
        description: e instanceof Error ? e.message : "Try again.",
      });
      return false;
    } finally {
      setBusy(null);
    }
  };

  const approve = async (selectedIds?: string[]) => {
    if (draft.storyboard?.status === "preview") {
      toast("Make the video from this frame before approving it.");
      return false;
    }
    if (dirty && visualChanged) {
      toast("Update the edited visuals before approving", {
        description: `Use Update visuals (${mediaPrice}) to make the artwork match your changes.`,
      });
      return false;
    }
    if (dirty && !(await save())) return false;
    setBusy("approve");
    try {
      if (!fixtureRows) {
        await Promise.all(
          rows
            .filter(
              (r) =>
                (r.status === "pending" || r.status === "draft") &&
                (!selectedIds || selectedIds.includes(r.id)),
            )
            .map((r) => updateContentItem({ data: { id: r.id, patch: { status: "approved" } } })),
        );
      } else {
        setRows((list) => list.map((r) => ({ ...r, status: "approved" })));
      }
      emitAppEvent("content:changed");
      await loadRows();
      setJustApproved(true);
      return true;
    } catch (e) {
      toast.error("Couldn't approve", { description: e instanceof Error ? e.message : undefined });
      return false;
    } finally {
      setBusy(null);
    }
  };

  const distribute = async (
    kind: "schedule" | "publish",
    ids: string[],
    tiktokPrivacy: string | null,
  ) => {
    if (approvable && !(await approve(ids))) throw new Error("The draft could not be approved.");
    setBusy(kind);
    try {
      const options = { tiktokPrivacyLevel: tiktokPrivacy };
      const res =
        kind === "publish"
          ? await publishContentItems(session.workspaceId, ids, { type: "all" }, options)
          : await scheduleContentItems(
              session.workspaceId,
              ids.map((id, i) => ({
                contentItemId: id,
                scheduledAt: new Date(
                  new Date(scheduleAt).getTime() + i * 10 * 60_000,
                ).toISOString(),
              })),
              { type: "all" },
              options,
            );
      emitAppEvent("content:changed");
      await loadRows();
      return res;
    } finally {
      setBusy(null);
    }
  };

  const expandPlatforms = (extra?: PlatformId[]) => {
    const choices = extra ?? expandChoices;
    if (!choices.length || revising || locked) return false;
    if (dirty) {
      toast("Save your edits before adding platforms.");
      return false;
    }
    updateSession(session.id, {
      controls: {
        ...session.controls,
        platforms: [...new Set([...session.controls.platforms, ...choices])],
      },
    });
    setShowExpand(false);
    setExpandChoices([]);
    void generate(session.id, {
      kind: "refine",
      refine: {
        target: "platforms",
        instruction:
          "Create native captions for the newly selected platforms using this same post, angle, facts, and visual. Keep the existing platform versions unchanged.",
      },
    });
    return true;
  };

  const discard = async () => {
    setBusy("discard");
    try {
      if (!fixtureRows) {
        await Promise.all(
          rows
            .filter((r) => r.status === "pending" || r.status === "failed")
            .map((r) => updateContentItem({ data: { id: r.id, patch: { status: "rejected" } } })),
        );
      }
      emitAppEvent("content:changed");
      toast("Discarded", { description: "Removed from Needs Approval." });
      discardSession(session.id);
    } catch (e) {
      toast.error("Couldn't discard", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(null);
      setConfirmDiscard(false);
    }
  };

  const refine = (instruction: string, target = refineTarget, preset?: string) => {
    if (dirty) {
      toast("Save or discard your edits first", {
        description: "Improvements build on the saved version.",
      });
      return;
    }
    void generate(session.id, { kind: "refine", refine: { instruction, target, preset } });
  };

  const copyText = () => {
    const text =
      session.type === "article"
        ? `# ${draft.article?.title}\n\n${draft.article?.markdown}`
        : session.type === "script" && draft.script
          ? `${scriptToMarkdown(draft.script)}\n\n${draft.script.caption}`
          : session.type === "story" && draft.story?.frames.length
            ? storyText(draft.story.frames)
            : session.type === "ad"
              ? (draft.ads ?? [])
                  .map(
                    (a, i) =>
                      `Variant ${"ABCD"[i]}\n${a.primaryText}\nHeadline: ${a.headline}\nCTA: ${a.cta}`,
                  )
                  .join("\n\n")
              : (draft.variants?.find((v) => v.platform === current)?.body ?? "");
    void navigator.clipboard.writeText(text).then(
      () => {
        toast.success("Copied to clipboard");
        recordContentUse(job.workspace_id, job.content_item_ids?.[0], "copy");
      },
      () => toast.error("Couldn't copy"),
    );
  };

  const cancelEdit = () => {
    setDraft(job.output);
    setDirty(false);
    setEditing(false);
  };

  const variant = draft.variants?.find((v) => v.platform === current) ?? null;
  // Does the copy follow the brand's own writing rules (Brand DNA → Look & voice)?
  const styleCheck = useLookConformance(
    session.workspaceId,
    variant?.body ?? draft.article?.markdown ?? null,
  );
  const retryMedia = () => refine("Render the visual again.", "media");
  // Audience (ADR-0031): the score belongs to the saved row for this platform.
  const audienceOn = useAudienceEnabled(fixtureRows ? null : session.workspaceId);
  const audienceRow = rows.find((r) => r.meta?.platform === current) ?? rows[0] ?? null;
  const showAudience =
    audienceOn && !!audienceRow && session.type !== "article" && session.type !== "story";
  const partial = (draft.partial ?? []).filter(Boolean);
  const updateVariant = (body: string) =>
    edit({
      ...draft,
      variants: draft.variants!.map((v) =>
        v.platform === variant?.platform ? { ...v, body, chars: body.length } : v,
      ),
    });

  const preview = (() => {
    switch (session.type) {
      case "article":
        return draft.article ? (
          <ArticlePreview
            article={draft.article}
            brand={brand}
            kicker={draft.angle}
            editing={editing}
            onChange={(p) => edit({ ...draft, article: { ...draft.article!, ...p } })}
          />
        ) : null;
      case "script":
        return draft.script ? (
          <ScriptPreview script={draft.script} platform={platforms[0]} />
        ) : null;
      case "story":
        return draft.story ? (
          <StoryPreview
            frames={draft.story.frames}
            brand={brand}
            spec={draft.story.spec}
            background={draft.story.mode === "frames" && media?.kind === "image" ? media : null}
            generatedFrames={draft.media?.filter((m) => m.slot.startsWith("frame:"))}
            video={draft.story.mode === "video" ? media : null}
            editing={editing}
            onFrameChange={(i, frame) =>
              edit({
                ...draft,
                story: {
                  ...draft.story!,
                  frames: draft.story!.frames.map((f, j) => (j === i ? frame : f)),
                },
              })
            }
          />
        ) : null;
      case "carousel":
        return (
          <div className="grid w-full max-w-[1000px] items-start justify-center gap-10 2xl:grid-cols-2">
            {draft.slides?.length ? (
              <CarouselPreview
                slides={draft.slides}
                brand={brand}
                ratio={ratio}
                cover={media}
                generatedSlides={draft.media?.filter((m) => m.slot.startsWith("slide:"))}
                spec={draft.carousel}
                editing={editing}
                onSlideChange={(i, slide) =>
                  edit({ ...draft, slides: draft.slides!.map((s, j) => (j === i ? slide : s)) })
                }
              />
            ) : null}
            {variant ? (
              <SocialPostPreview
                variant={variant}
                brand={brand}
                editing={editing}
                onChange={updateVariant}
              />
            ) : null}
          </div>
        );
      case "ad":
        return draft.ads?.length ? (
          <AdPreview
            ads={draft.ads}
            platform={current ?? "facebook"}
            brand={brand}
            media={media}
            ratio={ratio}
            onRetryMedia={retryMedia}
            onExpand={() => setExpanded(true)}
          />
        ) : null;
      default:
        return variant ? (
          <SocialPostPreview
            variant={variant}
            brand={brand}
            media={format.media === "none" ? null : media}
            ratio={media ? ratio : undefined}
            editing={editing}
            onRetryMedia={retryMedia}
            onExpand={() => setExpanded(true)}
            onChange={updateVariant}
          />
        ) : null;
    }
  })();

  const singlePicture =
    !["article", "script", "story", "carousel", "ad"].includes(session.type) &&
    media?.kind === "image";
  const pictureOnly =
    singlePicture && media?.status === "ready" && !!media.url && !editing && !asPost;

  // One Canva control per post: a carousel opens all its slides, anything
  // else its one picture.
  const canvaSource =
    fixtureRows || dirty
      ? null
      : session.type === "carousel"
        ? rows[0]?.meta?.asset_storage_paths
          ? { contentId: rows[0].id }
          : null
        : media?.status === "ready" && media.kind === "image" && media.assetId
          ? { assetId: media.assetId, contentId: rows[0]?.id }
          : null;
  const mediaReady = media?.status === "ready" && !!media.url;
  // A long or premium video waits here as its storyboard (board.ts): every
  // scene read and drawn, made only when the person presses Create.
  const storyboardPreview =
    draft.storyboard?.status === "preview" && !!draft.videoPlan?.storyboard
      ? draft.videoPlan
      : null;
  const board = useMemo(
    () =>
      storyboardPreview
        ? boardFromStoryboard(storyboardPreview.storyboard, storyboardPreview.clipSeconds)
        : null,
    [storyboardPreview],
  );
  const boardFrames = useMemo(() => {
    const out: Record<string, BoardFrame> = {};
    for (const m of draft.media ?? [])
      out[m.slot] = {
        status: m.status === "ready" ? "ready" : m.status === "failed" ? "failed" : "pending",
        url: m.url,
      };
    return out;
  }, [draft.media]);
  // Holo: Create hands the video to the corner list and closes Studio, like
  // Generate does. Opening it from the list shows the video being made, not
  // the storyboard again; a refusal brings the storyboard back to say why.
  const makeVideo = () => {
    const id = session.id;
    updateSession(id, { controls: { ...session.controls, videoPreview: false } });
    const started = generate(id, {
      kind: "refine",
      refine: {
        instruction:
          "Make the video from this approved storyboard. Keep every scene, word and the look exactly as planned.",
        target: "media",
      },
      progress: true,
    });
    if (getSession(id)?.pendingKey) minimizeSession(id);
    void started.then(() => {
      const s = getSession(id);
      if (!s || (!s.error && !s.billing)) return;
      const active = getActiveSessionId();
      if (!active || active === id) return focusSession(id);
      toast.error(s.billing ? "That video needs more credits." : (s.error ?? "It didn't start."), {
        action: { label: "Open", onClick: () => focusSession(id) },
      });
    });
  };
  const videoPriceLabel = studioPriceLabel({
    type: session.type,
    controls: { ...session.controls, videoPreview: false },
  });
  const focusEditChat = () => {
    const box = document.querySelector<HTMLTextAreaElement>(
      'section[aria-label="Edit with chat"] textarea',
    );
    box?.scrollIntoView({ behavior: "smooth", block: "center" });
    box?.focus();
  };
  const firstScheduled = rows.find((r) => r.scheduled_at)?.scheduled_at;
  const words = draft.article?.markdown.split(/\s+/).filter(Boolean).length ?? 0;
  const tookSeconds =
    job.completed_at && job.created_at
      ? Math.round((Date.parse(job.completed_at) - Date.parse(job.created_at)) / 1000)
      : null;

  /* ── Status: one unmistakable statement of where this piece stands ── */
  const hero = (() => {
    if (board)
      return {
        tone: "ok" as Tone,
        icon: <Video className="size-4" />,
        title: "Your storyboard is ready",
        sub: `${board.scenes.length} scenes · nothing is made or charged until you press Create video`,
      };
    if (session.type === "script")
      return {
        tone: "ok" as Tone,
        icon: <DrawCheck className="size-4" />,
        title: "Your script is ready",
        sub: "Review the lines, then choose how to make your video",
      };
    const s = STATUS_COPY[groupStatus] ?? { label: groupStatus, tone: "muted" as Tone };
    const versions = multi ? `${platforms.length} platform versions` : format.label;
    switch (groupStatus) {
      case "pending":
      case "draft":
        return {
          tone: "warn" as Tone,
          icon: <Eye className="size-4" />,
          title: "Needs your approval",
          sub: versions,
        };
      case "approved":
        return {
          tone: "ok" as Tone,
          icon: <DrawCheck className="size-4" delay={justApproved ? 0.1 : 0} />,
          title: "Approved",
          sub: canShip ? "Ready to schedule or publish" : "Ready to copy, download and post",
        };
      case "scheduled":
        return {
          tone: "ok" as Tone,
          icon: <CalendarClock className="size-4" />,
          title: "Scheduled",
          sub: firstScheduled
            ? new Date(firstScheduled).toLocaleString([], {
                weekday: "short",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })
            : "Queued with your connected accounts",
        };
      case "publishing":
        return {
          tone: "ok" as Tone,
          icon: <Spinner className="size-4 animate-spin" />,
          title: "Publishing",
          sub: "Sending to your connected accounts",
        };
      case "published":
        return {
          tone: "ok" as Tone,
          icon: <Send className="size-4" />,
          title: "Published",
          sub: "Live on your connected accounts",
        };
      default:
        return {
          tone: s.tone,
          icon: <AlertTriangle className="size-4" />,
          title: s.label,
          sub: s.tone === "danger" ? "See delivery details below" : versions,
        };
    }
  })();

  /* ── Checks: what a careful editor would verify before approving ── */
  const checks: Check[] = [];
  if (rowsFailed)
    checks.push({
      key: "rows",
      state: "fail",
      label: "Couldn't load this post's status",
      action: (
        <button
          type="button"
          onClick={() => void loadRows()}
          className="shrink-0 text-xs font-medium text-foreground underline-offset-4 hover:underline"
        >
          Try again
        </button>
      ),
    });
  if (draft.variants?.length) {
    for (const p of platforms) {
      const spec = PLATFORMS[p];
      const v = draft.variants.find((x) => x.platform === p);
      if (!v) continue;
      const Icon = spec.icon;
      const over = v.body.length > spec.maxChars;
      checks.push({
        key: p,
        state: over ? "fail" : "ok",
        label: (
          <span className="flex items-center gap-2">
            <Icon className="size-3.5 text-muted-foreground" />
            {spec.label}
            {over ? <span className="text-xs text-danger">over the limit</span> : null}
          </span>
        ),
        detail: `${v.body.length.toLocaleString()}/${spec.maxChars.toLocaleString()}`,
      });
    }
  }
  if (media) {
    checks.push(
      media.status === "ready"
        ? {
            key: "media",
            state: "ok",
            label: media.kind === "video" ? "Video rendered" : "Visual rendered",
            detail: `${RATIOS[ratio].label} ${ratio}`,
          }
        : media.status === "pending"
          ? {
              key: "media",
              state: "busy",
              label: media.kind === "video" ? "Rendering video" : "Rendering visual",
              detail: ratio,
            }
          : {
              key: "media",
              state: "fail",
              label:
                media.kind === "video" ? "Video couldn't be created" : "Image couldn't be created",
              action: (
                <button
                  type="button"
                  onClick={retryMedia}
                  disabled={revising}
                  className="shrink-0 text-xs font-medium text-foreground underline-offset-4 hover:underline disabled:opacity-50"
                >
                  Retry · {mediaPrice}
                </button>
              ),
            },
    );
  }
  // A planned AI video: the check it passed before anyone saw it, then its clips.
  const videoPlan =
    media?.kind === "video" && media.status === "ready" ? draft.videoPlan : undefined;
  if (videoPlan?.check?.passed)
    checks.push({
      key: "video-check",
      state: "ok",
      label: videoPlan.check.notes[0] ?? "Checked before you saw it",
      detail: videoPlan.check.redone ? "A clip was made again to get it right" : undefined,
    });
  for (const [index, clip] of (videoPlan?.storyboard.clips ?? []).entries()) {
    checks.push({
      key: `video-clip-${index}`,
      state: "ok",
      label: `Clip ${index + 1}: ${shortLine(clip.endsOn)}`,
      detail: `${videoPlan?.clipSeconds[index] ?? ""}s`,
    });
  }
  for (const [index, warning] of (draft.warnings ?? []).entries()) {
    checks.push({
      key: `visual-warning-${index}`,
      state: "warn",
      label: warning,
      action:
        media?.kind === "image" ? (
          <button
            type="button"
            onClick={retryMedia}
            disabled={revising}
            className="shrink-0 text-xs font-medium text-foreground underline-offset-4 hover:underline disabled:opacity-50"
          >
            Refine · {mediaPrice}
          </button>
        ) : undefined,
    });
  }
  if (draft.article) {
    checks.push({
      key: "words",
      state: "ok",
      label: "Length",
      detail: `${words.toLocaleString()} words`,
    });
    checks.push({
      key: "takeaways",
      state: draft.article.takeaways.length ? "ok" : "warn",
      label: "Key takeaways",
      detail: draft.article.takeaways.length || "None",
    });
  }
  if (draft.slides?.length) {
    checks.push({
      key: "slides",
      state: "ok",
      label: "Slides designed",
      detail: draft.slides.length,
    });
  }
  if (draft.story) {
    checks.push({
      key: "frames",
      state: "ok",
      label: draft.story.mode === "video" ? "Video Story" : "Frames",
      detail: draft.story.mode === "video" ? "9:16" : draft.story.frames.length,
    });
  }
  if (draft.script) {
    checks.push({
      key: "beats",
      state: "ok",
      label: "Beats",
      detail: `${draft.script.beats.length} · ~${draft.script.durationSec}s`,
    });
  }
  if (draft.ads?.length) {
    const long = draft.ads.filter((a) => a.headline.length > 40).length;
    checks.push({
      key: "headlines",
      state: long ? "warn" : "ok",
      label: "Headlines within 40 characters",
      detail: long ? `${long} long` : `${draft.ads.length} variants`,
    });
  }
  if (styleCheck) {
    const issues = styleCheck.result.issues;
    checks.push(
      issues.length
        ? {
            key: "style",
            state: "warn",
            label: `Brand voice: ${issues.length} to fix`,
            detail: issues[0].message,
            action: locked ? undefined : (
              <button
                type="button"
                onClick={() =>
                  refine(conformanceFixInstruction(styleCheck.result), refineTarget, "style")
                }
                className="shrink-0 text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                Fix
              </button>
            ),
          }
        : { key: "style", state: "ok", label: "Matches your brand voice" },
    );
  }
  checks.push(
    hasBrand
      ? { key: "brand", state: "ok", label: "Brand DNA applied" }
      : {
          key: "brand",
          state: "info",
          label: "No Brand DNA yet",
          action: (
            <button
              type="button"
              onClick={() => emitAppEvent("open:brand-dna", { tab: "essentials" })}
              className="shrink-0 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              Add
            </button>
          ),
        },
  );
  const failing = checks.filter((c) => c.state === "fail").length;

  /* ── Primary actions: always pinned where the thumb and eye expect them ── */
  const actions = (
    <AnimatePresence mode="wait" initial={false}>
      {locked ? (
        <motion.div key="locked" {...fadeSwap} className="flex w-full gap-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => openComposer({ type: session.type })}
          >
            <Plus />
            Create another {format.noun}
          </Button>
        </motion.div>
      ) : board ? null : draft.storyboard?.status === "preview" ? (
        <motion.div key="make-video" {...fadeSwap} className="flex w-full gap-2">
          <Button className="w-full" disabled={revising || !mediaReady} onClick={makeVideo}>
            <Video />
            Make video · {videoPriceLabel}
          </Button>
        </motion.div>
      ) : session.type === "script" && draft.script ? (
        <motion.div key="script-video" {...fadeSwap} className="flex w-full flex-col gap-2">
          <ScriptVideoActions
            session={session}
            script={draft.script}
            disabled={revising || dirty || editing || busy !== null}
            onCopy={copyText}
          />
        </motion.div>
      ) : approvable && confirmDiscard ? (
        <motion.div key="confirm" {...fadeSwap} className="grid w-full min-w-0 grid-cols-2 gap-2">
          <span className="col-span-2 pl-1 text-sm text-foreground">
            Discard this {format.noun}?
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="min-w-0"
            onClick={() => setConfirmDiscard(false)}
          >
            Keep
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 text-danger"
            loading={busy === "discard"}
            onClick={() => void discard()}
          >
            Discard
          </Button>
        </motion.div>
      ) : approvable ? (
        <motion.div
          key="approve"
          {...fadeSwap}
          className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2"
        >
          <Button
            variant="ghost"
            size="lg"
            className="min-w-0 px-2 text-muted-foreground"
            onClick={() => setConfirmDiscard(true)}
            disabled={revising || busy !== null}
          >
            Discard
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="min-w-0 px-2"
            onClick={() => void approve()}
            disabled={revising || busy !== null || editing}
          >
            <Check /> Approve for later
          </Button>
          {canShip ? (
            <Button
              className="studio-cta col-span-2 min-w-0"
              size="lg"
              onClick={() => setPublishMode("publish")}
              disabled={revising || busy !== null || editing}
            >
              <Send /> Review & publish
            </Button>
          ) : articleRow ? (
            <Button
              className="studio-cta col-span-2 min-w-0"
              size="lg"
              onClick={() => setSitePublish((n) => n + 1)}
              disabled={revising || busy !== null || editing}
            >
              <Send /> Publish to your site
            </Button>
          ) : null}
        </motion.div>
      ) : canShip ? (
        <motion.div key="ship" {...fadeSwap} className="grid w-full min-w-0 grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="lg"
            className="min-w-0 px-2"
            onClick={() => setPublishMode("schedule")}
            disabled={busy !== null || revising}
          >
            <CalendarClock />
            Schedule
          </Button>
          <Button
            size="lg"
            className="studio-cta min-w-0 px-2"
            onClick={() => setPublishMode("publish")}
            disabled={busy !== null || revising}
          >
            <Send />
            Publish all
          </Button>
        </motion.div>
      ) : (
        <motion.div key="use" {...fadeSwap} className="grid w-full grid-cols-2 gap-2">
          <Button
            variant={mediaReady || articleRow ? "outline" : "default"}
            size="lg"
            onClick={copyText}
          >
            <Copy />
            Copy {session.type === "article" ? "article" : "text"}
          </Button>
          {articleRow ? (
            <Button
              size="lg"
              className="studio-cta min-w-0 px-2"
              onClick={() => setSitePublish((n) => n + 1)}
              disabled={busy !== null || revising}
            >
              <Send />
              Publish
            </Button>
          ) : mediaReady ? (
            <DownloadAssetButton
              url={media!.url}
              contentId={job.content_item_ids?.[0]}
              filename={`mellox-${media!.kind}-${new Date().toISOString().slice(0, 10)}`}
              className="h-10 justify-center bg-primary px-4 text-primary-foreground hover:bg-primary/90"
            />
          ) : (
            <Button
              variant="outline"
              size="lg"
              onClick={() => openComposer({ type: session.type })}
            >
              <Plus />
              New {format.noun}
            </Button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    // Mobile: one scrolling column (preview, then inspector) with the primary
    // action pinned. Desktop: canvas and inspector scroll independently.
    <div className="flex h-full min-h-0 flex-col overflow-y-auto @5xl/composer:grid @5xl/composer:grid-cols-[minmax(0,1fr)_380px] @5xl/composer:grid-rows-[minmax(0,1fr)] @5xl/composer:overflow-hidden">
      {/* ── Canvas ── */}
      <div className="relative flex shrink-0 flex-col [scrollbar-width:thin] @5xl/composer:min-h-0 @5xl/composer:overflow-y-auto @5xl/composer:pt-16">
        {/* Floating toolbar */}
        <div className="pointer-events-none sticky top-0 z-20 flex flex-wrap items-center gap-2 px-3 pb-2 pt-3 @5xl/composer:top-16 @3xl/composer:px-5 @3xl/composer:pt-4">
          {multi ? (
            <div
              role="tablist"
              aria-label="Platform versions"
              className={cn("pointer-events-auto flex", FLOAT)}
            >
              {platforms.map((p) => {
                const spec = PLATFORMS[p];
                const selected = p === current;
                const v = draft.variants?.find((x) => x.platform === p);
                const over = v ? v.body.length > spec.maxChars : false;
                return (
                  <button
                    key={p}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={spec.label}
                    title={spec.label}
                    onClick={() => setActive(p)}
                    className={cn(
                      "relative inline-flex h-9 items-center gap-1.5 rounded-full pl-1.5 pr-1.5 text-xs font-medium transition-[color,opacity] duration-[--motion-duration-fast]",
                      selected
                        ? "pr-3 text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {selected ? (
                      <motion.span
                        layoutId={`platform-tab-${session.id}`}
                        className="absolute inset-0 rounded-full bg-surface-2 ring-1 ring-border/70"
                        transition={{ duration: duration.medium, ease: ease.emphasized }}
                      />
                    ) : null}
                    <PlatformAppIcon platform={p} size={24} className="relative" />
                    {/* Only the open version says its name; the others are just their logo. */}
                    <AnimatePresence initial={false}>
                      {selected ? (
                        <motion.span
                          key="name"
                          initial={reduce ? false : { opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={reduce ? undefined : { opacity: 0, width: 0 }}
                          transition={{ duration: duration.medium, ease: ease.emphasized }}
                          className="relative hidden overflow-hidden whitespace-nowrap sm:inline"
                        >
                          {spec.label}
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                    {over ? (
                      <span
                        aria-label="Over the character limit"
                        className="relative size-1.5 rounded-full bg-danger"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : platforms[0] ? (
            // The window header already names the format; only the channel is new here.
            <span
              className={cn("pointer-events-auto inline-flex h-10 items-center px-1.5", FLOAT)}
              title={PLATFORMS[platforms[0]].label}
            >
              <PlatformAppIcon platform={platforms[0]} size={28} label />
            </span>
          ) : null}
        </div>

        {/* Arrival beat */}
        <AnimatePresence>
          {fresh && !revising ? (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, transition: { duration: duration.base } }}
              transition={{ duration: duration.slow, ease: ease.emphasized }}
              className="pointer-events-none relative z-10 flex justify-center px-4 pb-1 @7xl/composer:absolute @7xl/composer:left-1/2 @7xl/composer:top-6 @7xl/composer:z-30 @7xl/composer:block @7xl/composer:-translate-x-1/2 @7xl/composer:p-0"
              role="status"
            >
              <span className="inline-flex h-7 items-center gap-2 studio-cta studio-shine relative whitespace-nowrap rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground">
                <DrawCheck className="size-3.5" delay={0.2} strokeWidth={3} />
                Ready for review{tookSeconds ? ` · made in ${tookSeconds}s` : ""}
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {partial.length || (session.error && !revising) ? (
          <div className="relative z-10 mx-auto flex w-full max-w-[560px] flex-col gap-2 px-4 pt-2">
            {partial.length ? (
              <div className="flex items-start gap-3 rounded-xl bg-surface-3 px-3.5 py-3 text-sm text-foreground shadow-2 ring-1 ring-warning-border">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-warning-surface">
                  <AlertTriangle className="size-3.5 text-warning" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Most of this is ready</p>
                  <ul className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {partial.map((p, i) => (
                      <li key={i}>
                        {p.target in PLATFORMS
                          ? PLATFORMS[p.target as PlatformId].label
                          : p.target === "media"
                            ? "Visual"
                            : "Captions"}
                        : {p.error}
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={revising}
                  onClick={() =>
                    partial.some((p) => p.target === "media")
                      ? retryMedia()
                      : void generate(session.id, { kind: "regenerate" })
                  }
                >
                  <RefreshCw />
                  Retry · {partial.some((p) => p.target === "media") ? mediaPrice : newTakePrice}
                </Button>
              </div>
            ) : null}
            {session.error && !revising ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl bg-surface-3 px-3.5 py-3 text-sm text-foreground shadow-2 ring-1 ring-danger-border"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger-surface">
                  <AlertTriangle className="size-3.5 text-danger" />
                </span>
                <p className="flex-1 leading-relaxed">
                  <span className="font-medium">That revision didn't go through.</span>{" "}
                  <span className="text-muted-foreground">
                    {session.error} Your previous version is unchanged.
                  </span>
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Stage */}
        <div className="relative flex flex-1 flex-col px-4 pb-28 pt-4 @3xl/composer:px-10 @3xl/composer:pt-6">
          {board ? (
            <StoryboardView
              board={board}
              frames={boardFrames}
              ratio={ratio.replace(":", " / ")}
              meta={[
                storyboardPreview?.kind ? (videoKind(storyboardPreview.kind)?.label ?? "") : "",
                storyboardPreview?.voice ? "Voiceover" : "",
              ]}
              createLabel={`Create video · ${videoPriceLabel}`}
              onCreate={makeVideo}
              onChange={focusEditChat}
              busy={revising}
              disabled={revising}
            />
          ) : null}
          <AnimatePresence>
            {justApproved && !reduce ? (
              <motion.span
                key="glow"
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(38%_42%_at_50%_38%,hsl(var(--primary)/0.22),transparent_72%)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 1.6, times: [0, 0.25, 1], ease: "easeOut" }}
              />
            ) : null}
          </AnimatePresence>
          <motion.div
            key={`${session.type}-${session.type === "ad" ? "ad" : current}-${editing ? "edit" : "view"}`}
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: fresh ? 18 : 8, scale: fresh ? 0.975 : 1 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: fresh ? duration.xslow : duration.medium,
              ease: ease.emphasized,
            }}
            className={cn(
              "relative flex w-full justify-center transition-[opacity,filter] duration-[--motion-duration-slow]",
              revising &&
                (pictureOnly
                  ? "pointer-events-none"
                  : "pointer-events-none opacity-45 blur-[1.5px] saturate-50"),
              board && "hidden",
            )}
          >
            {pictureOnly ? (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Open full size"
                className="block overflow-hidden rounded-[14px] shadow-[0_34px_80px_-34px_rgb(0_0_0/0.5)] transition-transform duration-300 hover:scale-[1.01]"
              >
                <LitPicture
                  id={session.id}
                  src={media!.url!}
                  alt={variant?.body?.slice(0, 120) ?? "Your picture"}
                  ratio={RATIOS[ratio].w / RATIOS[ratio].h}
                  fresh={fresh}
                  working={revising}
                  className="block max-h-[min(62dvh,640px)] w-auto max-w-full object-contain"
                />
              </button>
            ) : (
              preview
            )}
          </motion.div>
          <div className="relative z-10 mt-6 flex justify-center">
            <AnimatePresence initial={false}>
              {!editing ? (
                <motion.div
                  key="tools"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: duration.base }}
                  className={cn(
                    "pointer-events-auto flex flex-wrap items-center justify-center",
                    FLOAT,
                  )}
                >
                  {session.type !== "script" ? (
                    <button
                      type="button"
                      className={TOOL}
                      onClick={() => setEditing(true)}
                      disabled={revising || locked}
                    >
                      <Pencil />
                      Edit
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={TOOL}
                    onClick={() => void generate(session.id, { kind: "regenerate" })}
                    disabled={revising || locked}
                    title={`Same description, a new version · ${newTakePrice}`}
                  >
                    <RefreshCw />
                    {/* A phone has no hover: the price is always on the button. */}
                    <span>
                      <span className="max-sm:sr-only">New take · </span>
                      {newTakePrice}
                    </span>
                  </button>
                  {singlePicture && media?.status === "ready" ? (
                    <button
                      type="button"
                      className={TOOL}
                      onClick={() => setAsPost((v) => !v)}
                      aria-pressed={asPost}
                    >
                      <Eye />
                      {asPost ? "Picture only" : "Show as post"}
                    </button>
                  ) : null}
                  <span aria-hidden className="mx-1 h-4 w-px bg-border" />
                  <button
                    type="button"
                    className={TOOL_ICON}
                    onClick={copyText}
                    aria-label="Copy text"
                    title="Copy text"
                  >
                    <Copy />
                  </button>
                  <ReportContent
                    kind="studio"
                    reference={job?.id ?? session.id}
                    className={TOOL_ICON}
                  />
                  {mediaReady ? (
                    <>
                      <DownloadAssetButton
                        url={media!.url}
                        filename={`mellox-${media!.kind}-${new Date().toISOString().slice(0, 10)}`}
                        compact
                      />
                      <button
                        type="button"
                        className={TOOL_ICON}
                        onClick={() => setExpanded(true)}
                        aria-label="Open full size"
                        title="Open full size"
                      >
                        <Maximize2 />
                      </button>
                    </>
                  ) : null}
                  {canvaSource ? (
                    <CanvaEditButton
                      variant="tool"
                      {...canvaSource}
                      onChanged={() => void refreshSessionJob(session.id)}
                    />
                  ) : null}
                  {mediaReady && !fixtureRows && (
                    <VisualFeedback
                      key={job.id}
                      workspaceId={session.workspaceId}
                      jobId={job.id}
                      disabled={revising}
                    />
                  )}
                  {draft.artwork?.artStoragePath && !fixtureRows && (
                    <EditVisualText
                      workspaceId={session.workspaceId}
                      jobId={job.id}
                      headline={draft.artwork.headline}
                      disabled={revising || locked}
                      onChanged={() => {
                        void refreshSessionJob(session.id);
                        void loadRows();
                      }}
                    />
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          {!locked && media?.kind === "image" ? (
            <VersionStrip
              rail={pictureOnly}
              media={draft.media}
              ratio={ratio.replace(":", " / ")}
              disabled={revising || editing}
              onChoose={(slot) => chooseVersion(session.id, slot)}
            />
          ) : null}
        </div>

        {/* Bottom bars: editing and revising */}
        <AnimatePresence>
          {editing ? (
            <motion.div
              key="editbar"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: duration.medium, ease: ease.emphasized }}
              className="sticky bottom-4 z-20 mx-auto -mt-16 mb-4 flex w-[calc(100%-1rem)] max-w-[600px] shrink-0 flex-wrap items-center justify-end gap-2 rounded-2xl bg-surface-4 px-3 py-2 shadow-4 ring-1 ring-border"
            >
              <span className={cn("size-1.5 rounded-full", dirty ? "bg-warning" : "bg-primary")} />
              <span className="mr-auto text-xs text-foreground">
                {dirty
                  ? "Unsaved changes"
                  : `Editing${multi && current ? ` ${PLATFORMS[current].label}` : ""}`}
              </span>
              <Button size="sm" variant="ghost" className="rounded-full" onClick={cancelEdit}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="h-auto min-h-9 min-w-0 whitespace-normal rounded-full py-2 text-center"
                onClick={() => void save()}
                disabled={!dirty}
                loading={busy === "save"}
              >
                <Check />
                {visualChanged ? `Update visuals · ${mediaPrice}` : "Save changes (free)"}
              </Button>
            </motion.div>
          ) : revising ? (
            <motion.div
              key="revising"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: duration.medium, ease: ease.emphasized }}
              className="sticky bottom-4 z-20 mx-auto -mt-16 mb-4 shrink-0 w-fit overflow-hidden rounded-full bg-surface-4 shadow-4 ring-1 ring-border"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center gap-3 py-1.5 pl-4 pr-1.5">
                <PenLine className="size-4 text-primary-ink" />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={session.job?.stage ?? "start"}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: duration.base }}
                    className="text-sm text-foreground"
                  >
                    {format.stages.find((s) => s.id === session.job?.stage)?.label ??
                      (session.pendingKind === "refine" ? "Revising" : "Writing a new take")}
                    …
                  </motion.span>
                </AnimatePresence>
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full"
                  onClick={() => void cancelSession(session.id)}
                >
                  <X />
                  Stop
                </Button>
              </div>
              <span className="absolute inset-x-0 bottom-0 h-px overflow-hidden">
                <motion.span
                  className="absolute inset-y-0 w-1/3 bg-primary"
                  animate={{ x: ["-100%", "300%"] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                />
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* ── Inspector ── */}
      <aside
        id="studio-inspector"
        className="flex flex-col border-t border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] @5xl/composer:min-h-0 @5xl/composer:border-l @5xl/composer:border-t-0"
      >
        <div className="studio-stagger min-h-0 flex-1 divide-y divide-border/60 @5xl/composer:overflow-y-auto">
          {/* Status */}
          <div className="px-5 pb-5 pt-5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={groupStatus}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: duration.medium, ease: ease.emphasized }}
                className="flex items-start gap-3"
              >
                <span
                  className={cn(
                    "relative grid size-10 shrink-0 place-items-center rounded-xl ring-1",
                    TONE_PLATE[hero.tone],
                    hero.tone === "warn" && "studio-halo",
                  )}
                >
                  {hero.icon}
                  {groupStatus === "approved" && justApproved ? <Burst radius={40} /> : null}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-[15px] font-semibold leading-tight tracking-tight text-foreground">
                    {hero.title}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-muted-foreground">{hero.sub}</p>
                </div>
              </motion.div>
            </AnimatePresence>
            <div className={cn("mt-4 flex flex-wrap items-center gap-1.5", board && "hidden")}>
              <span className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                Version {job.attempt}
              </span>
              {showAudience ? (
                <AudienceScoreChip
                  workspaceId={session.workspaceId}
                  contentItemId={audienceRow.id}
                />
              ) : null}
              {draft.angle ? (
                <span className="inline-flex h-6 items-center gap-1 rounded-full bg-primary-surface px-2.5 text-[11px] font-medium text-foreground ring-1 ring-primary-border">
                  {draft.angle}
                </span>
              ) : null}
              {revising ? (
                <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-surface-2 px-2.5 text-[11px] font-medium text-muted-foreground">
                  <Spinner className="size-3 animate-spin" />
                  New version in progress
                </span>
              ) : null}
            </div>
            <div className="mt-5 hidden @5xl/composer:flex">{actions}</div>
          </div>

          {!board && job.status === "succeeded" && job.content_item_ids?.[0] ? (
            <InspectorSection title="Make more from this">
              <MakeMoreFrom
                session={session}
                contentItemId={job.content_item_ids[0]}
                title={draft.title ?? job.title}
                media={mediaReady ? media : null}
                disabled={revising || dirty || editing}
              />
            </InspectorSection>
          ) : null}

          {!board &&
          job.status === "succeeded" &&
          job.content_item_ids?.[0] &&
          connectedApps.has("mailchimp") &&
          session.type !== "story" &&
          session.type !== "video" ? (
            <InspectorSection title="Email">
              <EmailDraft
                workspaceId={session.workspaceId}
                contentItemId={job.content_item_ids[0]}
                disabled={revising || dirty || editing}
              />
            </InspectorSection>
          ) : null}

          {!board &&
          job.status === "succeeded" &&
          job.content_item_ids?.[0] &&
          (connectedApps.has("googledrive") ||
            connectedApps.has("gmail") ||
            ((workspaceRole === "owner" || workspaceRole === "admin") &&
              (connectedApps.canConnect ||
                (session.type === "ad" && connectedApps.has("googleads"))))) ? (
            <InspectorSection title="Send to">
              <SendToApps
                workspaceId={session.workspaceId}
                contentItemId={job.content_item_ids[0]}
                isAd={session.type === "ad"}
                disabled={revising || dirty || editing}
              />
            </InspectorSection>
          ) : null}

          {/* Other formats make a Story through "Make more from this". */}
          {board ? null : session.type === "story" || (session.type === "video" && rows.length) ? (
            <InspectorSection title={session.type === "story" ? "About Stories" : "Stories"}>
              <StoryNotes
                workspaceId={session.workspaceId}
                type={session.type}
                rows={rows}
                videoReady={mediaReady && media?.kind === "video"}
                disabled={!!fixtureRows}
              />
            </InspectorSection>
          ) : null}

          {articleRow ? (
            <InspectorSection title="Your website">
              <PublishToSite
                workspaceId={session.workspaceId}
                contentItemId={articleRow.id}
                onApprove={() => approve()}
                publishSignal={sitePublish}
              />
            </InspectorSection>
          ) : null}

          {board ? null : hasDelivery && session.type !== "article" ? (
            <InspectorSection title="Delivery">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {groupStatus === "published"
                  ? "Published. Delivery details for each account are below."
                  : "Sent to your connected accounts. You'll see each delivery here."}
              </p>
              {!fixtureRows
                ? rows
                    .filter((row) =>
                      ["scheduled", "publishing", "published", "partial_failed", "failed"].includes(
                        row.status,
                      ),
                    )
                    .map((row) => (
                      <div key={row.id} className="mt-3">
                        <p className="mb-2 text-xs font-semibold">
                          {isDistributionPlatform(row.meta?.platform)
                            ? PLATFORMS[row.meta.platform].label
                            : "Post"}
                        </p>
                        <DeliveryView workspaceId={session.workspaceId} contentItemId={row.id} />
                      </div>
                    ))
                : null}
            </InspectorSection>
          ) : canShip && rows.length > deliverable.length ? (
            <InspectorSection title="Publishing">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {rows.length - deliverable.length} version
                {rows.length - deliverable.length === 1 ? " isn't" : "s aren't"} supported for
                direct publishing — copy {rows.length - deliverable.length === 1 ? "it" : "them"} to
                post.
              </p>
            </InspectorSection>
          ) : !approvable && shippableType && sdr && !sdr.enabled ? (
            <InspectorSection title="Publishing">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Copy or download it to post.
              </p>
            </InspectorSection>
          ) : null}

          {!board && morePlatforms.length > 0 && !locked ? (
            <InspectorSection title="More platforms">
              {showExpand ? (
                <div className="mt-3 space-y-3">
                  <PlatformLogoGrid
                    platforms={morePlatforms}
                    size={40}
                    isSelected={(platform) => expandChoices.includes(platform)}
                    onToggle={(platform) =>
                      setExpandChoices((current) =>
                        current.includes(platform)
                          ? current.filter((item) => item !== platform)
                          : [...current, platform],
                      )
                    }
                  />
                  <Button
                    size="sm"
                    onClick={() => expandPlatforms()}
                    disabled={!expandChoices.length || revising}
                  >
                    Generate {expandChoices.length || ""} version
                    {expandChoices.length === 1 ? "" : "s"}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setShowExpand(true)}
                >
                  Add platform versions
                </Button>
              )}
            </InspectorSection>
          ) : null}

          {!board ? (
            <InspectorSection
              title="Checks"
              aside={
                <span className={cn("text-xs", failing ? "text-danger" : "text-muted-foreground")}>
                  {failing ? `${failing} to fix` : "All clear"}
                </span>
              }
            >
              <ul className="-my-1.5">
                {checks.map((c, i) => (
                  <CheckRow key={c.key} check={c} index={i} />
                ))}
              </ul>
            </InspectorSection>
          ) : null}

          {showAudience && !board ? (
            <InspectorSection title="Audience">
              <AudienceInspector
                workspaceId={session.workspaceId}
                contentItemId={audienceRow.id}
                dirty={dirty}
                locked={locked}
                onImprove={(instruction) =>
                  refine(instruction, multi && current ? current : defaultTextTarget, "audience")
                }
                onUseVersion={
                  variant
                    ? (body) => {
                        // An unsaved edit: the normal Save and approval rules apply.
                        updateVariant(body);
                        setEditing(true);
                        toast("Added as an edit", { description: "Save it to keep it." });
                      }
                    : undefined
                }
              />
            </InspectorSection>
          ) : null}

          {draft.article ? (
            <InspectorSection title="Search result">
              <SearchSnippet article={draft.article} brand={brand} />
            </InspectorSection>
          ) : null}

          {!locked ? (
            <EditChat
              session={session}
              wordsTarget={refineTarget}
              designedAd={session.type === "ad" && !!draft.adOnImage}
              disabled={editing}
              aside={
                multi ? (
                  <div
                    role="radiogroup"
                    aria-label="Apply to"
                    className="inline-flex rounded-full bg-surface-2 p-0.5"
                  >
                    {(["all", "one"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={scope === s}
                        onClick={() => setScope(s)}
                        className={cn(
                          "h-6 rounded-full px-2.5 text-[11px] font-medium transition-colors",
                          scope === s
                            ? "bg-surface-3 text-foreground shadow-1"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {s === "all"
                          ? "All"
                          : current
                            ? PLATFORMS[current].label.split(" ")[0]
                            : "This"}
                      </button>
                    ))}
                  </div>
                ) : null
              }
            />
          ) : null}

          <InspectorSection title="Brief">
            <p className="line-clamp-4 border-l-2 border-primary/50 pl-3 text-sm leading-relaxed text-foreground/85">
              {session.brief}
            </p>
          </InspectorSection>
        </div>
      </aside>

      {/* Mobile: the next step stays in reach while scrolling the preview. */}
      {!editing ? (
        <div className="sticky bottom-0 z-30 flex items-center gap-2 border-t border-border/70 bg-surface-3/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur @5xl/composer:hidden">
          {actions}
        </div>
      ) : null}

      <StudioPublishFlow
        open={publishMode !== null}
        mode={publishMode ?? "publish"}
        workspaceId={session.workspaceId}
        destinations={publishDestinations}
        placement={session.type === "story" ? "stories" : "feed"}
        needsApproval={approvable}
        scheduleAt={scheduleAt}
        onScheduleAtChange={setScheduleAt}
        onClose={() => setPublishMode(null)}
        onSubmit={(ids, privacy) => distribute(publishMode ?? "publish", ids, privacy)}
        morePlatforms={morePlatforms}
        onAddPlatforms={(platforms) => {
          if (expandPlatforms(platforms)) setPublishMode(null);
        }}
      />

      <MediaLightbox
        open={expanded}
        onOpenChange={setExpanded}
        media={media}
        ratio={ratio}
        alt={draft.altText ?? draft.title ?? "Generated visual"}
        title={draft.title ?? format.label}
        contentId={job.content_item_ids?.[0]}
      />
    </div>
  );
}

const fadeSwap = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: duration.base, ease: ease.standard },
} as const;
