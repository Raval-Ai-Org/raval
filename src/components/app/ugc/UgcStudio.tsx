"use client";

// Creator video ads (UGC). One Holo-style screen: pick a creator, a product
// from Brand DNA, write (or have Mox write) what they say, Generate. The
// product is never read from a page again: the Brand DNA scan already found
// it (ADR-0035). "Your videos" lists what was made.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { Spinner } from "@/components/icons";
import { toast } from "@/lib/toast";
import { Plus, Trash2 } from "@/components/icons";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ErrorState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { addressInDna, countryOf, phonesInDna } from "@/lib/studio/markets";
import { emitAppEvent } from "@/lib/app-events";
import {
  creditsFor,
  formatCreditPrice,
  videoCreditsFor,
  type VideoResolution,
} from "@/lib/billing/catalog";
import { parseLook } from "@/lib/brand-look/spec";
import { getVisualTaste } from "@/lib/brand-visuals.functions";
import { tidyLook } from "@/lib/inspo/look";
import { listProducts } from "@/lib/products.functions";
import { creatorBrief, toCreatorScript, type ScriptVideoSource } from "@/lib/studio/script-video";
import { trackUgcRender } from "@/lib/ugc/background-renders";
import { ugcApi, UgcApiError } from "@/lib/ugc/client";
import {
  boardFromCreatorScript,
  creatorNeedsStoryboard,
  type Board,
} from "@/lib/studio/video/board";
import { StoryboardView, type BoardFrame } from "@/components/studio/storyboard/StoryboardView";
import {
  STOCK_CREATORS,
  creatorsInOrder,
  stockCreator,
  suggestCreators,
  type BrandCreatorRef,
} from "@/lib/ugc/creators";
import { ugcFormat } from "@/lib/ugc/formats/formats";
import { favouritesFirst, suggestFormats } from "@/lib/ugc/formats/suggest";
import { ugcProductFromCatalogue } from "@/lib/ugc/from-catalogue";
import type { UgcModelKey } from "@/lib/ugc/models";
import { routeVideo } from "@/lib/ugc/router";
import {
  HOOK_TEXT_MAX_WORDS,
  HOOK_TEXT_PRESET_IDS,
  type HookTextPresetId,
} from "@/lib/ugc/hook-text";
import { platformPreset, ugcLanguageFor } from "@/lib/ugc/options";
import { allowedDurations, coerceSettings } from "@/lib/ugc/render-settings";
import {
  ACTIVE_RENDER_STATUSES,
  BriefSchema,
  type AllowanceView,
  type Brief,
  type ModelView,
  type ProjectSummary,
  type ProjectView,
  type RenderView,
  type Script,
} from "@/lib/ugc/schemas";
import { scriptFromText, scriptToText } from "@/lib/ugc/script-text";
import { cn } from "@/lib/utils";
import {
  CreatorComposer,
  sameChoice,
  type BrandPerson,
  type ComposerProduct,
  type CreatorChoice,
  type CreatorDraft,
  type NewCreator,
} from "./CreatorComposer";
import { RenderPanel } from "./RenderPanel";
import { CreatorSilhouette, itemVariants, listVariants, RenderStatusChip } from "./ugc-ui";

type Catalog = { models: ModelView[]; defaultModel: string; allowance: AllowanceView };
type Tab = "create" | "videos";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof UgcApiError ? error.message : fallback;
}

export function UgcStudio({
  workspaceId,
  initialProjectId,
  source,
}: {
  workspaceId: string;
  initialProjectId?: string | null;
  source?: ScriptVideoSource | null;
}) {
  const [tab, setTab] = useState<Tab>("create");
  const [projectId, setProjectId] = useState<string | null>(initialProjectId ?? null);
  // A new composer per opened project (or a fresh one).
  const [session, setSession] = useState(0);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const projectRef = useRef<HTMLDivElement>(null);

  const loadCatalog = useCallback(() => {
    ugcApi
      .models(workspaceId)
      .then((c) => {
        // A partial answer never crashes the composer: no models is an
        // empty list, no allowance reads as nothing left.
        if (!c || !Array.isArray(c.models)) throw new Error("No video models in the answer");
        const videos = c.allowance?.videos;
        setCatalog({
          ...c,
          allowance: {
            ...c.allowance,
            videos: {
              limit: Number(videos?.limit) || 0,
              used: Number(videos?.used) || 0,
              held: Number(videos?.held) || 0,
            },
          },
        } as Catalog);
        setCatalogError(null);
      })
      .catch((e) => setCatalogError(errorMessage(e, "Couldn't load video models.")));
  }, [workspaceId]);
  useEffect(() => loadCatalog(), [loadCatalog]);

  useEffect(() => {
    if (initialProjectId) setProjectId(initialProjectId);
  }, [initialProjectId]);

  if (catalogError) {
    return (
      <ErrorState
        title="Video ads aren't available right now"
        description={catalogError}
        onRetry={loadCatalog}
      />
    );
  }

  const open = (id: string | null) => {
    setProjectId(id);
    setSession((n) => n + 1);
    setTab("create");
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Creator videos"
          className="inline-flex rounded-full bg-[var(--ds-well-bg)] p-1"
        >
          {(
            [
              ["create", "Create"],
              ["videos", "Your videos"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                // The composer stays mounted (nothing typed is lost); a playing video stops.
                if (id === "videos")
                  projectRef.current?.querySelectorAll("video").forEach((v) => v.pause());
                setTab(id);
              }}
              className={cn(
                "h-8 rounded-full px-4 text-xs font-medium transition-colors pointer-coarse:h-10",
                tab === id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "videos" ? (
        <VideoList
          workspaceId={workspaceId}
          onNew={() => open(null)}
          onOpen={(id) => open(id)}
          onRemoved={(id) => {
            if (id !== projectId) return;
            setProjectId(null);
            setSession((n) => n + 1);
          }}
        />
      ) : null}
      <div ref={projectRef} hidden={tab !== "create"}>
        <VideoProject
          key={session}
          workspaceId={workspaceId}
          projectId={projectId}
          source={projectId ? null : source}
          catalog={catalog}
          refreshAllowance={loadCatalog}
          onCreated={setProjectId}
          onNew={() => open(null)}
        />
      </div>
    </div>
  );
}

/* ── One video: the composer, or the render once it was started ───────── */

function VideoProject({
  workspaceId,
  projectId,
  source,
  catalog,
  refreshAllowance,
  onCreated,
  onNew,
}: {
  workspaceId: string;
  projectId: string | null;
  source?: ScriptVideoSource | null;
  catalog: Catalog | null;
  refreshAllowance: () => void;
  onCreated: (id: string) => void;
  onNew: () => void;
}) {
  const [project, setProject] = useState<ProjectView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeRender, setActiveRender] = useState<RenderView | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  // A project this screen just created is already in hand; never reload it over a started render.
  const createdHere = useRef<string | null>(null);

  const follow = useCallback(
    (p: ProjectView, render: RenderView) =>
      trackUgcRender({
        renderId: render.id,
        workspaceId,
        projectId: p.id,
        title: p.title || "Creator video",
      }),
    [workspaceId],
  );

  const load = useCallback(async () => {
    if (!projectId || projectId === createdHere.current) return;
    setLoadError(null);
    try {
      const p = await ugcApi.getProject(workspaceId, projectId);
      setProject(p);
      const running = p.renders.find((r) => ACTIVE_RENDER_STATUSES.includes(r.status));
      // Still being made: the shell keeps following it if this window closes.
      if (running) follow(p, running);
      setActiveRender(running ?? p.renders[0] ?? null);
    } catch (e) {
      setLoadError(errorMessage(e, "Couldn't open this video."));
    }
  }, [workspaceId, projectId, follow]);
  useEffect(() => {
    void load();
  }, [load]);

  const onSettled = useCallback(
    (render: RenderView) => {
      setProject((p) =>
        p ? { ...p, renders: p.renders.map((r) => (r.id === render.id ? render : r)) } : p,
      );
      // "Ready" is said once, by UgcRenderWatcher, open window or not.
      refreshAllowance();
    },
    [refreshAllowance],
  );

  const started = (p: ProjectView, render: RenderView) => {
    follow(p, render);
    setProject({ ...p, renders: [render, ...p.renders.filter((r) => r.id !== render.id)] });
    setActiveRender(render);
    refreshAllowance();
  };

  const regenerate = async () => {
    if (!project || !activeRender || regenerating) return;
    setRegenerating(true);
    try {
      const { render } = await ugcApi.startRender(workspaceId, {
        projectId: project.id,
        idempotencyKey: crypto.randomUUID(),
        model: "auto",
        durationSec: activeRender.durationSec,
        aspectRatio: activeRender.aspectRatio,
        resolution: activeRender.resolution,
        referenceAssetIds: project.references.map((r) => r.assetId),
      });
      started(project, render);
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't start the video."));
    } finally {
      setRegenerating(false);
    }
  };

  if (loadError) {
    return (
      <ErrorState
        title="Couldn't open this video"
        description={loadError}
        onRetry={() => void load()}
      />
    );
  }
  if (projectId && !project) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[520px] rounded-[var(--ds-radius-tile)]" />
        <Skeleton className="h-[520px] rounded-[var(--ds-radius-tile)]" />
      </div>
    );
  }

  if (project && activeRender) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="min-w-0 truncate text-sm font-semibold">{project.title}</h3>
          <button
            type="button"
            onClick={onNew}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[var(--ds-well-bg)] px-3 text-xs font-medium transition-colors hover:bg-[var(--ds-well-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:h-10"
          >
            <Plus className="size-3.5" aria-hidden /> New video
          </button>
        </div>
        <RenderPanel
          key={activeRender.id}
          workspaceId={workspaceId}
          render={activeRender}
          script={project.script}
          history={project.renders}
          onSettled={onSettled}
          regenerating={regenerating}
          onRegenerate={() => void regenerate()}
          onEditSettings={() => setActiveRender(null)}
          onSelectRender={setActiveRender}
        />
      </div>
    );
  }

  return (
    <ComposerContainer
      workspaceId={workspaceId}
      project={project}
      source={source ?? null}
      catalog={catalog}
      onProject={(p) => {
        setProject(p);
        if (!projectId) {
          createdHere.current = p.id;
          onCreated(p.id);
        }
      }}
      onStarted={started}
    />
  );
}

/* ── The composer's data: Brand DNA products, the brand's people, suggestions ── */

const PERSON_NAME = "Your person";
const orderedCreators = creatorsInOrder(STOCK_CREATORS);

function ComposerContainer({
  workspaceId,
  project,
  source,
  catalog,
  onProject,
  onStarted,
}: {
  workspaceId: string;
  project: ProjectView | null;
  source: ScriptVideoSource | null;
  catalog: Catalog | null;
  onProject: (p: ProjectView) => void;
  onStarted: (p: ProjectView, render: RenderView) => void;
}) {
  const workspace = useWorkspace();
  const { dna, save } = useBrandDna(workspaceId);
  const look = useMemo(() => parseLook(dna.look), [dna.look]);
  const brandCreator: BrandCreatorRef | null = look.video?.creator ?? null;

  // What the Brand DNA scan already found: picked, never read again.
  const catalogue = useQuery({
    queryKey: ["workspace", workspaceId, "products", "ugc"],
    staleTime: 60_000,
    queryFn: () => listProducts({ data: { workspaceId } }),
  });
  // Creators made here this session, shown before the people list reloads.
  const [made, setMade] = useState<BrandPerson[]>([]);
  // The brand's own people (Inspo → Media, "Person").
  const visuals = useQuery({
    queryKey: ["workspace", workspaceId, "visual-taste", "ugc-people"],
    staleTime: 60_000,
    queryFn: () => getVisualTaste({ data: { workspaceId } }),
  });

  const people: BrandPerson[] = useMemo(
    () =>
      (visuals.data?.sources ?? [])
        .filter((s) => s.purpose === "person" && s.status !== "removed")
        .filter((s) => (s.asset?.mime_type ?? "image/").startsWith("image/"))
        .map((s): BrandPerson => ({
          assetId: s.asset_id,
          url: s.asset?.thumbnailUrl ?? s.asset?.url ?? null,
          name: s.label?.trim() || PERSON_NAME,
          fromSite: s.kind === "website",
        }))
        .concat(made.filter((m) => !visuals.data?.sources.some((s) => s.asset_id === m.assetId))),
    [visuals.data, made],
  );

  const products: ComposerProduct[] | null = useMemo(() => {
    if (catalogue.isPending) return project ? [currentProduct(project)] : null;
    const known = (catalogue.data ?? [])
      .filter((p) => p.status === "active")
      .map((item) => {
        const picked = ugcProductFromCatalogue(item, workspace.name);
        return {
          key: `cat:${item.id}`,
          name: item.name,
          imageUrl: picked.references[0]?.url ?? picked.product.images[0]?.url ?? null,
          product: picked.product,
          references: picked.references,
        };
      });
    if (!project) return known;
    const same = known.find((k) => k.name.trim() === project.product.name.trim());
    return same ? known : [currentProduct(project), ...known];
  }, [catalogue.isPending, catalogue.data, project, workspace.name]);

  const suggested = useMemo(
    () =>
      suggestCreators({
        industry: dna.industry,
        audience: dna.audience,
        audienceTags: dna.audienceTags,
        products: (catalogue.data ?? []).flatMap((p) => [p.name, p.category]),
        // The brand's market and language: Gulf brands meet Gulf creators first.
        country: countryOf({
          chosen: (look as { market?: { country?: string } }).market?.country,
          website: (dna as { website?: string }).website,
          phones: phonesInDna(dna),
          address: addressInDna(dna),
          language: look.writing?.language,
        }),
        language: ugcLanguageFor(look.writing?.language),
      }),
    [dna, look, catalogue.data],
  );

  // The brand's favourite formats (Inspo → Video look) lead "For your brand".
  const formatSuggested = useMemo(
    () =>
      favouritesFirst(
        look.video?.formats,
        suggestFormats(
          {
            industry: dna.industry,
            audience: dna.audience,
            product: (catalogue.data ?? []).flatMap((p) => [p.name, p.category]),
            objective: project?.brief.objective,
          },
          6,
        ),
      ),
    [dna.industry, dna.audience, catalogue.data, project?.brief.objective, look.video?.formats],
  );

  const model =
    catalog?.models.find((m) => m.key === catalog.defaultModel) ?? catalog?.models[0] ?? null;

  /* Draft ------------------------------------------------------------- */

  const baseScript = useRef<Script | null>(
    project?.script ?? (source ? toCreatorScript(source.script) : null),
  );
  const [draft, setDraft] = useState<CreatorDraft>(() => {
    const brief = project?.brief ?? (source ? creatorBrief(source) : BriefSchema.parse({}));
    const format = ugcFormat(baseScript.current?.format ?? brief.format);
    return {
      creator: choiceFrom(brief) ?? choiceFromRef(brandCreator),
      productKey: project ? `project:${project.id}` : null,
      scriptText: scriptToText(baseScript.current, format),
      tone: brief.tone,
      setting: brief.creator.setting,
      platform: brief.platform,
      durationSec: brief.durationSec ?? platformPreset(brief.platform).durationSec,
      // A new video starts on the format grid; a saved one or a Studio script doesn't.
      format: format?.id ?? (project || source ? "auto" : null),
      partnerId: brief.creator.partnerId ?? null,
      hookOn: project ? brief.hookText.enabled : look.video?.hookText?.on !== false,
      hookPreset: brief.hookText.preset ?? brandHookPreset(look.video?.hookText?.preset),
      hookLine: baseScript.current?.onScreen ?? "",
    };
  });
  const draftFormat = ugcFormat(draft.format);
  const patch = (p: Partial<CreatorDraft>) => setDraft((d) => ({ ...d, ...p }));

  // The brand's creator arrives with Brand DNA; use it until a person picks one.
  const pickedCreator = useRef(!!draft.creator);
  useEffect(() => {
    if (pickedCreator.current || !brandCreator) return;
    const choice = choiceFromRef(brandCreator);
    if (choice) setDraft((d) => (d.creator ? d : { ...d, creator: choice }));
  }, [brandCreator]);

  // First product by default; a catalogue twin of the project's product stands in for it.
  useEffect(() => {
    if (!products?.length) return;
    setDraft((d) =>
      d.productKey && products.some((p) => p.key === d.productKey)
        ? d
        : { ...d, productKey: products[0].key },
    );
  }, [products]);

  const product = products?.find((p) => p.key === draft.productKey) ?? null;
  const refIds = product?.references.map((r) => r.assetId) ?? [];
  const durations = model ? allowedDurations(model, refIds.length ? 1 : 0) : [5, 10, 15];
  useEffect(() => {
    if (!durations.includes(draft.durationSec)) {
      const nearest = durations.reduce((best, d) =>
        Math.abs(d - draft.durationSec) < Math.abs(best - draft.durationSec) ? d : best,
      );
      patch({ durationSec: nearest });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durations.join(","), draft.durationSec]);

  /* Actions ----------------------------------------------------------- */

  const [busy, setBusy] = useState<null | "write" | "generate">(null);
  // What a press is waiting on, shown in place of the screen until it can move on.
  const [starting, setStarting] = useState<null | "video" | "plan">(null);
  const [current, setCurrent] = useState<ProjectView | null>(project);

  const brief = (): Brief => {
    const base = current?.brief ?? (source ? creatorBrief(source) : BriefSchema.parse({}));
    const stock = draft.creator?.kind === "stock" ? stockCreator(draft.creator.id) : null;
    const personAssetId = draft.creator?.kind === "person" ? draft.creator.assetId : undefined;
    const contentLanguage = ugcLanguageFor(look.writing?.language);
    return BriefSchema.parse({
      ...base,
      platform: draft.platform,
      tone: draft.tone,
      durationSec: draft.durationSec,
      language: current ? base.language : (contentLanguage ?? base.language),
      audience: base.audience || product?.product.audienceHints[0] || "",
      format: draftFormat?.id ?? "auto",
      creator: {
        ...base.creator,
        setting: draft.setting,
        gender: stock?.gender ?? base.creator.gender,
        age: stock?.age ?? base.creator.age,
        vibe: stock?.vibe ?? base.creator.vibe,
        characterId: stock?.id,
        personAssetId,
        partnerId:
          draftFormat?.roles.length === 2 && draft.partnerId && draft.partnerId !== stock?.id
            ? draft.partnerId
            : undefined,
      },
      hookText: { enabled: draft.hookOn, preset: draft.hookPreset ?? undefined },
    });
  };

  const creatorName = () =>
    draft.creator?.kind === "stock"
      ? (stockCreator(draft.creator.id)?.name ?? "")
      : draft.creator?.kind === "person"
        ? (people.find((p) => p.assetId === (draft.creator as { assetId: string }).assetId)?.name ??
          PERSON_NAME)
        : "";

  const saveProject = async (script: Script | null): Promise<ProjectView> => {
    if (!product) throw new UgcApiError(400, "Pick a product first.");
    const title = [product.product.name, creatorName()].filter(Boolean).join(" · ").slice(0, 200);
    const next = current
      ? await ugcApi.updateProject(workspaceId, current.id, {
          product: product.product,
          brief: brief(),
          referenceAssetIds: refIds,
          title,
          ...(script ? { script } : {}),
        })
      : await ugcApi.createProject(workspaceId, {
          product: product.product,
          brief: brief(),
          referenceAssetIds: refIds,
          title,
          script: script ?? undefined,
        });
    setCurrent(next);
    onProject(next);
    return next;
  };

  /** The script as typed; an untouched stored or written script keeps its shots. */
  const currentScript = (): Script | null => {
    const base = baseScript.current;
    const typedHook = draft.hookLine.trim();
    const script =
      base && scriptToText(base, ugcFormat(base.format)).trim() === draft.scriptText.trim()
        ? base
        : scriptFromText(draft.scriptText, draft.durationSec, {
            cta: base?.cta,
            // On Auto, an edited idea keeps the format it was written in.
            format: draftFormat ?? ugcFormat(base?.format),
          });
    if (!script) return null;
    // The hook text: what the person typed, else the written one, else the first line's words.
    const firstLine = script.scenes.find((s) => s.dialogue.trim())?.dialogue ?? "";
    const onScreen =
      typedHook ||
      script.onScreen ||
      firstLine.split(/\s+/).filter(Boolean).slice(0, HOOK_TEXT_MAX_WORDS).join(" ");
    return { ...script, onScreen: onScreen.slice(0, 80) };
  };

  const run = async (kind: "write" | "generate", fallback: string, fn: () => Promise<void>) => {
    setBusy(kind);
    try {
      await fn();
    } catch (e) {
      toast.error(errorMessage(e, fallback));
    } finally {
      setBusy(null);
      setStarting(null);
    }
  };

  const write = () =>
    run("write", "Couldn't write the script.", async () => {
      const p = await saveProject(null);
      const { project: next, warnings } = await ugcApi.generateConcepts(
        workspaceId,
        p.id,
        draft.durationSec,
      );
      setCurrent(next);
      onProject(next);
      const first = next.concepts[0];
      if (!first) throw new UgcApiError(502, "No script came back. Please try again.");
      baseScript.current = first.script;
      patch({
        scriptText: scriptToText(first.script, ugcFormat(first.script.format)),
        hookLine: first.script.onScreen,
      });
      if (warnings.length) toast.message("Check the flagged lines before you generate.");
    });

  // A long Creator video is planned first: the person reads every scene with
  // its drawn frame, and only Create starts the render (board.ts).
  // Built from what is typed now, so it follows the script as it is edited.
  const wantsBoard = creatorNeedsStoryboard(currentScript(), draft.durationSec);
  const [plan, setPlan] = useState<{
    project: ProjectView;
    board: Board;
    frames: Record<string, BoardFrame>;
  } | null>(null);

  const planBoard = () =>
    run("generate", "Couldn't plan the storyboard.", async () => {
      const script = currentScript();
      if (!script) throw new UgcApiError(400, "Write what the creator says first.");
      setStarting("plan");
      const p = await saveProject(script);
      const board = boardFromCreatorScript(script);
      const pending: Record<string, BoardFrame> = {};
      for (const scene of board.scenes)
        if (scene.frameSlot) pending[scene.frameSlot] = { status: "pending" };
      setPlan({ project: p, board, frames: pending });
      setStarting(null);
      try {
        const { frames } = await ugcApi.storyboard(
          workspaceId,
          p.id,
          platformPreset(draft.platform).aspectRatio,
          crypto.randomUUID(),
        );
        const drawn: Record<string, BoardFrame> = {};
        for (const slot of Object.keys(pending))
          drawn[slot] = frames[slot]
            ? { status: "ready", url: frames[slot] }
            : { status: "failed" };
        setPlan((cur) => (cur && cur.project.id === p.id ? { ...cur, frames: drawn } : cur));
      } catch (e) {
        // The plan is still readable without pictures; say why they're missing.
        const failed: Record<string, BoardFrame> = {};
        for (const slot of Object.keys(pending)) failed[slot] = { status: "failed" };
        setPlan((cur) => (cur && cur.project.id === p.id ? { ...cur, frames: failed } : cur));
        toast.error(errorMessage(e, "The frames couldn't be drawn. You can still read the plan."));
      }
    });

  const generate = () =>
    run("generate", "Couldn't start the video.", async () => {
      if (!model) throw new UgcApiError(503, "Video models are still loading.");
      const script = currentScript();
      if (!script) throw new UgcApiError(400, "Write what the creator says first.");
      setStarting("video");
      const p = await saveProject(script);
      const preset = platformPreset(draft.platform);
      const settings = coerceSettings(
        model,
        {
          model: model.key,
          durationSec: draft.durationSec,
          aspectRatio: preset.aspectRatio,
          resolution: model.defaultResolution,
          referenceIds: refIds,
        },
        preset.aspectRatio,
      );
      const { render } = await ugcApi.startRender(workspaceId, {
        projectId: p.id,
        idempotencyKey: crypto.randomUUID(),
        model: "auto",
        durationSec: settings.durationSec,
        aspectRatio: settings.aspectRatio,
        resolution: settings.resolution,
        referenceAssetIds: refIds,
      });
      setPlan(null);
      onStarted(p, render);
    });

  const createCreator = async (input: NewCreator): Promise<boolean> => {
    try {
      const person = await ugcApi.createCreator(workspaceId, input);
      setMade((list) => [{ ...person }, ...list]);
      pickedCreator.current = true;
      patch({ creator: { kind: "person", assetId: person.assetId } });
      void visuals.refetch();
      toast.success(`${person.name} is ready. Make them your brand face to use them every time.`);
      return true;
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't create that creator."));
      return false;
    }
  };

  const toggleBrandCreator = () => {
    if (!draft.creator) return;
    const isBrand = sameChoice(draft.creator, brandCreator);
    const ref: BrandCreatorRef =
      draft.creator.kind === "stock"
        ? { id: draft.creator.id, name: creatorName() }
        : { personAssetId: draft.creator.assetId, name: creatorName().slice(0, 60) };
    save({
      look: tidyLook({ ...look, video: { ...look.video, creator: isBrand ? undefined : ref } }),
    });
    toast.success(
      isBrand ? "Brand face removed" : `${creatorName()} is now your brand face for every video ad`,
    );
  };

  const videosLeft = catalog
    ? Math.max(
        0,
        catalog.allowance.videos.limit -
          catalog.allowance.videos.used -
          catalog.allowance.videos.held,
      )
    : null;

  // What Generate will cost: the same router the server runs picks the model.
  // The server's own figure is final, so it is shown as "about".
  const price = (() => {
    const resolution = model?.defaultResolution as VideoResolution | undefined;
    if (!catalog || !resolution || !product) return null;
    try {
      const script = currentScript();
      if (!script) return null;
      const route = routeVideo(
        {
          product: product.product,
          brief: brief(),
          script,
          platform: draft.platform,
          durationSec: draft.durationSec,
          referenceCount: refIds.length + (draft.creator?.kind === "person" ? 1 : 0),
          brand: {},
          requestedModel: "auto",
        },
        catalog.models.map((m) => m.key as UgcModelKey),
      );
      const units = videoCreditsFor(route.model, draft.durationSec, resolution);
      return `About ${formatCreditPrice(units)}`;
    } catch {
      return null;
    }
  })();

  // A press answers at once: the server takes a few seconds to take the video
  // on. A refusal brings the screen below back, with the draft as it was.
  if (starting)
    return (
      <div
        role="status"
        data-testid="ugc-starting"
        className="ds-enter flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center"
      >
        <Spinner className="size-6 animate-spin text-muted-foreground" aria-hidden />
        <p className="text-[20px] font-semibold tracking-[-0.02em]">
          {starting === "plan" ? "Planning your storyboard" : "Starting your video"}
        </p>
        <p className="text-[13px] text-muted-foreground">Keep this open for a moment.</p>
      </div>
    );

  if (plan) {
    return (
      <div className="mx-auto w-full max-w-[1120px] py-2 sm:px-2">
        <StoryboardView
          board={plan.board}
          frames={plan.frames}
          ratio={platformPreset(draft.platform).aspectRatio.replace(":", " / ")}
          meta={[creatorName(), product?.name ?? "", draftFormat?.label ?? ""].filter(Boolean)}
          createLabel={`Create video · ${draft.durationSec}s`}
          onCreate={() => void generate()}
          onChange={() => setPlan(null)}
          changeLabel="Change the script"
          busy={busy === "generate"}
          note={price ? `${price}, only when you press Create.` : undefined}
        />
      </div>
    );
  }

  return (
    <CreatorComposer
      draft={draft}
      onDraft={(p) => {
        if (p.creator) pickedCreator.current = true;
        patch(p);
      }}
      creators={orderedCreators}
      suggested={suggested}
      people={people}
      brandCreator={brandCreator}
      products={products}
      onRetryProducts={catalogue.isError ? () => void catalogue.refetch() : undefined}
      durations={durations}
      conceptPrice={creditsFor("ugc_concepts")}
      videosLeft={videosLeft}
      price={price}
      busy={busy}
      onWrite={() => void write()}
      onGenerate={() => void (wantsBoard ? planBoard() : generate())}
      generateLabel={
        wantsBoard
          ? `Plan the storyboard · ${formatCreditPrice(creditsFor("video_storyboard"))}`
          : "Generate video"
      }
      onToggleBrandCreator={toggleBrandCreator}
      onAddProducts={() => emitAppEvent("open:brain", { section: "brand", tab: "products" })}
      onAddPeople={() => emitAppEvent("open:inspo", { section: "media" })}
      creatorPrice={creditsFor("image_standard")}
      onCreateCreator={createCreator}
      formatSuggested={formatSuggested}
    />
  );
}

function currentProduct(project: ProjectView): ComposerProduct {
  return {
    key: `project:${project.id}`,
    name: project.product.name || "Your product",
    imageUrl: project.references[0]?.url ?? project.product.images[0]?.url ?? null,
    product: project.product,
    references: project.references,
  };
}

function choiceFrom(brief: Brief): CreatorChoice | null {
  if (brief.creator.characterId) return { kind: "stock", id: brief.creator.characterId };
  if (brief.creator.personAssetId) return { kind: "person", assetId: brief.creator.personAssetId };
  return null;
}

function choiceFromRef(ref: BrandCreatorRef | null): CreatorChoice | null {
  if (ref?.id && stockCreator(ref.id)) return { kind: "stock", id: ref.id };
  if (ref?.personAssetId) return { kind: "person", assetId: ref.personAssetId };
  return null;
}

/* ── Your videos ──────────────────────────────────────────────────────── */

function VideoList({
  workspaceId,
  onNew,
  onOpen,
  onRemoved,
}: {
  workspaceId: string;
  onNew: () => void;
  onOpen: (id: string) => void;
  onRemoved: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ProjectSummary | null>(null);

  const remove = async (p: ProjectSummary) => {
    try {
      await ugcApi.archiveProject(workspaceId, p.id);
      setProjects((list) => list?.filter((x) => x.id !== p.id) ?? null);
      onRemoved(p.id);
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't remove that video."));
    }
  };

  const load = useCallback(() => {
    setError(null);
    ugcApi
      .listProjects(workspaceId)
      .then(setProjects)
      .catch((e) => setError(errorMessage(e, "Couldn't load your videos.")));
  }, [workspaceId]);
  useEffect(() => load(), [load]);

  if (error)
    return (
      <ErrorState size="sm" title="Couldn't load your videos" description={error} onRetry={load} />
    );
  if (projects === null)
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="aspect-[9/16] rounded-[var(--ds-radius-tile)]" />
        ))}
      </div>
    );

  return (
    <motion.ul
      initial={reduce ? false : "hidden"}
      animate="show"
      variants={listVariants}
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
    >
      <motion.li variants={reduce ? undefined : itemVariants}>
        <button
          type="button"
          onClick={onNew}
          className="group flex aspect-[9/16] w-full flex-col items-center justify-center gap-3 rounded-[var(--ds-radius-tile)] border-2 border-dashed border-[var(--ds-tile-border)] text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary-ink transition-transform">
            <Plus className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-medium">New video</span>
        </button>
      </motion.li>
      {projects.map((p) => (
        <motion.li key={p.id} variants={reduce ? undefined : itemVariants}>
          <AdCard project={p} onOpen={() => onOpen(p.id)} onArchive={() => setRemoving(p)} />
        </motion.li>
      ))}
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this video from the list?</AlertDialogTitle>
            <AlertDialogDescription>A finished video stays in your Library.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => removing && void remove(removing)}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.ul>
  );
}

/** A vertical ad card: the video plays on hover, like a feed. */
function AdCard({
  project: p,
  onOpen,
  onArchive,
}: {
  project: ProjectSummary;
  onOpen: () => void;
  onArchive: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  return (
    <div
      className="group relative"
      onMouseEnter={() => void videoRef.current?.play().catch(() => undefined)}
      onMouseLeave={() => {
        const v = videoRef.current;
        if (v) {
          v.pause();
          v.currentTime = 0;
        }
      }}
    >
      <div className="relative aspect-[9/16] overflow-hidden rounded-[var(--ds-radius-tile)] bg-neutral-900 ring-1 ring-[var(--ds-tile-border)] transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1">
        {p.latestRender?.videoUrl ? (
          <video
            ref={videoRef}
            src={p.latestRender.videoUrl}
            muted
            loop
            playsInline
            preload="metadata"
            className="size-full! object-cover"
          />
        ) : p.thumbnailUrl ? (
          <img
            src={p.thumbnailUrl}
            alt=""
            className="size-full! object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="absolute inset-x-4 bottom-0 top-10">
            <CreatorSilhouette />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <div className="absolute left-2.5 top-2.5">
          {p.latestRender ? (
            <RenderStatusChip status={p.latestRender.status} />
          ) : (
            <span className="inline-flex h-5 items-center rounded-full bg-black/55 px-2 text-[11px] font-medium text-white backdrop-blur">
              Draft
            </span>
          )}
        </div>
        <div className="absolute inset-x-3 bottom-3 text-white">
          <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{p.title}</p>
          <p className="mt-0.5 text-[11px] text-white/65">
            {new Date(p.updatedAt).toLocaleDateString()}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="absolute inset-0 rounded-[var(--ds-radius-tile)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        aria-label={`Open ${p.title}`}
      />
      <button
        type="button"
        aria-label={`Remove ${p.title}`}
        onClick={onArchive}
        className="absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition hover:bg-black/80 focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100 pointer-coarse:size-10 pointer-coarse:opacity-100"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** The brand's hook style from Inspo → Video look, when it's a known preset. */
function brandHookPreset(id: string | undefined): HookTextPresetId | null {
  return (HOOK_TEXT_PRESET_IDS as readonly string[]).includes(id ?? "")
    ? (id as HookTextPresetId)
    : null;
}
