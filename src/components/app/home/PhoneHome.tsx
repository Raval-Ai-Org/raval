"use client";

// Home in the phone app: one calm screen that never needs scrolling. Mox says
// hello, at most two lines say what needs you, and one row of chips starts a
// piece. Everything else lives in the menu and behind the message box's plus.
// Presentational: ChatPanel wires it, `/home-lab` draws it with sample data.
import { useEffect, useState, type ComponentType } from "react";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import {
  Bot,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutGrid,
  ListChecks,
  Megaphone,
  Video,
} from "@/components/icons";
import { PhoneRow } from "@/components/mobile/PhoneSheet";
import { emitAppEvent } from "@/lib/app-events";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import type { HomeCreate } from "./HomeExplore";
import { openStartHereStep, type StartHereView } from "./StartHere";
import { greetingFor } from "../chat/ChatEmptyState";

type Icon = ComponentType<{ className?: string }>;

export type PhoneAutopilot = { status: string | null; waiting: number };

const GO = <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />;

type NoticeId = "waiting" | "messages" | "start" | "autopilot";

/** What needs a person, the most pressing first. Two at most. */
export function phoneNotices({
  start,
  pulse,
  autopilot,
  messages = 0,
}: {
  start: StartHereView;
  pulse?: WorkspacePulse | null;
  /** People waiting for an answer in the Inbox. */
  messages?: number;
  /** Null while unknown or switched off for this brand. */
  autopilot?: PhoneAutopilot | null;
}): { id: NoticeId; label: string; line: string }[] {
  const all: ReturnType<typeof phoneNotices> = [];
  const waiting = pulse?.waiting || autopilot?.waiting || 0;
  if (waiting)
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
  autopilot: Bot,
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
}: {
  name?: string | null;
  brand?: string | null;
  start: StartHereView;
  pulse?: WorkspacePulse | null;
  autopilot?: PhoneAutopilot | null;
  create: HomeCreate;
  onOpenWaiting: () => void;
  onSwipe?: () => void;
  messages?: number;
}) {
  // Read after mount, so the server and the phone draw the same first frame.
  const [hello, setHello] = useState("Hello");
  useEffect(() => setHello(greetingFor(new Date().getHours())), []);
  const first = name?.trim().split(/\s+/)[0];
  const notices = phoneNotices({ start, pulse, autopilot, messages });
  const openNotice = (id: NoticeId) => {
    if (id === "waiting") onOpenWaiting();
    else if (id === "messages") emitAppEvent("open:inbox");
    else if (id === "autopilot") emitAppEvent("open:autopilot");
    else if (start.next) openStartHereStep(start.next.id);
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
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-4 text-center">
        <MoxFace size={72} mood="happy" />
        <h2 className="mt-4 text-balance text-[28px] font-medium leading-[34px] tracking-[-0.02em]">
          {hello}
          {first ? `, ${first}` : ""}
        </h2>
        <p className="mt-1.5 max-w-[30ch] text-[15px] leading-[22px] text-muted-foreground">
          {brand ? `What should we make for ${brand}?` : "What should we make today?"}
        </p>
      </div>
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
    </div>
  );
}
