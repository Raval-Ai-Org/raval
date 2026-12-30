"use client";

// Home's Autopilot area (Mellox 2.0, Holo style). One wide card under the
// bento: off, it invites a person into the step-by-step setup; on, it shows
// Mox at work with the brand's channels around him, the next posts as pictures and what waits.
// Pressing the card opens the full Autopilot screen. The message box is never touched.
//
// Presentational: HomeAutopilot wires it, /autopilot-lab?scene=card renders
// every state with sample data.
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowRight, Autopilot, Pause, Play } from "@/components/icons";
import { MoxMood } from "@/components/brand/mox/MoxMood";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { PLATFORMS, type PlatformId } from "@/lib/social-platforms";
import { PlanLock } from "@/components/app/billing/billing-ui";
import { nextSteps, stepLine } from "@/lib/autopilot/agenda";
import type { ActionView, AutopilotView } from "@/lib/autopilot/contracts";
import { pauseReasonText } from "@/lib/autopilot/status";
import type { PlanId } from "@/lib/billing/catalog";
import type { PulseCampaign } from "@/lib/pulse/pulse";
import type { Section } from "../AutopilotScreen";
import { AutopilotOrb } from "../composer/AutopilotDeck";
import { UpcomingCards, comingUp, type LinkedPlace } from "../flow";

export type HomeAutopilotState =
  /** `program`: one exists, so the running card is coming. */
  | { kind: "loading"; program?: boolean }
  | { kind: "failed" }
  | { kind: "locked"; plan: PlanId }
  /** Not set up yet. */
  | { kind: "off"; canManage: boolean }
  | { kind: "live"; view: AutopilotView };

export type HomeAutopilotHandlers = {
  /** Open the full screen, at a section. Off, this is the setup. */
  open: (section?: Section) => void;
  upgrade: () => void;
  pause: (paused: boolean) => void;
  place: (place: LinkedPlace) => void;
  retry: () => void;
  busy?: boolean;
};

/** Where each channel floats around Mox, clear of his hair and hands. */
const SPOTS = [
  { left: "7%", top: "20%", size: 40 },
  { left: "79%", top: "14%", size: 44 },
  { left: "85%", top: "55%", size: 36 },
  { left: "1%", top: "58%", size: 34 },
] as const;

/**
 * Mox at work, standing in the card itself: a cut-out film (no picture box, no
 * edge) with the channels he posts to drifting around him.
 */
function MoxAtWork({
  mood,
  channels,
  cue,
}: {
  mood: "full" | "calm" | "rest";
  channels: PlatformId[];
  cue: number;
}) {
  return (
    <div aria-hidden className="relative mx-auto h-[210px] w-[270px] self-end">
      {mood === "rest" ? (
        <img
          src="/brand/mox/onboarding/pose-relax.webp"
          alt=""
          draggable={false}
          className="mox-float absolute inset-x-0 bottom-3 mx-auto h-[205px] w-auto object-contain"
        />
      ) : (
        <MoxMood
          mood={mood}
          cue={cue}
          className="!absolute inset-x-0 bottom-0 mx-auto size-[210px]"
        />
      )}
      {channels
        .filter((id) => PLATFORMS[id])
        .slice(0, SPOTS.length)
        .map((id, i) => {
          const spot = SPOTS[i];
          return (
            <span
              key={id}
              className={cn("ds-rise absolute", mood === "rest" && "opacity-45")}
              style={{ left: spot.left, top: spot.top, ["--i" as string]: i }}
            >
              <span
                className={cn("block", mood !== "rest" && "ap-drift")}
                style={{ animationDelay: `${i * -0.9}s` }}
              >
                <PlatformAppIcon platform={id} size={spot.size} />
              </span>
            </span>
          );
        })}
    </div>
  );
}

/** Before a person chose their channels. */
const ANY_CHANNELS: PlatformId[] = ["instagram", "linkedin", "tiktok", "facebook"];

/**
 * The card's frame: one surface with a soft wash, Mox in it and the words
 * beside him. A stretched button opens Autopilot; inner controls sit above it.
 */
function Shell({
  children,
  label,
  onOpen,
  state,
  mood,
  channels = ANY_CHANNELS,
}: {
  children: ReactNode;
  label: string;
  onOpen?: () => void;
  state: "on" | "paused" | "off";
  mood: "full" | "calm" | "rest";
  channels?: PlatformId[];
}) {
  // Pointing at the card makes Mox act.
  const [cue, setCue] = useState(0);
  return (
    <section
      aria-label="Autopilot"
      data-tour="autopilot"
      data-state={state}
      onPointerEnter={() => setCue((n) => n + 1)}
      className="ap-home ds-card ds-card-hover group/ap relative overflow-hidden @container"
    >
      <span aria-hidden className="ap-home__wash absolute inset-0" />
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={label}
          className="absolute inset-0 z-[1] rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        />
      ) : null}
      <div className="grid @2xl:grid-cols-[270px_minmax(0,1fr)] @2xl:gap-3 @2xl:pl-5 @4xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="relative flex pt-5">
          <MoxAtWork mood={mood} channels={channels} cue={cue} />
        </div>
        {/* Inner controls keep pointer events; empty space falls through to the button. */}
        <div className="pointer-events-none relative z-[2] flex min-w-0 flex-col justify-center p-5 @2xl:min-h-[236px] @2xl:p-7 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {children}
        </div>
      </div>
    </section>
  );
}

const TITLE = "text-[26px] font-semibold leading-[1.15] tracking-[-0.025em]";

/** What state it is in, as one quiet line above the title. */
function StateLine({ on, children }: { on?: boolean; children: ReactNode }) {
  return (
    <p className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
      <Autopilot
        className={cn("size-4", on && "text-[var(--mox-green-deep)] dark:text-[var(--mox-lime)]")}
      />
      {children}
    </p>
  );
}

function OpenPill({ onClick, children = "Open" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 max-md:h-10 shrink-0 items-center gap-1.5 rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] pl-3.5 pr-2.5 text-[12.5px] font-semibold text-foreground/85 shadow-[var(--ds-card-shadow)] transition-all hover:text-foreground hover:shadow-[var(--ds-card-shadow-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
      <ArrowRight className="size-3.5 transition-transform group-hover/ap:translate-x-0.5" />
    </button>
  );
}

/* ───────────────────────── not set up ───────────────────────── */

function Invite({
  canManage,
  lockedPlan,
  handlers,
}: {
  canManage: boolean;
  lockedPlan: PlanId | null;
  handlers: HomeAutopilotHandlers;
}) {
  const start = () => (lockedPlan ? handlers.upgrade() : handlers.open());
  return (
    <Shell
      label={lockedPlan ? "Autopilot: see plans" : "Set up Autopilot"}
      onOpen={start}
      state="off"
      mood="full"
    >
      <StateLine>
        <span>Autopilot is off</span>
        {lockedPlan && <PlanLock plan={lockedPlan} className="ml-0.5" />}
      </StateLine>
      <h3 className={TITLE}>Put your posts on Autopilot</h3>
      <p className="mt-1.5 text-[14px] text-muted-foreground">
        {canManage
          ? "Mox plans and makes your week. You approve."
          : "An admin of this workspace can turn it on."}
      </p>
      {canManage && (
        <button
          type="button"
          onClick={start}
          className="studio-cta mt-5 inline-flex h-11 items-center justify-center gap-2 self-start rounded-full px-5 text-[13.5px] font-bold"
        >
          {lockedPlan ? "See plans" : "Set it up"}
          <ArrowRight className="size-4" />
        </button>
      )}
    </Shell>
  );
}

/* ───────────────────────── running / paused ───────────────────────── */

function Live({
  view,
  campaigns,
  handlers,
}: {
  view: AutopilotView;
  campaigns: PulseCampaign[];
  handlers: HomeAutopilotHandlers;
}) {
  const program = view.program!;
  const paused = program.status !== "running";
  const next = nextSteps(view, { limit: 1 })[0];
  const waiting = view.approvals.length + (view.proposed.length ? 1 : 0);
  const planning =
    !paused && !view.upcoming.length && !view.proposed.length && !view.approvals.length;
  const pieces = comingUp(view, 99).length;
  const following = campaigns[0]?.name;
  const openPiece = (a: ActionView) =>
    a.status === "needs_approval" || a.status === "proposed"
      ? handlers.open("approvals")
      : handlers.place("calendar");
  const line = paused
    ? pauseReasonText(program.pauseReason)
    : planning
      ? "Your posts show here when it's ready."
      : [next && `Next · ${stepLine(next)}`, following && `Plans around ${following}`]
          .filter(Boolean)
          .join(" · ");

  return (
    <Shell
      label="Open Autopilot"
      onOpen={() => handlers.open()}
      state={paused ? "paused" : "on"}
      mood={paused ? "rest" : planning ? "calm" : "full"}
      channels={program.platforms}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <StateLine on={!paused}>
            {!paused && (
              <>
                <span>Autopilot is on</span>
                <span aria-hidden>·</span>
              </>
            )}
            <span className="font-medium tabular-nums">
              Week {program.week} of {program.totalWeeks}
            </span>
          </StateLine>
          <h3 className={TITLE}>
            {paused
              ? "Autopilot is paused"
              : planning
                ? "Mox is writing this week's plan"
                : pieces
                  ? `${pieces} post${pieces === 1 ? "" : "s"} on the way`
                  : "All caught up"}
          </h3>
          <p className={cn("mt-1 text-[13px] text-muted-foreground", !planning && "line-clamp-2")}>
            {line}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {waiting > 0 && (
            <button
              type="button"
              onClick={() => handlers.open("approvals")}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-semibold text-background transition-opacity hover:opacity-90"
            >
              {waiting} to approve
            </button>
          )}
          {view.canEdit && (
            <button
              type="button"
              disabled={handlers.busy}
              onClick={() => handlers.pause(!paused)}
              aria-label={paused ? "Resume Autopilot" : "Pause Autopilot"}
              title={paused ? "Resume" : "Pause"}
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full transition-all active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                paused
                  ? "studio-cta"
                  : "border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] text-foreground/75 hover:text-foreground",
              )}
            >
              {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
          )}
          {waiting === 0 && <OpenPill onClick={() => handlers.open()} />}
        </div>
      </div>
      {/* Only posts that exist: no boxes standing in for them. */}
      {pieces > 0 && (
        <UpcomingCards
          view={view}
          limit={4}
          pins
          onOpen={openPiece}
          className="mt-5 grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-4 @max-lg:[&>li:nth-child(n+3)]:hidden @max-4xl:[&>li:nth-child(n+4)]:hidden [&_[data-format]]:hidden [&_.line-clamp-4]:line-clamp-3 [&_.line-clamp-4]:text-[15px]"
        />
      )}
    </Shell>
  );
}

/* ───────────────────────── the card ───────────────────────── */

export function AutopilotHomeCard({
  state,
  campaigns = [],
  handlers,
}: {
  state: HomeAutopilotState;
  /** Running campaigns, from the free workspace pulse. */
  campaigns?: PulseCampaign[];
  handlers: HomeAutopilotHandlers;
}) {
  if (state.kind === "loading") {
    return (
      <div aria-busy="true">
        <Shell label="Autopilot" state="off" mood="calm">
          <StateLine>Autopilot</StateLine>
          <span className="ap-shimmer-tile block h-6 w-64 max-w-full rounded-full bg-[var(--ds-well-bg)]" />
          <span className="ap-shimmer-tile mt-3 block h-3 w-44 max-w-full rounded-full bg-[var(--ds-well-bg)]" />
        </Shell>
      </div>
    );
  }
  if (state.kind === "failed") {
    return (
      <div className="ds-card flex items-center gap-3 p-5" aria-label="Autopilot">
        <AutopilotOrb state="off" size={44} />
        <p className="min-w-0 flex-1 text-[13.5px] font-semibold">Autopilot didn&apos;t load</p>
        <OpenPill onClick={handlers.retry}>Try again</OpenPill>
      </div>
    );
  }
  if (state.kind === "locked") {
    return <Invite canManage lockedPlan={state.plan} handlers={handlers} />;
  }
  if (state.kind === "off") {
    return <Invite canManage={state.canManage} lockedPlan={null} handlers={handlers} />;
  }
  if (!state.view.program) {
    return <Invite canManage={state.view.canManage} lockedPlan={null} handlers={handlers} />;
  }
  return <Live view={state.view} campaigns={campaigns} handlers={handlers} />;
}
