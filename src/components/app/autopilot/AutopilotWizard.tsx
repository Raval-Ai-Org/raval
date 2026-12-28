"use client";

// Setting Autopilot up, one step at a time (Holo style, like Studio's steps):
// Goal → Channels → Rhythm → Approval → Ready. Mellox proposes every answer
// from Brand DNA, so a person can press Next five times and be done; each
// step is big pictures and one question. "Fine-tune" on the last step opens
// the same setting rows the Settings page uses.
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePhoneStyle } from "@/lib/mobile/native";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Megaphone,
  Palette,
} from "@/components/icons";
import { MoxFace, type MoxMood } from "@/components/brand/mox/MoxFace";
import { Skeleton } from "@/components/ui/skeleton";
import { BackPill, StepPills } from "@/components/app/surface/MoxParts";
import { FormatArt, type FormatArtKind } from "@/components/studio/FormatArt";
import { PlatformLogoGrid } from "@/components/studio/studio-ui";
import {
  AUTOPILOT_GOALS,
  AUTOPILOT_TYPES,
  MODE_INFO,
  type AutopilotGoal,
  type AutopilotMode,
  type AutopilotType,
  type ProgramSettings,
  type ReadinessItem,
} from "@/lib/autopilot/contracts";
import { PLAN_GOALS } from "@/lib/calendar/planner";
import { PLATFORM_ORDER, PLATFORMS, type PlatformId } from "@/lib/social-platforms";
import { STUDIO_FORMATS } from "@/lib/studio/formats";
import { SettingRows, settingsValid, weeklyEstimate, type SuggestionState } from "./AutopilotSetup";
import { SwitchRow } from "./autopilot-ui";
import { Readiness } from "./Readiness";

const EASE = [0.22, 1, 0.36, 1] as const;

const STEPS = [
  { id: "goal", label: "Goal" },
  { id: "channels", label: "Channels" },
  { id: "rhythm", label: "Rhythm" },
  { id: "approval", label: "Approval" },
  { id: "ready", label: "Ready" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const SAY: Record<StepId, { mood: MoxMood; line: string; bold: string }> = {
  goal: { mood: "happy", line: "What should I", bold: "work towards?" },
  channels: { mood: "excited", line: "Where should I", bold: "post?" },
  rhythm: { mood: "thinking", line: "How often, and", bold: "what kind of posts?" },
  approval: { mood: "happy", line: "Who says", bold: "yes before it goes out?" },
  ready: { mood: "excited", line: "All set.", bold: "Here's the plan." },
};

/** What each goal looks like in real life, shown on its card. */
const GOAL_LOOK: Record<AutopilotGoal, { photo: string; line: string; at?: string }> = {
  awareness: { photo: "sidewalk-quiz", line: "Get seen by new people", at: "50% 25%" },
  leads: { photo: "ask-the-pro", line: "Enquiries and sign-ups", at: "50% 24%" },
  sales: { photo: "pack-order", line: "Turn followers into buyers", at: "50% 8%" },
  engagement: { photo: "hot-take", line: "Keep people talking", at: "50% 38%" },
  trust: { photo: "founder-story", line: "Show you're the real deal", at: "50% 25%" },
  launch: { photo: "podcast-clip", line: "Make noise about something new", at: "50% 25%" },
};

const PACES = [
  { id: "three", label: "3 a week", line: "Steady", postsPerWeek: 3, weekdays: [1, 3, 5] },
  { id: "weekdays", label: "Weekdays", line: "Busy", postsPerWeek: 5, weekdays: [1, 2, 3, 4, 5] },
  {
    id: "daily",
    label: "Every day",
    line: "All in",
    postsPerWeek: 7,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
  },
] as const;

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

const TYPE_ART: Record<AutopilotType, FormatArtKind> = {
  social: "text",
  image: "post",
  carousel: "carousel",
  video: "product",
  article: "article",
};

/** Who does each stage, so the three choices can be compared at a glance. */
const MODE_FLOW: Record<AutopilotMode, readonly ["Mox" | "You", "Mox" | "You"]> = {
  full: ["Mox", "Mox"],
  autopilot: ["Mox", "You"],
  assist: ["You", "You"],
};

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** A big selectable card: the building block of every step. */
function Choice({
  on,
  onClick,
  disabled,
  children,
  className,
  role = "radio",
  label,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
  role?: "radio" | "checkbox";
  label?: string;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "ap-choice group/choice relative flex min-w-0 flex-col items-start rounded-[var(--ds-radius-tile)] border p-4 text-left transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
        on
          ? "border-foreground bg-[var(--ds-card-bg)] ring-1 ring-foreground"
          : "border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] shadow-[var(--ds-card-shadow)] hover:shadow-[var(--ds-card-shadow-hover)]",
        className,
      )}
      data-on={on ? "" : undefined}
    >
      {children}
      <span
        aria-hidden
        className={cn(
          "absolute right-3 top-3 grid size-5 place-items-center rounded-full transition-all",
          on
            ? "scale-100 bg-foreground text-background ring-2 ring-[var(--ds-card-bg)]"
            : "scale-90 text-transparent opacity-0",
        )}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
    </button>
  );
}

/** The phone app's answer: small, like a reply in a chat, with its tick always in sight. */
function PhoneAnswer({
  on,
  onClick,
  label,
  line,
  role = "radio",
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  line?: string;
  role?: "radio" | "checkbox";
}) {
  const many = role === "checkbox";
  return (
    <button
      type="button"
      role={role}
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex items-center text-left transition-colors",
        many ? "min-h-11 gap-2 rounded-full px-4" : "min-h-14 w-full gap-3 rounded-2xl px-4 py-2",
        on ? "bg-foreground text-background" : "bg-[var(--app-chip)] text-foreground",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-5">{label}</span>
        {line ? (
          <span
            className={cn(
              "block truncate text-[13px] leading-[18px]",
              on ? "text-background/70" : "text-muted-foreground",
            )}
          >
            {line}
          </span>
        ) : null}
      </span>
      {many && !on ? null : (
        <span
          aria-hidden
          className={cn(
            "grid shrink-0 place-items-center rounded-full",
            many ? "size-4" : "size-5",
            on ? "bg-background text-foreground" : "border border-foreground/25 text-transparent",
          )}
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

function StepHead({ step }: { step: StepId }) {
  const say = SAY[step];
  return (
    <div className="flex items-center gap-3">
      <span className="shrink-0">
        <MoxFace mood={say.mood} size={48} track />
      </span>
      <h3 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">
        {say.line} {say.bold}
      </h3>
    </div>
  );
}

/* ───────────────────────── steps ───────────────────────── */

function GoalStep({
  s,
  set,
}: {
  s: ProgramSettings;
  set: (patch: Partial<ProgramSettings>) => void;
}) {
  const phone = usePhoneStyle();
  const [note, setNote] = useState(Boolean(s.goalNote));
  return (
    <>
      <div
        role="radiogroup"
        aria-label="Goal"
        className={phone ? "grid gap-2" : "grid grid-cols-2 gap-2.5 sm:grid-cols-3"}
      >
        {AUTOPILOT_GOALS.map((id) => {
          const look = GOAL_LOOK[id];
          const label = PLAN_GOALS.find((g) => g.id === id)?.label ?? id;
          if (phone)
            return (
              <PhoneAnswer
                key={id}
                on={s.goal === id}
                onClick={() => set({ goal: id })}
                label={label}
                line={look.line}
              />
            );
          return (
            <Choice
              key={id}
              on={s.goal === id}
              onClick={() => set({ goal: id })}
              label={label}
              className="overflow-hidden !p-0"
            >
              <img
                src={`/ugc-formats/${look.photo}.jpg`}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-[120px] w-full object-cover sm:h-[148px]"
                style={{ objectPosition: look.at }}
              />
              <span className="px-3.5 py-3.5 text-[15px] font-semibold leading-tight tracking-[-0.01em]">
                {label}
              </span>
            </Choice>
          );
        })}
      </div>
      {note ? (
        <textarea
          autoFocus
          value={s.goalNote}
          onChange={(e) => set({ goalNote: e.target.value.slice(0, 600) })}
          rows={2}
          aria-label="Anything Mox should know"
          placeholder="e.g. We open a second shop on the 20th"
          className="ds-well mt-3 w-full resize-none rounded-[14px] border-0 px-4 py-3 text-[14px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
        />
      ) : (
        <button
          type="button"
          onClick={() => setNote(true)}
          className="mt-3 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground"
        >
          + Anything Mox should know?
        </button>
      )}
    </>
  );
}

function ChannelsStep({
  s,
  set,
  connected,
  onOpen,
}: {
  s: ProgramSettings;
  set: (patch: Partial<ProgramSettings>) => void;
  connected: PlatformId[];
  onOpen: (target: ReadinessItem["id"]) => void;
}) {
  const phone = usePhoneStyle();
  const unlinked = s.platforms.filter((p) => !connected.includes(p));
  return (
    <>
      <PlatformLogoGrid
        platforms={PLATFORM_ORDER}
        size={56}
        isSelected={(id) => s.platforms.includes(id)}
        onToggle={(id) => set({ platforms: toggle(s.platforms, id).slice(0, 5) })}
        note={(id) =>
          phone ? PLATFORMS[id].label : connected.includes(id) ? null : "not connected"
        }
      />
      {unlinked.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex flex-wrap items-center gap-3 rounded-[14px] bg-[var(--mox-yellow)]/25 px-4 py-3"
        >
          <p className="min-w-0 flex-1 text-[12.5px] leading-snug">
            <b>{unlinked.map((p) => PLATFORMS[p].label).join(" and ")}</b> isn&apos;t connected yet.
            Its posts wait until it is.
          </p>
          <button
            type="button"
            onClick={() => onOpen("accounts")}
            className="inline-flex h-8 items-center rounded-full bg-foreground px-3.5 text-[12px] font-bold text-background"
          >
            Connect
          </button>
        </motion.div>
      )}
      <div className="mt-4 rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-4 shadow-[var(--ds-card-shadow)]">
        <SwitchRow
          on={s.stories.enabled}
          onChange={(on) => set({ stories: { ...s.stories, enabled: on } })}
          label="Daily Stories too"
          detail="Made the day before, so you can check them."
        />
      </div>
    </>
  );
}

function RhythmStep({
  s,
  set,
}: {
  s: ProgramSettings;
  set: (patch: Partial<ProgramSettings>) => void;
}) {
  const phone = usePhoneStyle();
  const reduce = useReducedMotion();
  return (
    <>
      <div
        role="radiogroup"
        aria-label="How often"
        className={phone ? "grid gap-2" : "grid grid-cols-3 gap-2.5"}
      >
        {PACES.map((p) => {
          const on =
            s.postsPerWeek === p.postsPerWeek &&
            p.weekdays.every((d) => s.weekdays.includes(d)) &&
            s.weekdays.length === p.weekdays.length;
          if (phone)
            return (
              <PhoneAnswer
                key={p.id}
                on={on}
                onClick={() => set({ postsPerWeek: p.postsPerWeek, weekdays: [...p.weekdays] })}
                label={p.label}
                line={p.line}
              />
            );
          return (
            <Choice
              key={p.id}
              on={on}
              label={p.label}
              onClick={() => set({ postsPerWeek: p.postsPerWeek, weekdays: [...p.weekdays] })}
            >
              <span className="flex gap-[5px]" aria-hidden>
                {DAY_LETTERS.map((d, i) => (
                  <motion.span
                    key={i}
                    initial={reduce ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.04 * i, type: "spring", stiffness: 420 }}
                    className={cn(
                      "grid size-[18px] place-items-center rounded-full text-[8.5px] font-bold sm:size-5",
                      (p.weekdays as readonly number[]).includes(i)
                        ? "bg-foreground text-background"
                        : "bg-[var(--ds-well-bg)] text-muted-foreground",
                    )}
                  >
                    {d}
                  </motion.span>
                ))}
              </span>
              <span className="mt-3 text-[15px] font-bold leading-tight">{p.label}</span>
              <span className="mt-0.5 text-[12px] text-muted-foreground">{p.line}</span>
            </Choice>
          );
        })}
      </div>

      <p className="ds-label mb-2.5 mt-6">What Mox makes</p>
      <div
        role="group"
        aria-label="What Mox makes"
        className={phone ? "flex flex-wrap gap-2" : "grid grid-cols-3 gap-2.5 sm:grid-cols-5"}
      >
        {AUTOPILOT_TYPES.map((t) => {
          const on = s.contentTypes.includes(t);
          const pick = () => {
            const next = toggle(s.contentTypes, t);
            set({
              contentTypes: next,
              videoCapPerWeek: next.includes("video") ? Math.max(1, s.videoCapPerWeek) : 0,
            });
          };
          if (phone)
            return (
              <PhoneAnswer
                key={t}
                role="checkbox"
                on={on}
                onClick={pick}
                label={STUDIO_FORMATS[t].label}
              />
            );
          return (
            <Choice
              key={t}
              role="checkbox"
              on={on}
              label={STUDIO_FORMATS[t].label}
              onClick={pick}
              className="p-2 text-left"
            >
              <FormatArt
                size="lg"
                kind={TYPE_ART[t]}
                className="aspect-[4/5] w-full rounded-[10px]"
              />
              <span className="mt-2 w-full truncate px-1 pb-0.5 text-[12.5px] font-semibold">
                {STUDIO_FORMATS[t].label}
              </span>
            </Choice>
          );
        })}
      </div>
    </>
  );
}

function ApprovalStep({
  s,
  set,
  fullAvailable,
  suggested,
}: {
  s: ProgramSettings;
  set: (patch: Partial<ProgramSettings>) => void;
  fullAvailable: boolean;
  suggested: AutopilotMode | undefined;
}) {
  const modes: AutopilotMode[] = ["autopilot", "full", "assist"];
  return (
    <div
      role="radiogroup"
      aria-label="Who approves"
      className="overflow-hidden rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)]"
    >
      {modes.map((mode) => {
        const locked = mode === "full" && !fullAvailable;
        const on = s.mode === mode;
        const [plan, posts] = MODE_FLOW[mode];
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={MODE_INFO[mode].label}
            disabled={locked}
            onClick={() => set({ mode })}
            className={cn(
              "flex w-full items-center gap-4 border-b border-[var(--ds-card-border)] px-4 py-5 text-left transition-colors last:border-b-0 sm:px-5",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
              on ? "bg-[var(--ds-well-bg)]" : "hover:bg-[var(--ds-well-bg)]/60",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                on
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/25 text-transparent",
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold leading-tight">
                {MODE_INFO[mode].label}
                {suggested === mode && (
                  <span className="text-[12px] font-medium text-success">Mox suggests</span>
                )}
              </span>
              <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">
                {locked ? "Not available for this workspace." : MODE_INFO[mode].detail}
              </span>
            </span>
            <span aria-hidden className="hidden shrink-0 gap-6 text-[13px] font-semibold sm:flex">
              {(
                [
                  ["Plan", plan],
                  ["Each post", posts],
                ] as const
              ).map(([stage, who]) => (
                <span key={stage} className="w-16">
                  <span className="block text-[11px] font-medium text-muted-foreground">
                    {stage}
                  </span>
                  {who}
                </span>
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Recap({
  label,
  onEdit,
  children,
}: {
  label: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Change ${label.toLowerCase()}`}
      className="group/recap flex min-w-0 flex-col items-start rounded-[14px] bg-[var(--ds-well-bg)] px-3.5 py-3 text-left transition-colors hover:bg-[var(--ds-card-bg)] hover:shadow-[var(--ds-card-shadow)]"
    >
      <span className="text-[11px] font-semibold text-muted-foreground">{label}</span>
      <span className="mt-1 flex min-h-6 w-full min-w-0 items-center gap-1.5 truncate text-[13.5px] font-bold">
        {children}
      </span>
    </button>
  );
}

const WORKS_WITH: { icon: ComponentType<{ className?: string }>; line: string }[] = [
  { icon: CalendarDays, line: "Your calendar" },
  { icon: Megaphone, line: "Your campaigns" },
  { icon: Palette, line: "Your look" },
  { icon: ImageIcon, line: "Your Library" },
];

function ReadyStep({
  s,
  setS,
  suggestion,
  connected,
  fullAvailable,
  readiness,
  onOpen,
  blogHost,
  goTo,
}: {
  s: ProgramSettings;
  setS: (next: ProgramSettings) => void;
  suggestion: NonNullable<SuggestionState["data"]>;
  connected: PlatformId[];
  fullAvailable: boolean;
  readiness: ReadinessItem[];
  onOpen: (target: ReadinessItem["id"]) => void;
  blogHost?: string | null;
  goTo: (step: StepId) => void;
}) {
  const [tune, setTune] = useState(false);
  const strategy = s.strategy ?? suggestion.strategy;
  const pace =
    PACES.find((p) => p.postsPerWeek === s.postsPerWeek)?.label ?? `${s.postsPerWeek} a week`;
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Recap label="Goal" onEdit={() => goTo("goal")}>
          <span className="truncate">
            {PLAN_GOALS.find((g) => g.id === s.goal)?.label ?? s.goal}
          </span>
        </Recap>
        <Recap label="Channels" onEdit={() => goTo("channels")}>
          {s.platforms.map((p) => {
            const Icon = PLATFORMS[p].icon;
            return <Icon key={p} className="size-4 shrink-0" />;
          })}
        </Recap>
        <Recap label="Rhythm" onEdit={() => goTo("rhythm")}>
          <span className="truncate">{pace}</span>
        </Recap>
        <Recap label="Approval" onEdit={() => goTo("approval")}>
          <span className="truncate">{MODE_INFO[s.mode].label}</span>
        </Recap>
      </div>

      {strategy?.summary && (
        <div className="mt-3 rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-4 shadow-[var(--ds-card-shadow)]">
          <div className="flex items-center justify-between gap-3">
            <p className="ds-label">Your strategy</p>
            <span className="text-[11px] text-muted-foreground">
              {suggestion.source === "model" ? "From your Brand DNA" : "A starting point"}
            </span>
          </div>
          <p className="mt-1.5 text-[14px] font-medium leading-relaxed">{strategy.summary}</p>
          {strategy.pillars.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {strategy.pillars.map((p) => (
                <li
                  key={p.title}
                  className="rounded-full bg-[var(--ds-well-bg)] px-3 py-1 text-[12px] font-semibold"
                >
                  {p.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Works with">
        {WORKS_WITH.map(({ icon: Icon, line }, i) => (
          <motion.li
            key={line}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.06, duration: 0.35, ease: EASE }}
            className="flex items-center gap-2 rounded-[16px] px-2 py-1.5 text-[11.5px] font-medium leading-tight text-muted-foreground"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--ds-well-bg)] text-foreground/75">
              <Icon className="size-3.5" />
            </span>
            {line}
          </motion.li>
        ))}
      </ul>

      {readiness.some((r) => !r.ok) && (
        <div className="mt-4">
          <p className="ds-label mb-2">Connect first</p>
          <Readiness items={readiness} onOpen={onOpen} />
        </div>
      )}

      <button
        type="button"
        aria-expanded={tune}
        onClick={() => setTune((v) => !v)}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground"
      >
        Fine-tune
        <ChevronDown className={cn("size-3.5 transition-transform", tune && "rotate-180")} />
      </button>
      {tune && (
        <div className="ds-enter mt-2">
          <SettingRows
            s={s}
            onChange={setS}
            connected={connected}
            fullAvailable={fullAvailable}
            blogHost={blogHost}
          />
        </div>
      )}
    </>
  );
}

/* ───────────────────────── the wizard ───────────────────────── */

export function AutopilotWizard({
  suggestion,
  connected,
  fullAvailable,
  busy,
  onStart,
  readiness,
  onOpen,
  blogHost,
}: {
  suggestion: SuggestionState;
  connected: PlatformId[];
  fullAvailable: boolean;
  busy: boolean;
  onStart: (settings: ProgramSettings) => void;
  readiness: ReadinessItem[];
  onOpen: (target: ReadinessItem["id"]) => void;
  blogHost?: string | null;
}) {
  const reduce = useReducedMotion();
  const [s, setS] = useState<ProgramSettings | null>(suggestion.data?.settings ?? null);
  const [step, setStep] = useState<StepId>("goal");
  const [dir, setDir] = useState(1);
  useEffect(() => {
    if (suggestion.data && !s) setS(suggestion.data.settings);
  }, [suggestion.data, s]);
  const estimate = useMemo(() => (s ? weeklyEstimate(s) : 0), [s]);

  const at = STEPS.findIndex((x) => x.id === step);
  const goTo = (next: StepId) => {
    setDir(STEPS.findIndex((x) => x.id === next) >= at ? 1 : -1);
    setStep(next);
  };

  if (!s || !suggestion.data) {
    return (
      <div className="mx-auto max-w-[720px] px-4 pb-10 pt-8" aria-busy={!suggestion.failed}>
        <div className="flex items-center gap-3">
          <span className="mox-float shrink-0">
            <MoxFace mood={suggestion.failed ? "sad" : "scanning"} size={52} />
          </span>
          <h3 className="text-[24px] font-bold leading-tight tracking-[-0.025em]">
            {suggestion.failed ? (
              "I couldn't read your brand just now."
            ) : (
              <>
                Reading your brand<span className="ds-grad-text">…</span>
              </>
            )}
          </h3>
        </div>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          {suggestion.failed
            ? "Try again in a moment."
            : "Mox suggests every answer, so setting up takes a minute."}
        </p>
        {suggestion.failed && suggestion.retry && (
          <button
            type="button"
            onClick={suggestion.retry}
            className="studio-cta mt-4 inline-flex h-10 items-center rounded-full px-5 text-[13.5px] font-bold"
          >
            Try again
          </button>
        )}
        {!suggestion.failed && (
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-[120px] rounded-[var(--ds-radius-tile)]" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const set = (patch: Partial<ProgramSettings>) => setS({ ...s, ...patch });
  const stepOk =
    step === "channels"
      ? s.platforms.length > 0
      : step === "rhythm"
        ? s.contentTypes.length > 0 && (s.postsPerWeek > 0 || s.stories.enabled)
        : true;
  const blocked =
    busy || !settingsValid(s) || (s.mode === "full" && readiness.some((r) => r.required && !r.ok));
  const last = step === "ready";

  return (
    <div className="relative mx-auto flex min-h-full max-w-[760px] flex-col px-4 pb-28 pt-4 sm:pt-6">
      <div className="flex flex-col items-center gap-2.5">
        <StepPills
          steps={STEPS.map((x) => ({ id: x.id, label: x.label }))}
          current={step}
          onPick={(id) => goTo(id as StepId)}
          className="max-w-full overflow-x-auto"
        />
      </div>

      <div className="mt-7">
        <StepHead step={step} />
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={step}
          custom={dir}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 * dir }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 * dir }}
          transition={{ duration: 0.28, ease: EASE }}
          className="mt-5"
        >
          {step === "goal" && <GoalStep s={s} set={set} />}
          {step === "channels" && (
            <ChannelsStep s={s} set={set} connected={connected} onOpen={onOpen} />
          )}
          {step === "rhythm" && <RhythmStep s={s} set={set} />}
          {step === "approval" && (
            <ApprovalStep
              s={s}
              set={set}
              fullAvailable={fullAvailable}
              suggested={suggestion.data.settings.mode}
            />
          )}
          {step === "ready" && (
            <ReadyStep
              s={s}
              setS={setS}
              suggestion={suggestion.data}
              connected={connected}
              fullAvailable={fullAvailable}
              readiness={readiness}
              onOpen={onOpen}
              blogHost={blogHost}
              goTo={goTo}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Back on the left, the next step floating bottom right (Studio's Generate). */}
      <div
        data-sticky-actions
        className="pointer-events-none sticky bottom-0 mt-auto flex items-end justify-between gap-3 pt-6"
      >
        <span className="pointer-events-auto">
          {at > 0 && <BackPill onClick={() => goTo(STEPS[at - 1].id)} />}
        </span>
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {last && (
            <span className="whitespace-nowrap rounded-full bg-[var(--ds-card-bg)]/80 px-2.5 py-0.5 text-[11.5px] text-muted-foreground backdrop-blur">
              About {estimate} credits a week · pause anytime
            </span>
          )}
          <button
            type="button"
            disabled={last ? blocked : !stepOk}
            onClick={() => (last ? onStart(s) : goTo(STEPS[at + 1].id))}
            className="studio-cta inline-flex h-12 items-center gap-2 rounded-full px-6 text-[14.5px] font-bold shadow-[var(--ds-card-shadow-hover)] disabled:opacity-50"
          >
            {last ? (busy ? "Turning on…" : "Turn on Autopilot") : "Next"}
            {!busy && <ArrowRight className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
