"use client";

// Audience — everything a person sees, drawn from one view object and a set of
// handlers. It holds no data of its own, so the real panel and the dev-only
// lab page render exactly the same screen.
//
// Laid out like every brain (BrainStage): a hero with the big figures and the
// audience mix, then one big card per group (a face, its share, one line per
// kind of truth), then how close the scores were.
import { useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  ChevronDown,
  Flame,
  Heart,
  MessageCircle,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Target,
  Trash2,
  Users,
  X,
  Zap,
} from "@/components/icons";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dsGhostBtn, dsIconBtn, dsPrimaryBtn } from "@/components/app/surface/buttons";
import { GroupLabel, Tile } from "@/components/app/surface/SurfaceLayout";
import { BrainEmpty, BrainHero, BrainLabel, BrainStage } from "@/components/app/brain/BrainStage";
import {
  MAX_TRAITS,
  MAX_TWINS,
  TRAIT_KINDS,
  type AccuracyView,
  type AudienceView,
  type PredictionView,
  type TraitKind,
  type TwinInput,
  type TwinView,
} from "@/lib/audience/contracts";
import { KIND_LABEL } from "@/lib/audience/twins";
import { duration, ease } from "@/lib/motion";
import { PLATFORMS, type PlatformId } from "@/lib/social-platforms";
import { PredictionDetail, RunProgress, runIsActive, ScoreChip, SourceTag } from "./audience-ui";

export type AudienceHandlers = {
  build: () => void;
  saveGroup: (id: string | null, group: TwinInput) => void;
  removeGroup: (id: string) => void;
  cancelBuild: (runId: string) => void;
  openBrandDna: () => void;
  busy: boolean;
};

const rise = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: duration.medium, ease: ease.standard, delay: Math.min(i, 6) * 0.05 },
});

/** One colour per group, in the order they are listed. */
const GROUP_COLORS = ["#0756E7", "#7C5CFF", "#00A37A", "#FE7032", "#E8457A", "#0E9FB5"];
const colorAt = (i: number) => GROUP_COLORS[i % GROUP_COLORS.length];

const KIND_ICON: Record<TraitKind, typeof Target> = {
  goal: Target,
  pain: Flame,
  objection: Shield,
  trigger: Zap,
  channel: Radio,
  language: MessageCircle,
  pattern: Heart,
};

const platformLabel = (platform: string) => PLATFORMS[platform as PlatformId]?.label ?? platform;

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86_400)} d ago`;
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function AudienceScreen({
  view,
  handlers,
}: {
  view: AudienceView;
  handlers: AudienceHandlers;
}) {
  // "new" opens an empty editor; a group id opens that group's.
  const [editing, setEditing] = useState<string | null>(null);
  const building = runIsActive(view.building) ? view.building : null;
  const failed = view.building?.status === "failed" ? view.building : null;
  const canAdd = view.canEdit && view.twins.length < MAX_TWINS;
  const count = view.twins.length;
  const known = count
    ? Math.round(view.twins.reduce((sum, t) => sum + t.known, 0) / count)
    : null;
  const gap =
    view.accuracy.averageGap !== null && view.accuracy.compared > 0
      ? view.accuracy.averageGap
      : null;

  return (
    <MotionConfig reducedMotion="user">
      <BrainStage>
        <BrainHero
          brain="audience"
          busy={!!building}
          title="Your audience"
          line={
            count
              ? `Mellox writes and checks every post for these ${count === 1 ? "people" : `${count} groups`}.`
              : "Tell Mellox who you're talking to."
          }
          action={
            view.canEdit && view.canBuild && !building ? (
              <button
                type="button"
                disabled={handlers.busy}
                onClick={handlers.build}
                className={cn(
                  count ? dsGhostBtn : cn(dsPrimaryBtn, "studio-cta"),
                  "h-10 px-5 text-[13.5px]",
                )}
              >
                <RefreshCw className="h-4 w-4" />
                {count ? "Refresh" : "Build my audience"}
              </button>
            ) : undefined
          }
          figures={[
            { label: "Groups", value: count, icon: Users },
            { label: "Known, not guessed", value: known === null ? "–" : `${known}%`, icon: Shield },
            { label: "Posts measured", value: view.accuracy.measured, icon: BarChart3 },
            { label: "Score gap", value: gap === null ? "–" : `±${gap}`, icon: Target },
          ]}
        >
          {building ? (
            <RunProgress
              run={building}
              onCancel={view.canEdit ? () => handlers.cancelBuild(building.id) : undefined}
            />
          ) : failed ? (
            <p className="text-[12.5px] text-destructive">{failed.error}</p>
          ) : count > 1 ? (
            <AudienceMix twins={view.twins} />
          ) : null}
        </BrainHero>

        {!count && !building && editing !== "new" && (
          <BrainEmpty
            brain="audience"
            title="No groups yet"
            line={
              view.canBuild
                ? "Build them from your Brand DNA in one click, or add one yourself."
                : "Add your customers in Brand DNA, or add a group here."
            }
          >
            {view.canEdit && view.canBuild && (
              <button
                type="button"
                disabled={handlers.busy}
                onClick={handlers.build}
                className={cn(dsPrimaryBtn, "studio-cta h-10 px-5 text-[13.5px]")}
              >
                <RefreshCw className="h-4 w-4" />
                Build from Brand DNA
              </button>
            )}
            {view.canEdit && (
              <button
                type="button"
                onClick={() => setEditing("new")}
                className={cn(dsGhostBtn, "h-10 px-5 text-[13.5px]")}
              >
                <Plus className="h-4 w-4" />
                Add a group
              </button>
            )}
            {!view.canBuild && (
              <button
                type="button"
                onClick={handlers.openBrandDna}
                className={cn(dsGhostBtn, "h-10 px-5 text-[13.5px]")}
              >
                Open Brand DNA
              </button>
            )}
          </BrainEmpty>
        )}

        {(count > 0 || editing === "new") && (
          <>
            <BrainLabel>Groups</BrainLabel>
            <ul className="grid gap-3 @3xl:grid-cols-2 @6xl:grid-cols-3">
              {editing === "new" && (
                <li className="@3xl:col-span-2 @6xl:col-span-3">
                  <GroupEditor
                    busy={handlers.busy}
                    onCancel={() => setEditing(null)}
                    onSave={(group) => {
                      handlers.saveGroup(null, group);
                      setEditing(null);
                    }}
                  />
                </li>
              )}
              {view.twins.map((twin, i) =>
                editing === twin.id ? (
                  <li key={twin.id} className="@3xl:col-span-2 @6xl:col-span-3">
                    <GroupEditor
                      twin={twin}
                      busy={handlers.busy}
                      onCancel={() => setEditing(null)}
                      onSave={(group) => {
                        handlers.saveGroup(twin.id, group);
                        setEditing(null);
                      }}
                    />
                  </li>
                ) : (
                  <motion.li key={twin.id} {...rise(i)} className="min-w-0">
                    <GroupCard
                      twin={twin}
                      color={colorAt(i)}
                      canEdit={view.canEdit}
                      busy={handlers.busy}
                      onEdit={() => setEditing(twin.id)}
                      onRemove={() => handlers.removeGroup(twin.id)}
                    />
                  </motion.li>
                ),
              )}
              {canAdd && editing !== "new" && count > 0 && (
                <motion.li {...rise(count)} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setEditing("new")}
                    className="flex h-full min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-[var(--ds-radius-tile,20px)] border border-dashed border-border/80 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--ds-well-bg)]">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span className="text-[14px] font-semibold">Add a group</span>
                  </button>
                </motion.li>
              )}
            </ul>
          </>
        )}

        {view.overall && view.overall.traits.length > 0 && (
          <>
            <BrainLabel>What your results show</BrainLabel>
            <div className="flex flex-wrap gap-2">
              {view.overall.traits.map((trait) => {
                const Icon = KIND_ICON[trait.kind];
                return (
                  <span
                    key={trait.id}
                    className="ds-card inline-flex max-w-full items-center gap-2 rounded-full py-2 pl-2 pr-3.5 text-[13px]"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-success/12 text-success">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 truncate">{trait.text}</span>
                  </span>
                );
              })}
            </div>
          </>
        )}

        <div className="mt-2 grid gap-x-3 @4xl:grid-cols-2">
          <div className="min-w-0">
            <BrainLabel>How close the scores were</BrainLabel>
            <AccuracyCard accuracy={view.accuracy} />
          </div>
          <div className="min-w-0">
            <Recent recent={view.recent} />
          </div>
        </div>
      </BrainStage>
    </MotionConfig>
  );
}

/* ───────────────────────── the mix ───────────────────────── */

/** Who the audience is, as one bar: each group's share in its own colour. */
function AudienceMix({ twins }: { twins: TwinView[] }) {
  const total = twins.reduce((sum, t) => sum + Math.max(1, t.weight), 0);
  return (
    <div>
      <div
        className="flex h-3 gap-1 overflow-hidden rounded-full"
        role="img"
        aria-label={twins.map((t) => `${t.name} ${t.weight}%`).join(", ")}
      >
        {twins.map((twin, i) => (
          <motion.span
            key={twin.id}
            className="h-full rounded-full"
            style={{ background: colorAt(i) }}
            initial={{ width: 0 }}
            animate={{ width: `${(Math.max(1, twin.weight) / total) * 100}%` }}
            transition={{ duration: 0.8, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
        {twins.map((twin, i) => (
          <li key={twin.id} className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorAt(i) }} />
            <span className="max-w-[180px] truncate font-medium">{twin.name}</span>
            <span className="tabular-nums text-muted-foreground">{twin.weight}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A group's share of the audience, as a ring. */
function ShareRing({ value, color }: { value: number; color: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative h-14 w-14 shrink-0" role="img" aria-label={`About ${v}% of your audience`}>
      <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" strokeWidth="5" className="stroke-[var(--ds-well-bg)]" />
        <motion.circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          stroke={color}
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v / 100) }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[13px] font-bold tabular-nums">
        {v}%
      </span>
    </div>
  );
}

/* ───────────────────────── a group ───────────────────────── */

function GroupCard({
  twin,
  color,
  canEdit,
  busy,
  onEdit,
  onRemove,
}: {
  twin: TwinView;
  color: string;
  canEdit: boolean;
  busy: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [open, setOpen] = useState(false);
  const kinds = TRAIT_KINDS.filter((kind) => twin.traits.some((t) => t.kind === kind));
  const shown = open ? kinds : kinds.slice(0, 4);
  const guesses = twin.traits.filter((t) => t.source === "assumed").length;
  return (
    <article className="ds-card group/card flex h-full min-w-0 flex-col p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[15px] font-bold text-white"
          style={{ background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 70%, #000))` }}
        >
          {initials(twin.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold leading-tight">{twin.name}</p>
          {twin.segment && (
            <p className="mt-0.5 line-clamp-1 text-[12.5px] text-muted-foreground">
              {twin.segment}
            </p>
          )}
        </div>
        <ShareRing value={twin.weight} color={color} />
      </div>

      {twin.summary && (
        <p className="mt-3 line-clamp-2 text-[13.5px] leading-snug text-foreground/85">
          {twin.summary}
        </p>
      )}

      {shown.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {shown.map((kind) => {
            const Icon = KIND_ICON[kind];
            const lines = twin.traits.filter((t) => t.kind === kind);
            return (
              <li key={kind} className="flex min-w-0 items-start gap-2.5">
                <span
                  className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                  style={{ background: `color-mix(in srgb, ${color} 11%, transparent)`, color }}
                  title={KIND_LABEL[kind]}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {KIND_LABEL[kind]}
                  </p>
                  {(open ? lines : lines.slice(0, 1)).map((trait) => (
                    <p
                      key={trait.id}
                      className={cn(
                        "text-[13px] leading-snug",
                        !open && "line-clamp-1",
                        trait.source === "assumed" && "text-foreground/70",
                      )}
                    >
                      {trait.text}
                      {open && (
                        <span className="ml-1.5 inline-block align-middle">
                          <SourceTag source={trait.source} />
                        </span>
                      )}
                    </p>
                  ))}
                </div>
                {!open && lines.length > 1 && (
                  <span className="mt-1 shrink-0 rounded-full bg-[var(--ds-well-bg)] px-1.5 text-[11px] font-semibold tabular-nums leading-5 text-muted-foreground">
                    +{lines.length - 1}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-auto pt-4">
        <div className="flex items-center gap-2 border-t border-border/50 pt-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div
              className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--ds-well-bg)]"
              role="img"
              aria-label={`${twin.known}% known`}
            >
              <span
                className="block h-full rounded-full"
                style={{ width: `${twin.known}%`, background: color }}
              />
            </div>
            <span className="truncate text-[12px] text-muted-foreground">
              {twin.known}% known
              {guesses > 0 && ` · ${guesses} ${guesses === 1 ? "guess" : "guesses"}`}
            </span>
          </div>
          {kinds.length > 0 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className={cn(dsIconBtn, "h-8 w-8")}
              aria-label={open ? "Show less" : "Show everything"}
              title={open ? "Show less" : "Show everything"}
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            </button>
          )}
          {canEdit && (
            <>
              <button
                type="button"
                onClick={onEdit}
                className={cn(dsIconBtn, "h-8 w-8")}
                aria-label={`Edit ${twin.name}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className={cn(dsIconBtn, "h-8 w-8")}
                aria-label={`Remove ${twin.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
        {confirming && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--ds-radius-control)] bg-[var(--ds-well-bg)] px-3 py-2">
            <p className="text-[12.5px]">Remove this group?</p>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className={cn(dsGhostBtn, "h-8 px-3 text-[12.5px]")}
              >
                Keep
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirming(false);
                  onRemove();
                }}
                className={cn(dsGhostBtn, "h-8 px-3 text-[12.5px] text-destructive")}
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

type Row = { id?: string; kind: TraitKind; text: string };

function GroupEditor({
  twin,
  busy,
  onSave,
  onCancel,
}: {
  twin?: TwinView;
  busy: boolean;
  onSave: (group: TwinInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(twin?.name ?? "");
  const [segment, setSegment] = useState(twin?.segment ?? "");
  const [summary, setSummary] = useState(twin?.summary ?? "");
  const [weight, setWeight] = useState(twin?.weight ?? 50);
  const [rows, setRows] = useState<Row[]>(
    // What was measured from real posts is not edited by hand.
    twin?.traits
      .filter((t) => t.source !== "measured")
      .map((t) => ({ id: t.id, kind: t.kind, text: t.text })) ?? [
      { kind: "goal", text: "" },
      { kind: "pain", text: "" },
    ],
  );
  const set = (i: number, patch: Partial<Row>) =>
    setRows((list) => list.map((row, at) => (at === i ? { ...row, ...patch } : row)));
  const valid = name.trim().length > 0;
  const field = "h-10 rounded-[var(--ds-radius-control)] text-[13.5px]";

  return (
    <Tile className="ds-card">
      <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
        <label className="block">
          <span className="ds-label mb-1 block">Name</span>
          <Input
            value={name}
            maxLength={80}
            autoFocus
            placeholder="Busy salon owners"
            onChange={(e) => setName(e.target.value)}
            className={field}
          />
        </label>
        <label className="block">
          <span className="ds-label mb-1 block">Share of audience</span>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={100}
              value={weight}
              onChange={(e) => setWeight(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
              className={field}
            />
            <span className="text-[13px] text-muted-foreground">%</span>
          </div>
        </label>
      </div>
      <label className="mt-3 block">
        <span className="ds-label mb-1 block">Who they are</span>
        <Input
          value={segment}
          maxLength={120}
          placeholder="Owner of a small salon, does the marketing herself"
          onChange={(e) => setSegment(e.target.value)}
          className={field}
        />
      </label>
      <label className="mt-3 block">
        <span className="ds-label mb-1 block">In a sentence or two</span>
        <Textarea
          value={summary}
          maxLength={600}
          rows={2}
          onChange={(e) => setSummary(e.target.value)}
          className="rounded-[var(--ds-radius-control)] text-[13.5px]"
        />
      </label>

      <p className="ds-label mb-1.5 mt-4">What's true about them</p>
      <ul className="space-y-1.5">
        {rows.map((row, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <select
              value={row.kind}
              aria-label="What kind of statement"
              onChange={(e) => set(i, { kind: e.target.value as TraitKind })}
              className="h-10 w-[150px] shrink-0 rounded-[var(--ds-radius-control)] border border-input bg-background px-2 text-[12.5px]"
            >
              {TRAIT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABEL[kind]}
                </option>
              ))}
            </select>
            <Input
              value={row.text}
              maxLength={280}
              aria-label={KIND_LABEL[row.kind]}
              onChange={(e) => set(i, { text: e.target.value })}
              className={cn(field, "min-w-0 flex-1")}
            />
            <button
              type="button"
              onClick={() => setRows((list) => list.filter((_, at) => at !== i))}
              className={dsIconBtn}
              aria-label="Remove this line"
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      {rows.length < MAX_TRAITS && (
        <button
          type="button"
          onClick={() => setRows((list) => [...list, { kind: "goal", text: "" }])}
          className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
          Add a line
        </button>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={cn(dsGhostBtn, "h-9 px-4 text-[13px]")}>
          Cancel
        </button>
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() =>
            onSave({
              name: name.trim(),
              segment: segment.trim(),
              summary: summary.trim(),
              weight,
              traits: rows
                .map((row) => ({ ...row, text: row.text.trim() }))
                .filter((row) => row.text.length > 0),
            })
          }
          className={cn(dsPrimaryBtn, "h-9 px-5 text-[13px]")}
        >
          Save
        </button>
      </div>
    </Tile>
  );
}


/* ───────────────────────── predicted vs real ───────────────────────── */

/** Predicted against real, with its own heading (Analytics uses this). */
export function Accuracy({ accuracy }: { accuracy: AccuracyView }) {
  return (
    <>
      <GroupLabel>How close the scores were</GroupLabel>
      <AccuracyCard accuracy={accuracy} />
    </>
  );
}

function AccuracyCard({ accuracy }: { accuracy: AccuracyView }) {
  const gap =
    accuracy.averageGap !== null && accuracy.compared > 0 ? accuracy.averageGap : null;
  return (
    <Tile className="ds-card">
      {accuracy.measured === 0 ? (
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--ds-well-bg)] text-muted-foreground">
            <BarChart3 className="h-5 w-5" />
          </span>
          <p className="text-[13.5px] text-muted-foreground">
            Real results show here a week after a scored post goes out.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[var(--ds-well-bg)] px-4 py-3">
              <p className="text-[26px] font-semibold leading-none tabular-nums">
                {accuracy.measured}
              </p>
              <p className="mt-1.5 text-[12px] text-muted-foreground">Posts measured</p>
            </div>
            <div className="rounded-2xl bg-[var(--ds-well-bg)] px-4 py-3">
              <p className="text-[26px] font-semibold leading-none tabular-nums">
                {gap === null ? "–" : `±${gap}`}
              </p>
              <p className="mt-1.5 text-[12px] text-muted-foreground">
                {gap === null ? "Too few to compare" : "Points off, on average"}
              </p>
            </div>
          </div>
          {accuracy.learned.length > 0 && (
            <ul className="mt-3 space-y-1">
              {accuracy.learned.map((line) => (
                <li key={line} className="text-[12.5px] text-muted-foreground">
                  {line}
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-2 divide-y divide-border/50">
            {accuracy.outcomes.map((outcome) => (
              <li key={outcome.id} className="flex items-center gap-2.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{outcome.title}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {[platformLabel(outcome.platform), `${outcome.views.toLocaleString()} views`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <ScoreChip overall={outcome.predicted} title="What Mellox expected" />
                <span aria-hidden className="text-[12px] text-muted-foreground">
                  →
                </span>
                {outcome.actual === null ? (
                  <span
                    className="inline-flex h-6 items-center rounded-full bg-[var(--ds-well-bg)] px-2 text-[11.5px] text-muted-foreground"
                    title="Needs more of your posts to compare with"
                  >
                    Soon
                  </span>
                ) : (
                  <ScoreChip
                    overall={outcome.actual}
                    title="Where this post landed among your own posts"
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Tile>
  );
}

function Recent({ recent }: { recent: PredictionView[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!recent.length) return null;
  return (
    <>
      <BrainLabel>Recently checked</BrainLabel>
      <Tile className="ds-card !py-1.5">
        <ul className="divide-y divide-border/50">
          {recent.map((prediction) => {
            const expanded = open === prediction.id;
            return (
              <li key={prediction.id} className="py-2.5">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : prediction.id)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{prediction.title}</p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {[platformLabel(prediction.platform), timeAgo(prediction.createdAt)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <ScoreChip overall={prediction.overall} />
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                      expanded && "rotate-180",
                    )}
                  />
                </button>
                {expanded && (
                  <div className="mt-3 pb-1">
                    <PredictionDetail prediction={prediction} compact />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Tile>
    </>
  );
}
