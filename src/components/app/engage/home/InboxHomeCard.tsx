"use client";
// Home's Inbox tile (Holo bento, the same size as Swipe ideas): what Mox is
// doing in the brand's comments and DMs, without opening the Inbox. Real rows
// only: the latest answers play like a live chat (their message, Mox typing,
// the reply), the counts are stored ones. The whole tile opens the Inbox.
// `InboxChip` is the one-line version for the Right now strip, shown while
// Start here still holds the tile's place.
// Presentational: the data comes from HomeInbox (the same free read as the
// Inbox, shared cache).
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { CardArrow } from "@/components/app/surface/MoxParts";
import { dsFocus } from "@/components/app/surface/buttons";
import { Check } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { EngagePlatform } from "@/lib/engage/contracts";
import { KindBadge } from "../engage-shared";

const EASE = [0.22, 1, 0.36, 1] as const;

export type InboxHomeExchange = {
  id: string;
  platform: EngagePlatform;
  kind: "comment" | "dm";
  said: string;
  reply: string;
  byMox: boolean;
};

export type InboxHomeState =
  | { kind: "loading" }
  | { kind: "connect" }
  | {
      kind: "live";
      autoReply: boolean;
      waiting: number;
      answered: number;
      byMox: number;
      channels: { facebook: boolean; instagram: boolean; dms: boolean };
      latest: InboxHomeExchange[];
      asked: { question: string; count: number }[];
      /** Something needs fixing (a red chip in the Inbox). */
      broken: boolean;
      /** The one thing to fix, said short ("Link Instagram"), or null. */
      fix?: string | null;
    };

/** The tile's frame: the same size and wash as the bento's other cards. */
const TILE =
  "group relative flex h-full w-full min-h-[184px] flex-col overflow-hidden rounded-[24px] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-5 text-left shadow-[var(--ds-card-shadow)] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[var(--ds-card-shadow-hover)] active:scale-[0.98] @xl:min-h-[220px]";
const WASH = {
  backgroundImage:
    "radial-gradient(110% 90% at 100% 100%, rgb(31 214 196 / 0.12), transparent 62%), radial-gradient(80% 70% at 0% 0%, rgb(217 245 58 / 0.10), transparent 60%)",
} as const;

function Typing() {
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-2xl rounded-tr-sm bg-[var(--ds-well-bg)] px-3">
      {[0, 1, 2].map((n) => (
        <motion.span
          key={n}
          className="size-1.5 rounded-full bg-foreground/40"
          animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: n * 0.15 }}
        />
      ))}
    </span>
  );
}

/**
 * One exchange at a time, like a chat: where it came from, what they said,
 * Mox typing, then the reply, joined by a thin thread line.
 */
function Thread({ items }: { items: InboxHomeExchange[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(true);
  useEffect(() => {
    if (reduce || items.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 5200);
    return () => clearInterval(t);
  }, [reduce, items.length]);
  useEffect(() => {
    if (reduce) return;
    setTyped(false);
    const t = setTimeout(() => setTyped(true), 1100);
    return () => clearTimeout(t);
  }, [i, reduce]);
  const item = items[i % items.length];
  if (!item) return null;
  return (
    <div className="relative min-h-[112px]" aria-live="off">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="space-y-1.5"
        >
          <KindBadge platform={item.platform} kind={item.kind} />
          <div className="relative pl-3">
            {/* the thread: their message joined to the answer */}
            <span
              aria-hidden
              className="absolute bottom-3 left-[3px] top-3 w-px bg-gradient-to-b from-foreground/15 to-[rgb(31_214_196/0.6)]"
            />
            <p className="w-fit max-w-[88%] truncate rounded-2xl rounded-tl-sm bg-[var(--ds-well-bg)] px-3 py-1.5 text-[12.5px]">
              {item.said}
            </p>
            <div className="mt-1.5 flex items-center justify-end gap-1.5">
              <AnimatePresence mode="wait" initial={false}>
                {typed ? (
                  <motion.span
                    key="reply"
                    initial={reduce ? false : { opacity: 0, x: 8, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="max-w-[82%] truncate rounded-2xl rounded-tr-sm px-3 py-1.5 text-[12.5px] font-semibold"
                    style={{ backgroundImage: "var(--mox-gradient)", color: "var(--mox-ink)" }}
                  >
                    {item.reply}
                  </motion.span>
                ) : (
                  <motion.span key="typing" exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <Typing />
                  </motion.span>
                )}
              </AnimatePresence>
              {item.byMox ? (
                <MoxFace mood="happy" size={22} className="shrink-0" />
              ) : (
                <span className="grid h-[22px] shrink-0 place-items-center rounded-full bg-foreground px-1.5 text-[9.5px] font-bold text-background">
                  You
                </span>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The top-right status: what needs doing, or that all is answered. */
function Status({ state }: { state: Extract<InboxHomeState, { kind: "live" }> }) {
  if (state.broken)
    return (
      <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 text-[11.5px] font-bold text-destructive">
        <span className="size-1.5 rounded-full bg-destructive" />
        {state.fix ?? "Fix"}
      </span>
    );
  if (state.waiting > 0)
    return (
      <span className="ds-grad-pill inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-40 motion-reduce:hidden" />
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
        {state.waiting > 99 ? "99+" : state.waiting} need you
      </span>
    );
  if (state.fix)
    return (
      <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-[var(--ds-well-bg)] px-2.5 text-[11.5px] font-semibold text-muted-foreground">
        {state.fix}
      </span>
    );
  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-success/12 px-2.5 text-[11.5px] font-bold text-success">
      <Check className="size-3.5" />
      All answered
    </span>
  );
}

export function InboxHomeCard({ state, onOpen }: { state: InboxHomeState; onOpen: () => void }) {
  const reduce = useReducedMotion();
  if (state.kind === "loading")
    return (
      <div className="h-full min-h-[184px] animate-pulse rounded-[24px] bg-[var(--ds-well-bg)] @xl:min-h-[220px]" />
    );

  if (state.kind === "connect")
    return (
      <button
        type="button"
        onClick={onOpen}
        data-testid="home-inbox"
        className={cn(TILE, dsFocus)}
        style={WASH}
      >
        <span className="ds-grad-pill inline-flex h-6 w-fit items-center rounded-full px-2.5 text-[11px] font-bold">
          Auto-reply
        </span>
        <h3 className="mt-2.5 text-[18px] font-bold tracking-[-0.015em]">Mox answers for you</h3>
        <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
          Comments and DMs on Instagram and Facebook.
        </p>
        {/* The picture: a comment arrives, Mox answers it. */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <span className="studio-cta inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-bold">
            Connect
          </span>
          <div aria-hidden className="flex w-[58%] max-w-[220px] flex-col gap-1.5">
            <motion.div
              className="flex items-center gap-1.5"
              animate={reduce ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <PlatformAppIcon platform="instagram" size={22} />
              <span className="truncate rounded-2xl rounded-tl-sm bg-[var(--ds-well-bg)] px-2.5 py-1 text-[11.5px]">
                Price please?
              </span>
            </motion.div>
            <motion.div
              className="flex items-center justify-end gap-1.5"
              animate={reduce ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 3.2, delay: 0.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <span
                className="truncate rounded-2xl rounded-tr-sm px-2.5 py-1 text-[11.5px] font-semibold"
                style={{ backgroundImage: "var(--mox-gradient)", color: "var(--mox-ink)" }}
              >
                Sent it to your DMs!
              </span>
              <MoxFace mood="happy" size={22} />
            </motion.div>
            <motion.div
              className="flex items-center gap-1.5"
              animate={reduce ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 3.2, delay: 1.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <PlatformAppIcon platform="facebook" size={22} />
              <span className="truncate rounded-2xl rounded-tl-sm bg-[var(--ds-well-bg)] px-2.5 py-1 text-[11.5px]">
                Open Sunday?
              </span>
            </motion.div>
          </div>
        </div>
      </button>
    );

  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="home-inbox"
      aria-label="Open Inbox"
      className={cn(TILE, dsFocus)}
      style={WASH}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative shrink-0">
            <MoxFace
              mood={state.autoReply ? (state.waiting ? "thinking" : "happy") : "sleep"}
              size={32}
            />
            {state.autoReply && !state.broken && (
              <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/70 motion-reduce:hidden" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
              </span>
            )}
          </span>
          <div className="min-w-0">
            <h3 className="text-[18px] font-bold leading-tight tracking-[-0.015em]">
              Inbox{" "}
              <span className={state.autoReply ? "ds-grad-text" : "text-muted-foreground"}>
                {state.autoReply ? "live" : "paused"}
              </span>
            </h3>
            <div className="mt-0.5 flex items-center gap-1">
              {(
                [
                  ["facebook", state.channels.facebook],
                  ["instagram", state.channels.instagram],
                ] as const
              ).map(([p, on]) => (
                <PlatformAppIcon
                  key={p}
                  platform={p}
                  size={15}
                  className={cn(!on && "opacity-30 grayscale")}
                />
              ))}
            </div>
          </div>
        </div>
        <Status state={state} />
      </div>

      <div className="mt-3 flex-1">
        {state.latest.length ? (
          <Thread items={state.latest} />
        ) : state.asked.length ? (
          <div className="space-y-1.5 pt-1">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              Customers ask
            </p>
            {state.asked.slice(0, 2).map((q) => (
              <p key={q.question} className="flex items-center gap-1.5 text-[12.5px]">
                <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold tabular-nums text-background">
                  {q.count}
                </span>
                <span className="truncate">{q.question}</span>
              </p>
            ))}
          </div>
        ) : (
          <p className="pt-2 text-[12.5px] text-muted-foreground">
            {state.autoReply
              ? "Mox answers the next comment or DM by itself."
              : "Turn on Auto-reply and Mox answers."}
          </p>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <CardArrow />
        <span className="truncate text-[11.5px] text-muted-foreground">
          <span className="font-bold tabular-nums text-foreground">{state.answered}</span> answered
          {state.byMox > 0 && (
            <>
              {" · "}
              <span className="font-bold tabular-nums text-foreground">{state.byMox}</span> by Mox
            </>
          )}
        </span>
      </div>
    </button>
  );
}

/**
 * The one-line version for the Right now strip (while Start here holds the
 * tile's place): only when something needs a person or a fix.
 */
export function InboxChip({ state, onOpen }: { state: InboxHomeState; onOpen: () => void }) {
  if (state.kind !== "live") return null;
  const label = state.broken
    ? (state.fix ?? "Inbox needs a fix")
    : state.waiting > 0
      ? `${state.waiting > 99 ? "99+" : state.waiting} ${state.waiting === 1 ? "message needs" : "messages need"} you`
      : null;
  if (!label) return null;
  return (
    <button
      type="button"
      role="listitem"
      onClick={onOpen}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold shadow-[var(--ds-card-shadow)] transition-transform duration-200 hover:-translate-y-px active:scale-95",
        state.broken
          ? "border-destructive/25 bg-destructive/10 text-destructive"
          : "border-[var(--ds-card-border)] bg-[var(--ds-card-bg)]",
        dsFocus,
      )}
    >
      <span className="flex -space-x-1">
        <PlatformAppIcon platform="facebook" size={16} />
        <PlatformAppIcon platform="instagram" size={16} />
      </span>
      {label}
    </button>
  );
}
