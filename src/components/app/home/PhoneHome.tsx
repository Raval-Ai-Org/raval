"use client";

// Home in the phone app: one calm screen. Posts that wait for an OK come first,
// ready to approve (ApprovalsRow, the same one the web Home shows); with none
// waiting the four brains say hello. At most two lines say what else needs you, and one
// row of chips starts a piece. Everything else lives in the menu and behind the message box's plus.
// Presentational: ChatPanel wires it, `/home-lab` draws it with sample data.
import { useEffect, useState, type ComponentType } from "react";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import {
  Autopilot,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutGrid,
  ListChecks,
  Megaphone,
  TrendingUp,
  Video,
} from "@/components/icons";
import { PhoneRow } from "@/components/mobile/PhoneSheet";
import { emitAppEvent } from "@/lib/app-events";
import type { WaitingPosts } from "@/lib/approvals/waiting";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { ApprovalsRow, type ApprovalsRowProps } from "../approvals/ApprovalsRow";
import type { HomeResults, Suggestion } from "@/lib/home/command-center";
import type { StudioType } from "@/lib/studio/formats";
import { openSuggestion } from "./NextUp";
import { openStartHereStep, type StartHereView } from "./StartHere";
import { greetingFor } from "../chat/ChatEmptyState";
import { BrainSquad } from "./BrainSquad";

type Icon = ComponentType<{ className?: string }>;

export type PhoneAutopilot = { status: string | null; waiting: number };

const GO = <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />;

type NoticeId = "waiting" | "messages" | "start" | "autopilot" | "results" | "next";

/** What needs a person, the most pressing first. Two at most. */
export function phoneNotices({
  start,
  pulse,
  autopilot,
  messages = 0,
  waiting: list,
  results,
  next,
}: {
  start: StartHereView;
  pulse?: WorkspacePulse | null;
  /** People waiting for an answer in the Inbox. */
  messages?: number;
  /** Null while unknown or switched off for this brand. */
  autopilot?: PhoneAutopilot | null;
  /** The posts Home already shows to approve; only planned ones need a line. */
  waiting?: WaitingPosts | null;
  results?: HomeResults | null;
  /** What to do next, once Start here is finished. */
  next?: Suggestion | null;
}): { id: NoticeId; label: string; line: string }[] {
  const all: ReturnType<typeof phoneNotices> = [];
  const waiting = pulse?.waiting || autopilot?.waiting || 0;
  if (list?.posts.length) {
    if (list.planned)
      all.push({
        id: "waiting",
        label: `${list.planned} planned ${list.planned === 1 ? "post needs" : "posts need"} your OK`,
        line: "Mox makes them once you agree",
      });
  } else if (waiting)
    all.push({
      id: "waiting",
      label: `${waiting} ${waiting === 1 ? "post waits" : "posts wait"} for your OK`,
      line: pulse?.campaigns.find((c) => c.waiting > 0)?.name ?? "Look them over and approve",
    });
  if (messages)
    all.push({
      id: "messages",
      label: `${messages > 99 ? "99+" : messages} ${messages === 1 ? "message needs" : "messages need"} you`,
      line: "Answer in your Inbox",
    });
  if (start.ready && !start.complete && start.next)
    all.push({
      id: "start",
      label: `Add your ${start.next.label.toLowerCase()}`,
      line: `Setup: ${start.done} of ${start.total} done`,
    });
  if (results?.headline)
    all.push({ id: "results", label: results.headline, line: "In the last 28 days" });
  // Autopilot asks for a person when it is off; running, it can wait its turn.
  if (next && start.ready && start.complete && autopilot?.status === "running")
    all.push({ id: "next", label: next.label, line: next.line });
  if (autopilot)
    all.push(
      autopilot.status === "running"
        ? { id: "autopilot", label: "Autopilot is on", line: "Mox is planning your posts" }
        : autopilot.status === "paused"
          ? { id: "autopilot", label: "Autopilot is paused", line: "Tap to see why" }
          : { id: "autopilot", label: "Turn on Autopilot", line: "Mox plans and makes your posts" },
    );
  return all.slice(0, 2);
}

const NOTICE_ICON: Record<NoticeId, Icon> = {
  messages: Inbox,
  waiting: Megaphone,
  start: ListChecks,
  autopilot: Autopilot,
  results: TrendingUp,
  next: ListChecks,
};

export function PhoneHome({
  name,
  brand,
  start,
  pulse,
  autopilot,
  create,
  onOpenWaiting,
  onSwipe,
  messages,
  approvals,
  results,
  next,
}: {
  name?: string | null;
  brand?: string | null;
  start: StartHereView;
  pulse?: WorkspacePulse | null;
  autopilot?: PhoneAutopilot | null;
  create: { open: (type: StudioType) => unknown };
  onOpenWaiting: () => void;
  onSwipe?: () => void;
  messages?: number;
  /** Posts to approve right here, with what a press does. */
  approvals?: Omit<ApprovalsRowProps, "className"> | null;
  results?: HomeResults | null;
  next?: Suggestion | null;
}) {
  // Read after mount, so the server and the phone draw the same first frame.
  const [hello, setHello] = useState("Hello");
  useEffect(() => setHello(greetingFor(new Date().getHours())), []);
  const first = name?.trim().split(/\s+/)[0];
  const approving = Boolean(approvals?.list.posts.length);
  const notices = phoneNotices({
    start,
    pulse,
    autopilot,
    messages,
    waiting: approvals?.list,
    results,
    next,
    // The posts are the screen's one job then; one more line at most.
  }).slice(0, approving ? 1 : 2);
  const openNotice = (id: NoticeId) => {
    if (id === "waiting") onOpenWaiting();
    else if (id === "messages") emitAppEvent("open:inbox");
    else if (id === "autopilot") emitAppEvent("open:autopilot");
    else if (id === "results") emitAppEvent("open:analytics");
    else if (id === "next") {
      if (next) openSuggestion(next);
    } else if (start.next) openStartHereStep(start.next.id);
  };
  const chips: { label: string; icon: Icon; onClick: () => void }[] = [
    { label: "Post", icon: ImageIcon, onClick: () => create.open("image") },
    { label: "Carousel", icon: Layers, onClick: () => create.open("carousel") },
    { label: "Video", icon: Video, onClick: () => create.open("video") },
    ...(onSwipe ? [{ label: "Swipe ideas", icon: Heart, onClick: onSwipe }] : []),
    {
      label: "All formats",
      icon: LayoutGrid,
      onClick: () => emitAppEvent("open:create-launcher"),
    },
  ];
  return (
    <div data-phone-home className="ds-enter flex min-h-full flex-col">
      {approving && approvals ? (
        <div className="flex flex-1 flex-col justify-center px-3 pb-3 pt-1">
          <h2 className="flex items-center gap-3 px-1 text-[22px] font-medium leading-7 tracking-[-0.02em]">
            <MoxFace size={36} mood="happy" />
            <span className="min-w-0 truncate">
              {hello}
              {first ? `, ${first}` : ""}
            </span>
          </h2>
          <ApprovalsRow {...approvals} className="mt-2" />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-4 text-center">
          <BrainSquad />
          <h2 className="mt-4 text-balance text-[28px] font-medium leading-[34px] tracking-[-0.02em]">
            {hello}
            {first ? `, ${first}` : ""}
          </h2>
          <p className="mt-1.5 max-w-[30ch] text-[15px] leading-[22px] text-muted-foreground">
            {brand ? `What should we make for ${brand}?` : "What should we make today?"}
          </p>
        </div>
      )}
      {notices.length ? (
        <ul data-phone-notices className="mx-3 mb-3 flex flex-col">
          {notices.map((n) => (
            <li key={n.id}>
              <PhoneRow
                icon={NOTICE_ICON[n.id]}
                label={n.label}
                line={n.line}
                end={GO}
                onClick={() => openNotice(n.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {/* While posts wait, making one more is behind the box's plus. */}
      {approving ? null : (
        <div
          role="group"
          aria-label="Create"
          data-phone-chips
          className="flex shrink-0 gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none]"
        >
          {chips.map(({ label, icon: ChipIcon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              data-phone-chip
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium"
            >
              <ChipIcon className="size-[18px]" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
