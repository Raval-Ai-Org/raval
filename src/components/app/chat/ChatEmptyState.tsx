"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  Globe,
  Radio,
  Users,
  X,
  type LucideIcon,
  PenLine,
} from "@/components/icons";
import {
  buildStarters,
  starterFacts,
  type StarterGroupId,
  type StarterSource,
} from "@/lib/chat/starters";
import type { WorkspacePulse } from "@/lib/pulse/pulse";
import { useComingUp } from "@/components/studio/ComingUpChip";
import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { duration, ease } from "@/lib/motion";

export type Starter = {
  /** Sent as-is. */
  prompt?: string;
  /** Put in the message box for the user to finish. */
  prefill?: string;
};

const GROUP_ICON: Record<StarterGroupId, LucideIcon> = {
  create: PenLine,
  plan: CalendarDays,
  found: Globe,
  competitors: Radio,
  audience: Users,
};

export function greetingFor(hour: number) {
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function ChatGreeting({
  name,
  brand,
  reducedMotion,
}: {
  name?: string | null;
  brand?: string | null;
  reducedMotion: boolean;
}) {
  // Time of day is read after mount so server and client render the same markup.
  const [greeting, setGreeting] = useState<string | null>(null);
  useEffect(() => setGreeting(greetingFor(new Date().getHours())), []);
  const first = name?.trim().split(/\s+/)[0];

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.xslow, ease: ease.emphasized }}
      className="flex shrink-0 flex-col items-center px-4 text-center"
    >
      <h2 className="mx-greeting [@media(max-height:500px)]:text-xl">
        <span>
          {greeting ?? "Hello"}
          {first ? (
            <>
              , <span className="ds-grad-text">{first}</span>
            </>
          ) : null}
        </span>
      </h2>
      <p className="mt-2 text-[15px] text-muted-foreground [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:text-xs">
        {brand ? `What should we do for ${brand} today?` : "What should we work on today?"}
      </p>
    </motion.div>
  );
}

// Topics under the message box. A topic opens a short list of things to ask,
// written from the brand's own details and what is running now.
export function ChatStarters({
  source,
  pulse,
  onPick,
}: {
  source: StarterSource;
  /** What is running and waiting, once loaded; the ideas name it. */
  pulse?: WorkspacePulse | null;
  onPick: (s: Starter) => void;
}) {
  const [open, setOpen] = useState<StarterGroupId | null>(null);
  // Read on click, so server and client render the same markup.
  const [day, setDay] = useState(0);
  // The next date that fits the brand (free, pure dates): a named idea in
  // Create and Plan, never sent by itself.
  const [next] = useComingUp(useOptionalWorkspaceId());
  const comingUp = next ? { name: next.name, days: next.days } : null;
  const comingKey = comingUp ? `${comingUp.name}:${comingUp.days}` : "";
  const groups = useMemo(
    () => buildStarters(starterFacts(source, pulse, comingUp), day),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, pulse, day, comingKey],
  );
  const listRef = useRef<HTMLUListElement>(null);
  const group = groups.find((g) => g.id === open);

  useEffect(() => {
    if (open) listRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);

  if (group) {
    const Icon = GROUP_ICON[group.id];
    return (
      <div
        className="mx-ideas"
        role="group"
        aria-label={`${group.label} ideas`}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(null);
        }}
      >
        <div className="mx-ideas__head">
          <Icon className="size-4 text-primary-ink" />
          <span>{group.label}</span>
          <button
            type="button"
            className="mx-ideas__close"
            aria-label="Back to all topics"
            onClick={() => setOpen(null)}
          >
            <X className="size-4" />
          </button>
        </div>
        <ul ref={listRef}>
          {group.ideas.map((idea) => (
            <li key={idea.text}>
              <button
                type="button"
                className="mx-idea group"
                onClick={() => {
                  setOpen(null);
                  onPick(idea.run === "send" ? { prompt: idea.text } : { prefill: idea.text });
                }}
              >
                <span className="min-w-0 flex-1">
                  {idea.run === "send" ? idea.text : `${idea.text.trimEnd()}…`}
                </span>
                <ArrowUpRight className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div
      className="mx-starters grid w-full max-w-[420px] grid-cols-2 gap-2 px-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center"
      role="group"
      aria-label="Ideas to start with"
    >
      {groups.map((g) => {
        const Icon = GROUP_ICON[g.id];
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setDay(Math.floor(Date.now() / 86_400_000));
              setOpen(g.id);
            }}
            className="mx-starter group min-w-0 justify-center last:col-span-2 sm:last:col-auto"
          >
            <Icon className="size-4 text-muted-foreground transition-colors group-hover:text-primary-ink" />
            {g.label}
          </button>
        );
      })}
    </div>
  );
}
