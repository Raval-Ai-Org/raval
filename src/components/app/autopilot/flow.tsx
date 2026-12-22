"use client";

// The pictures Autopilot is read by, shared by Home's Autopilot card and the
// full Autopilot screen (Holo style: more picture, fewer words):
//   FlowRail      plan → write → approve → schedule → post, one count a stage
//   UpcomingCards the next few pieces as small cards, their picture if made
//   LinkedPlaces  the places Autopilot works with: Calendar, Campaigns, Inspo, Library
// Everything is drawn from the view object; nothing here starts work.
import type { ComponentType } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TypeGlyph } from "@/components/studio/studio-ui";
import { cn } from "@/lib/utils";
import { CalendarDays, Image as ImageIcon, Megaphone, Palette } from "@/components/icons";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import type { ActionView, AutopilotView } from "@/lib/autopilot/contracts";
import { STATUS_LABEL } from "@/lib/autopilot/state";
import type { PulseCampaign } from "@/lib/pulse/pulse";
import type { PlatformId } from "@/lib/social-platforms";
import { PLATFORMS } from "@/lib/social-platforms";
import { STUDIO_FORMATS, isStudioType } from "@/lib/studio/formats";
import { stageCounts } from "./visuals";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ───────────────────────── the flow ───────────────────────── */

const FLOW = [
  { id: "plan", label: "Planned" },
  { id: "write", label: "Writing" },
  { id: "approve", label: "To approve" },
  { id: "schedule", label: "Scheduled" },
  { id: "post", label: "Posted" },
] as const;

/**
 * Where every piece is, as five counts read left to right. "To approve" is
 * the only stage a person can press, and only while something waits.
 */
export function FlowRail({
  view,
  onApprove,
  size = "md",
}: {
  view: AutopilotView;
  onApprove?: () => void;
  size?: "sm" | "md";
}) {
  const counts = stageCounts(view);
  return (
    <ol
      className="grid grid-cols-5 divide-x divide-[var(--ds-card-border)]"
      aria-label="Where your posts are"
      data-size={size}
    >
      {FLOW.map((stage, i) => {
        const count = counts[i];
        const waits = stage.id === "approve" && count > 0;
        const body = (
          <>
            <span
              className={cn(
                "block font-semibold leading-none tracking-[-0.03em] tabular-nums",
                size === "sm" ? "text-[20px]" : "text-[28px]",
                count ? "text-foreground" : "text-muted-foreground/60",
              )}
            >
              {count}
            </span>
            <span
              className={cn(
                "mt-1.5 block w-full truncate text-[11px] font-medium leading-4 sm:text-[12px]",
                waits
                  ? "text-foreground underline decoration-foreground/30 underline-offset-4"
                  : "text-muted-foreground",
              )}
            >
              {stage.label}
            </span>
          </>
        );
        return (
          <li
            key={stage.id}
            className="min-w-0 px-2 first:pl-0 last:pr-0 sm:px-4"
            aria-label={`${stage.label}: ${count}`}
          >
            {waits && onApprove ? (
              <button
                type="button"
                onClick={onApprove}
                aria-label={`${count} to approve. Review them.`}
                className="block w-full min-w-0 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ───────────────────────── coming up ───────────────────────── */

function dayTime(iso: string | null): string {
  if (!iso) return "Soon";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Soon";
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const days = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start) / 86_400_000,
  );
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Tomorrow ${time}`;
  if (days < 0) return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return `${d.toLocaleDateString(undefined, { weekday: "short" })} ${time}`;
}

/** The pieces that come next, in time order: waiting ones first, then the rest. */
export function comingUp(view: AutopilotView, limit = 3): ActionView[] {
  const pieces = [...view.approvals, ...view.upcoming].filter((a) => a.kind === "content");
  const seen = new Set<string>();
  return pieces
    .filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)))
    .sort((a, b) => (a.plannedFor ?? "~").localeCompare(b.plannedFor ?? "~"))
    .slice(0, limit);
}

function PieceCard({
  action,
  index,
  onOpen,
}: {
  action: ActionView;
  index: number;
  onOpen?: () => void;
}) {
  const reduce = useReducedMotion();
  const waits = action.status === "needs_approval" || action.status === "proposed";
  const writing = action.status === "generating";
  const platform = action.platform as PlatformId | null;
  const type = action.contentType ?? "social";
  const media = action.preview?.frames?.[0] ?? action.preview?.mediaUrl ?? null;
  const format = isStudioType(type) ? STUDIO_FORMATS[type].label : "Post";
  const Tag = onOpen ? "button" : "div";
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.12 + index * 0.07, ease: EASE }}
      className="min-w-0"
    >
      <Tag
        {...(onOpen ? { type: "button" as const, onClick: onOpen } : {})}
        title={action.title}
        className={cn(
          "group/piece relative flex w-full min-w-0 items-center gap-2.5 rounded-[14px] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-2 text-left shadow-[var(--ds-card-shadow)] transition-all",
          onOpen &&
            " hover:shadow-[var(--ds-card-shadow-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        )}
      >
        <span
          className={cn(
            "relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[13px] bg-[var(--ds-well-bg)]",
            writing && "ap-shimmer-tile",
          )}
        >
          {media ? (
            <img src={media} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <TypeGlyph type={isStudioType(type) ? type : "social"} className="size-9" />
          )}
          {platform && PLATFORMS[platform] && (
            <span className="absolute bottom-0.5 right-0.5">
              <PlatformAppIcon platform={platform} size={16} />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold leading-tight">
            {action.preview?.title || action.title}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {dayTime(action.plannedFor)} · {format}
          </span>
          <span
            className={cn(
              "mt-1 inline-flex h-[18px] items-center gap-1 rounded-full px-1.5 text-[11px] font-bold",
              waits
                ? "bg-foreground text-background"
                : writing
                  ? "bg-success/12 text-success"
                  : "bg-[var(--ds-well-bg)] text-foreground/65",
            )}
          >
            {writing && <span className="ap-live-dot" aria-hidden />}
            {waits ? "Needs your OK" : writing ? "Mox is making it" : STATUS_LABEL[action.status]}
          </span>
        </span>
      </Tag>
    </motion.li>
  );
}

export function UpcomingCards({
  view,
  limit = 3,
  onOpen,
  className,
}: {
  view: AutopilotView;
  limit?: number;
  /** A piece was pressed: waiting ones go to approvals, the rest to the calendar. */
  onOpen?: (action: ActionView) => void;
  className?: string;
}) {
  const pieces = comingUp(view, limit);
  if (!pieces.length) return null;
  return (
    <ul
      aria-label="Coming up"
      className={cn("grid grid-cols-1 gap-2 @lg:grid-cols-2 @3xl:grid-cols-3", className)}
    >
      {pieces.map((a, i) => (
        <PieceCard key={a.id} action={a} index={i} onOpen={onOpen ? () => onOpen(a) : undefined} />
      ))}
    </ul>
  );
}

/** While the first plan is written: three cards being drawn. */
export function UpcomingPlaceholder({ className }: { className?: string }) {
  return (
    <ul
      aria-hidden
      className={cn("grid grid-cols-1 gap-2 @lg:grid-cols-2 @3xl:grid-cols-3", className)}
    >
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className={cn(
            "flex items-center gap-2.5 rounded-[14px] border border-dashed border-[var(--ds-card-border)] p-2",
            i > 0 && "hidden @lg:flex",
            i > 1 && "@lg:hidden @3xl:flex",
          )}
        >
          <span className="ap-shimmer-tile size-12 shrink-0 rounded-[13px] bg-[var(--ds-well-bg)]" />
          <span className="flex-1 space-y-1.5">
            <span className="ap-shimmer-tile block h-2.5 w-4/5 rounded-full bg-[var(--ds-well-bg)]" />
            <span className="ap-shimmer-tile block h-2 w-1/2 rounded-full bg-[var(--ds-well-bg)]" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ───────────────────────── works with ───────────────────────── */

export type LinkedPlace = "calendar" | "campaigns" | "style" | "library";

type PlaceChip = {
  id: LinkedPlace;
  label: string;
  value: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** Says what Autopilot does with it, for the title and screen readers. */
  why: string;
};

export function linkedPlaces(view: AutopilotView, campaigns: PulseCampaign[] = []): PlaceChip[] {
  const planned = view.upcoming.length + view.approvals.length;
  const running = campaigns.length;
  const look = view.readiness.find((r) => r.id === "style");
  const made = view.finished.length;
  return [
    {
      id: "calendar",
      label: "Calendar",
      value: planned ? `${planned} planned` : "Shared",
      icon: CalendarDays,
      why: "Autopilot's posts sit on your content calendar, and it never takes a day you filled.",
    },
    {
      id: "campaigns",
      label: "Campaigns",
      value: running ? (running === 1 ? campaigns[0].name : `${running} running`) : "None running",
      icon: Megaphone,
      why: "Autopilot plans around your running campaigns and leaves their days to them.",
    },
    {
      id: "style",
      label: "Inspo",
      value: look && !look.ok ? "Set your look" : "Your look",
      icon: Palette,
      why: "Every piece is made in the look you set in Inspo.",
    },
    {
      id: "library",
      label: "Library",
      value: made ? `${made} made` : "Saves here",
      icon: ImageIcon,
      why: "Everything Autopilot makes is saved in your Library.",
    },
  ];
}

/** Four small tiles: what Autopilot shares with the rest of Mellox. */
export function LinkedPlaces({
  view,
  campaigns,
  onOpen,
  className,
  dense = false,
}: {
  view: AutopilotView;
  campaigns?: PulseCampaign[];
  onOpen: (place: LinkedPlace) => void;
  className?: string;
  dense?: boolean;
}) {
  const reduce = useReducedMotion();
  const chips = linkedPlaces(view, campaigns);
  return (
    <ul
      aria-label="Works with"
      className={cn("grid grid-cols-2 gap-2 @2xl:grid-cols-4", className)}
    >
      {chips.map((c, i) => {
        const Icon = c.icon;
        return (
          <motion.li
            key={c.id}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.2 + i * 0.05, ease: EASE }}
            className="min-w-0"
          >
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              title={c.why}
              aria-label={`${c.label}: ${c.value}. ${c.why}`}
              className={cn(
                "group/place flex w-full min-w-0 items-center gap-2 rounded-full border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] text-left transition-all hover:shadow-[var(--ds-card-shadow-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                dense ? "h-9 pl-1 pr-3" : "h-11 pl-1.5 pr-3.5",
              )}
            >
              <span
                className={cn(
                  "grid shrink-0 place-items-center rounded-full bg-[var(--ds-well-bg)] text-foreground/80",
                  dense ? "size-7" : "size-8",
                )}
              >
                <Icon className="size-[15px]" strokeWidth={2.1} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[12px] font-semibold">{c.label}</span>
                {!dense && (
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {c.value}
                  </span>
                )}
              </span>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}
