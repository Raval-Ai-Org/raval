"use client";
// The pictures the Inbox is read by (Holo / Autopilot style: more picture,
// fewer words). Presentational; nothing here starts work.
//   InboxFlow     comment arrives → Mox → reply sent, with the live counts
//   ChannelChips  Facebook, Instagram and DMs, a dot each; a tap says the fix
//   ConnectFlow   the first screen: three steps and one Connect pill
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePhoneStyle } from "@/lib/mobile/native";
import { cn } from "@/lib/utils";
import { Check, MessageCircle, Send, X } from "@/components/icons";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { MoxFace, type MoxMood } from "@/components/brand/mox/MoxFace";
import { Mox } from "@/components/brand/mox/Mox";
import { Switch } from "@/components/ui/switch";
import { dsFocus } from "@/components/app/surface/buttons";
import type { HealthItem } from "@/lib/engage/health";
import type { CustomerVoice } from "@/lib/engage/customer-voice";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ───────────────────────── the flow ───────────────────────── */

const SAMPLE_IN = ["Open today?", "Price please?", "Do you ship?", "Love this!"];
const SAMPLE_OUT = ["Yes, 9 to 9", "Sent you the link", "Yes, nationwide", "Thank you!"];

/** A bubble that travels in, then the answer travels out. Loops; still when motion is reduced. */
const bubble = (s: string) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > 24 ? `${t.slice(0, 23)}…` : t;
};

function Travelling({
  reduce,
  pairs,
}: {
  reduce: boolean;
  /** Real recent exchanges; samples until there are some. */
  pairs?: { said: string; reply: string }[];
}) {
  const real = pairs?.filter((p) => p.said.trim() && p.reply.trim()) ?? [];
  const IN = real.length ? real.map((p) => bubble(p.said)) : SAMPLE_IN;
  const OUT = real.length ? real.map((p) => bubble(p.reply)) : SAMPLE_OUT;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % IN.length), 5200);
    return () => clearInterval(t);
  }, [reduce, IN.length]);
  if (reduce) return null;
  const k = i % IN.length;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[26px] h-0">
      <AnimatePresence>
        <motion.span
          key={`in-${i}`}
          initial={{ left: "12%", opacity: 0, scale: 0.8 }}
          animate={{ left: ["12%", "40%"], opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 0.7] }}
          transition={{ duration: 1.4, ease: EASE }}
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full rounded-bl-sm bg-[var(--ds-card-bg)] px-2.5 py-1 text-[11px] font-semibold shadow-[var(--ds-card-shadow-hover)]"
        >
          {IN[k]}
        </motion.span>
        <motion.span
          key={`out-${i}`}
          initial={{ left: "60%", opacity: 0, scale: 0.8 }}
          animate={{ left: ["60%", "88%"], opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 0.8] }}
          transition={{ duration: 1.4, delay: 1.5, ease: EASE }}
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full rounded-br-sm px-2.5 py-1 text-[11px] font-bold shadow-[var(--ds-card-shadow-hover)]"
          style={{ backgroundImage: "var(--mox-gradient)", color: "var(--mox-ink)" }}
        >
          {OUT[k]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function Node({
  children,
  count,
  label,
  glow,
  onClick,
}: {
  children: ReactNode;
  count?: number;
  label: string;
  glow?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span
        data-flow-node
        className={cn(
          "relative grid size-[52px] place-items-center rounded-[14px] bg-[var(--ds-card-bg)] shadow-[var(--ds-card-shadow)]",
          glow && "ring-1 ring-foreground/25",
        )}
      >
        {children}
        {count !== undefined && count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] font-bold tabular-nums text-background"
          >
            {count > 99 ? "99+" : count}
          </motion.span>
        )}
      </span>
      <span className="mt-1.5 text-[11.5px] font-semibold leading-4 text-muted-foreground">
        {label}
      </span>
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn("z-10 flex flex-col items-center rounded-2xl p-1", dsFocus)}
    >
      {body}
    </button>
  ) : (
    <div className="z-10 flex flex-col items-center p-1">{body}</div>
  );
}

/**
 * The whole Inbox in one picture: what came in, Mox in the middle, what went
 * out. The counts are the stored ones; the moving bubbles are decoration.
 */
export function InboxFlow({
  waiting,
  answered,
  auto,
  autoReply,
  asking,
  canEdit,
  switching,
  onAutoReply,
  onWaiting,
  onAnswered,
  pairs,
}: {
  /** The latest real comment → reply pairs, for the moving bubbles. */
  pairs?: { said: string; reply: string }[];
  waiting: number;
  answered: number;
  auto: number;
  autoReply: boolean;
  asking: number;
  canEdit: boolean;
  switching: boolean;
  onAutoReply: (on: boolean) => void;
  onWaiting: () => void;
  onAnswered: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const phone = usePhoneStyle();
  const mood: MoxMood = !autoReply ? "sleep" : asking ? "thinking" : "happy";
  return (
    <div
      className="relative overflow-hidden rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-5 shadow-[var(--ds-card-shadow)]"
      data-testid="inbox-flow"
    >
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[19px] font-semibold leading-tight tracking-[-0.02em]">
          {autoReply ? "Mox is answering" : "Mox is resting"}
        </h2>
        {canEdit && (
          <label
            data-inbox-switch
            className={cn(
              "inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full bg-[var(--ds-well-bg)] px-4 text-[13px] font-semibold text-foreground transition-opacity",
              switching && "opacity-60",
            )}
            data-testid="inbox-auto-reply"
          >
            <Switch
              checked={autoReply}
              disabled={switching}
              onCheckedChange={onAutoReply}
              aria-label="Auto-reply"
            />
            <span data-inbox-word>Auto-reply</span>
          </label>
        )}
      </div>

      <div className="relative mt-6 grid grid-cols-3 items-start">
        {/* the track behind the three nodes */}
        <div
          aria-hidden
          className="absolute left-[16.6%] right-[16.6%] top-[30px] h-[3px] rounded-full bg-foreground/[0.07]"
        >
          <motion.div
            className="ds-grad-bar h-full rounded-full"
            initial={reduce ? false : { width: 0 }}
            animate={{ width: autoReply ? "100%" : "50%" }}
            transition={{ duration: 0.9, ease: EASE }}
          />
        </div>
        {/* On a phone the bubbles would cover the boxes they travel between. */}
        {autoReply && !phone && <Travelling reduce={reduce} pairs={pairs} />}

        <div className="flex justify-center">
          <Node count={waiting} label="Needs you" glow={waiting > 0} onClick={onWaiting}>
            <span className="flex gap-1">
              <PlatformAppIcon platform="facebook" size={18} />
              <PlatformAppIcon platform="instagram" size={18} />
            </span>
          </Node>
        </div>
        <div className="flex justify-center">
          <Node label={asking ? `${asking} to teach` : "Mox"} glow={asking > 0}>
            <MoxFace mood={mood} size={40} track />
          </Node>
        </div>
        <div className="flex justify-center">
          <Node count={answered} label="Answered" onClick={onAnswered}>
            <Send className="size-5 text-foreground/80" />
          </Node>
        </div>
      </div>

      {auto > 0 && (
        <p className="relative mt-4 text-center text-[12px] font-semibold text-muted-foreground">
          {auto} answered by Mox
        </p>
      )}
    </div>
  );
}

/* ───────────────────────── channels ───────────────────────── */

const DOT: Record<HealthItem["state"], string> = {
  ok: "bg-success",
  warn: "bg-warning",
  off: "bg-muted-foreground/40",
};

const CHIP_LABEL: Partial<Record<HealthItem["id"], string>> = {
  facebook: "Facebook",
  instagram: "Instagram",
  messages: "DMs",
};

/** Facebook, Instagram and DMs as three chips; a tap opens the one fix. */
export function ChannelChips({
  items,
  canEdit,
  waitingForMeta,
  onConnect,
  onConnectInstagram,
  onDisconnect,
  checked,
}: {
  items: HealthItem[];
  canEdit: boolean;
  waitingForMeta: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onConnectInstagram?: () => void;
  checked: string | null;
}) {
  const chips = items.filter((i) => CHIP_LABEL[i.id]);
  const [open, setOpen] = useState<HealthItem["id"] | null>(
    chips.find((c) => c.state !== "ok")?.id ?? null,
  );
  const shown = chips.find((c) => c.id === open) ?? null;
  return (
    <div className="space-y-2" data-testid="inbox-setup-check">
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-expanded={open === c.id}
            onClick={() => setOpen(open === c.id ? null : c.id)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors",
              dsFocus,
              open === c.id
                ? "border-transparent bg-[var(--ds-card-bg)] shadow-[var(--ds-card-shadow)]"
                : "border-[var(--ds-card-border)] text-foreground/80 hover:bg-[var(--ds-well-bg)]",
            )}
          >
            {c.id === "messages" ? (
              <MessageCircle className="size-3.5" />
            ) : (
              <PlatformAppIcon platform={c.id as "facebook" | "instagram"} size={16} />
            )}
            <span data-inbox-word={c.id === "messages" ? undefined : ""}>{CHIP_LABEL[c.id]}</span>
            <span className={cn("size-2 rounded-full", DOT[c.state])} aria-hidden />
          </button>
        ))}
        {checked && (
          <span data-inbox-checked className="ml-1 text-[11.5px] text-muted-foreground">
            Checked {checked}
          </span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {shown && shown.id === "instagram" && shown.state !== "ok" ? (
          <InstagramSteps
            key="ig-steps"
            canEdit={canEdit}
            waitingForMeta={waitingForMeta}
            onConnect={onConnectInstagram ?? onConnect}
            direct={!!onConnectInstagram}
          />
        ) : (
          shown && (
            <motion.div
              key={shown.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE }}
              className={cn(
                "flex flex-wrap items-center gap-3 rounded-[14px] px-4 py-3",
                shown.state === "ok" ? "bg-[var(--ds-well-bg)]" : "bg-[var(--mox-yellow)]/25",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full",
                  shown.state === "ok" ? "bg-success/15 text-success" : "bg-foreground/10",
                )}
              >
                {shown.state === "ok" ? <Check className="size-3.5" /> : <X className="size-3.5" />}
              </span>
              <p className="min-w-0 flex-1 text-[12.5px] leading-snug">
                <b className="font-semibold">{shown.title}.</b>{" "}
                <span className="text-muted-foreground">{shown.detail}</span>
              </p>
              {canEdit &&
                (shown.reconnect && shown.state !== "ok" ? (
                  <button
                    type="button"
                    onClick={onConnect}
                    disabled={waitingForMeta}
                    className="studio-cta inline-flex h-8 items-center rounded-full px-4 text-[12.5px] font-bold disabled:opacity-60"
                  >
                    {waitingForMeta ? "Waiting…" : "Fix"}
                  </button>
                ) : shown.id === "facebook" ? (
                  <button
                    type="button"
                    onClick={onDisconnect}
                    className="text-[12px] font-semibold text-muted-foreground hover:text-destructive"
                  >
                    Disconnect
                  </button>
                ) : null)}
            </motion.div>
          )
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Instagram can't be answered until it is a Professional account linked to
 * the Facebook Page (Meta's rule for every app). Signing in again alone never
 * fixes that, so this shows the three steps, each with the place to do it.
 */
const IG_STEPS = [
  {
    n: 1,
    title: "Make it Professional",
    line: "Instagram app: Settings → Account type → Switch to professional. Free, keeps your followers.",
    href: "https://help.instagram.com/502981923235522",
    cta: "How",
  },
  {
    n: 2,
    title: "Link it to your Page",
    line: "In Meta Business Suite, connect the Instagram account to your Facebook Page.",
    href: "https://business.facebook.com/latest/settings/instagram_account",
    cta: "Open",
  },
  {
    n: 3,
    title: "Connect again",
    line: "Tick your Page and your Instagram when Meta asks.",
    href: null,
    cta: null,
  },
] as const;

function InstagramSteps({
  canEdit,
  waitingForMeta,
  onConnect,
  direct,
}: {
  /** Instagram's own sign-in is set up: no Page to link. */
  direct?: boolean;
  canEdit: boolean;
  waitingForMeta: boolean;
  onConnect: () => void;
}) {
  const reduce = useReducedMotion();
  // With Instagram's own sign-in there is no Page to link.
  const steps = direct
    ? [
        IG_STEPS[0],
        {
          n: 2,
          title: "Connect with Instagram",
          line: "Sign in to that account and allow comments and messages.",
          href: null,
        },
      ]
    : IG_STEPS;
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="rounded-[14px] bg-[var(--mox-yellow)]/20 p-4"
      data-testid="instagram-steps"
    >
      <div className="flex items-center gap-2">
        <PlatformAppIcon platform="instagram" size={22} />
        <p className="text-[13.5px] font-bold">Add Instagram in {steps.length} steps</p>
        <span className="ml-auto text-[11.5px] text-muted-foreground">Facebook keeps working</span>
      </div>
      <ol className={cn("mt-3 grid gap-2", direct ? "md:grid-cols-2" : "md:grid-cols-3")}>
        {steps.map((s, i) => (
          <motion.li
            key={s.n}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.07, duration: 0.25, ease: EASE }}
            className="flex flex-col gap-1.5 rounded-2xl bg-[var(--ds-card-bg)] p-3 shadow-[var(--ds-card-shadow)]"
          >
            <span className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-[11.5px] font-bold text-background">
                {s.n}
              </span>
              <span className="text-[13px] font-semibold">{s.title}</span>
            </span>
            <span className="text-[12px] leading-snug text-muted-foreground">{s.line}</span>
            <span className="mt-auto pt-1">
              {s.href ? (
                <a
                  href={s.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cn(
                    "inline-flex h-8 items-center rounded-full border border-[var(--ds-card-border)] px-3 text-[12px] font-semibold hover:bg-[var(--ds-well-bg)]",
                    dsFocus,
                  )}
                >
                  {"cta" in s ? s.cta : "Open"} ↗
                </a>
              ) : canEdit ? (
                <button
                  type="button"
                  onClick={onConnect}
                  disabled={waitingForMeta}
                  className="studio-cta inline-flex h-8 items-center rounded-full px-4 text-[12.5px] font-bold disabled:opacity-60"
                >
                  {waitingForMeta
                    ? "Waiting…"
                    : direct
                      ? "Connect with Instagram"
                      : "Connect again"}
                </button>
              ) : null}
            </span>
          </motion.li>
        ))}
      </ol>
      <p className="mt-2.5 text-[11.5px] text-muted-foreground">
        A personal Instagram account can&rsquo;t be answered by any app: Meta only allows it for
        Professional (Business or Creator) accounts.
      </p>
    </motion.div>
  );
}

/* ───────────────────────── first screen ───────────────────────── */

const CONNECT_STEPS = [
  { id: "connect", label: "Connect", line: "Facebook + Instagram" },
  { id: "teach", label: "Teach", line: "Mox asks once" },
  { id: "relax", label: "Relax", line: "Replies in minutes" },
] as const;

/** Nothing connected yet: Mox, three steps as pictures and one pill. */
export function ConnectFlow({
  configured,
  canEdit,
  waiting,
  onConnect,
  onConnectInstagram,
}: {
  configured: boolean;
  canEdit: boolean;
  waiting: boolean;
  onConnect: () => void;
  /** Present when Instagram's own sign-in is set up. */
  onConnectInstagram?: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <div
      className="relative mx-auto flex max-w-[760px] flex-col items-center overflow-hidden rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] px-6 pb-8 pt-8 text-center shadow-[var(--ds-card-shadow)]"
      data-testid="inbox-connect"
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: EASE }}
        className={cn("relative", !reduce && "mox-float")}
      >
        <Mox pose="wave" size={132} alt="" shadow />
      </motion.div>
      <h2 className="relative mt-3 text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[32px]">
        Every comment and DM, answered
      </h2>

      <ol className="relative mt-7 grid w-full grid-cols-3 gap-2.5">
        {CONNECT_STEPS.map((s, i) => (
          <motion.li
            key={s.id}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.1, duration: 0.4, ease: EASE }}
            className="flex flex-col items-center rounded-[var(--ds-radius-tile)] bg-[var(--ds-well-bg)] px-2 py-4"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-[var(--ds-card-bg)] shadow-[var(--ds-card-shadow)]">
              {s.id === "connect" ? (
                <span className="flex gap-1">
                  <PlatformAppIcon platform="facebook" size={18} />
                  <PlatformAppIcon platform="instagram" size={18} />
                </span>
              ) : s.id === "teach" ? (
                <MoxFace mood="thinking" size={34} />
              ) : (
                <Send className="size-5 text-foreground/80" />
              )}
            </span>
            <span className="mt-2.5 text-[13.5px] font-bold">
              <span className="tabular-nums text-muted-foreground">{i + 1}.</span> {s.label}
            </span>
            <span className="mt-0.5 text-[11.5px] text-muted-foreground">{s.line}</span>
          </motion.li>
        ))}
      </ol>

      {configured ? (
        canEdit && (
          <button
            type="button"
            onClick={onConnect}
            disabled={waiting}
            className="studio-cta relative mt-7 inline-flex h-12 items-center gap-2 rounded-full px-7 text-[15px] font-bold shadow-[var(--ds-card-shadow-hover)] disabled:opacity-60"
            data-testid="inbox-connect-button"
          >
            {waiting ? "Waiting for Meta…" : "Connect"}
          </button>
        )
      ) : (
        <p className="relative mt-6 text-[13px] text-muted-foreground">
          Not set up on this server yet.
        </p>
      )}
      {configured && canEdit && onConnectInstagram && (
        <button
          type="button"
          onClick={onConnectInstagram}
          disabled={waiting}
          className="relative mt-2.5 inline-flex h-10 items-center gap-2 rounded-full border border-[var(--ds-card-border)] px-5 text-[13.5px] font-bold disabled:opacity-60"
          data-testid="inbox-connect-instagram"
        >
          <PlatformAppIcon platform="instagram" size={18} />
          Connect with Instagram
        </button>
      )}
      <p className="relative mt-3 text-[11.5px] text-muted-foreground">
        {onConnectInstagram
          ? "Instagram must be a Professional account. A Facebook Page is only needed for Facebook."
          : "Instagram must be a Professional account linked to your Facebook Page."}
      </p>
    </div>
  );
}

/* ───────────────────────── what customers ask ───────────────────────── */

/**
 * The customer brain, from the brand's own comments and DMs: the questions
 * people ask most and where they get stuck. "Post about it" opens Studio with
 * a brief (nothing is made until Generate). Studio and Autopilot read the
 * same list on the server (customer-voice.ts).
 */
export function CustomerVoiceTile({
  voice,
  onPost,
}: {
  voice: CustomerVoice | null | undefined;
  onPost?: (brief: string) => void;
}) {
  const reduce = useReducedMotion();
  if (!voice || (!voice.asked.length && !voice.confused.length)) return null;
  const top = Math.max(1, ...voice.asked.map((q) => q.count));
  const brief = (q: string, answer: string | null) =>
    answer
      ? `A post that answers what our customers keep asking: "${q}" Our answer: ${answer}`
      : `A post about what our customers keep asking: "${q}" Don't state an answer we haven't given; invite them to message us.`;
  return (
    <div
      className="relative overflow-hidden rounded-[var(--ds-radius-tile)] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] p-4 shadow-[var(--ds-card-shadow)]"
      data-testid="inbox-customer-voice"
    >
      <div className="relative flex items-center gap-2">
        <span className="grid size-8 place-items-center text-foreground/80">
          <MessageCircle className="size-4" />
        </span>
        <p className="text-[14px] font-bold">What customers ask</p>
        <span className="ml-auto text-[11px] text-muted-foreground">
          from {voice.read} comment{voice.read === 1 ? "" : "s"} and DMs
        </span>
      </div>
      <ul className="relative mt-3 space-y-2">
        {voice.asked.map((q, n) => (
          <motion.li
            key={q.question}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: n * 0.05, duration: 0.3, ease: EASE }}
            className="group flex items-center gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-[13px] font-semibold">{q.question}</span>
                {q.answer && (
                  <Check className="size-3.5 shrink-0 text-emerald-600" aria-label="Answered" />
                )}
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
                <motion.div
                  className="ds-grad-bar h-full rounded-full"
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${Math.max(8, (q.count / top) * 100)}%` }}
                  transition={{ delay: 0.1 + n * 0.05, duration: 0.7, ease: EASE }}
                />
              </div>
            </div>
            <span className="w-7 shrink-0 text-right text-[12px] font-bold tabular-nums">
              {q.count}
            </span>
            {onPost && (
              <button
                type="button"
                onClick={() => onPost(brief(q.question, q.answer))}
                className={cn(
                  "h-7 shrink-0 rounded-full bg-[var(--ds-well-bg)] px-2.5 text-[11.5px] font-semibold transition-colors hover:bg-foreground hover:text-background",
                  dsFocus,
                )}
              >
                Post about it
              </button>
            )}
          </motion.li>
        ))}
      </ul>
      {voice.confused.length > 0 && (
        <div className="relative mt-3 flex flex-wrap gap-1.5">
          {voice.confused.map((c) => (
            <span
              key={c}
              className="max-w-full truncate rounded-full bg-[var(--mox-yellow,#f5d547)]/20 px-2.5 py-1 text-[11.5px]"
              title="People seem unsure about this"
            >
              <span className="mr-1 font-bold">?</span>
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
