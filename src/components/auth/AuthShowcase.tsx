"use client";

/**
 * The product showcase on the left of the sign-in screens.
 *
 * The website's sky and hills (`public/Home/scene`: day art in light mode,
 * the night hills, stars and moon in dark mode) with five short scenes of
 * Mellox at work on top, drawn as interface cards around real Mellox posts
 * (`public/Home/wall`, the website's wall): make a post, answer comments by
 * itself, get found in AI answers, fill the week, see what grew. The team's
 * cursors drift over the sky as they do on the website.
 *
 * Nothing is fetched beyond the pictures. Reduced-motion users get the first
 * scene, fully drawn, with no cycling, drifting or cursors.
 */

import { AnimatePresence, animate, motion, type TargetAndTransition } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo, type BrandKey } from "@/components/brand/BrandLogo";
import {
  ArrowUp,
  Calendar,
  Check,
  Heart,
  MessageCircle,
  PenLine,
  Send,
  TrendingUp,
} from "@/components/icons";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const EASE = [...ease.emphasized] as [number, number, number, number];

/* Mox's palette (styles.css --mox-*): white glass cards on the Mox backdrop,
   the same in both app themes. */
const INK = "text-[#16191b]";
const MUTED = "text-[#16191b]/55";
const LIME = "#c6f24e";
const ON_LIME = "#16191b";
const GREEN = "#2ee66b";
const DEEP = "#0e7f6e";
const BLUE = "#1e7bf5";
const GRAD = "linear-gradient(100deg, #d9f53a 0%, #9cf03f 28%, #3fe46e 58%, #1fd6c4 100%)";

/** Real Mellox posts, the ones the website's wall shows. */
const POST = {
  burger: "/Home/wall/burger-1.webp",
  sunscreen: "/Home/wall/sunscreen-1.webp",
  swim: "/Home/wall/swim-1.webp",
  finance: "/Home/wall/finance-2.webp",
  shampoo: "/Home/wall/shampoo-1.webp",
  wallet: "/Home/wall/wallet-1.webp",
  milk: "/Home/wall/milk-1.webp",
  classes: "/Home/wall/classes-1.webp",
} as const;

type SceneProps = { reduce: boolean };

const SCENES: { label: string; ms: number; Scene: (p: SceneProps) => ReactNode }[] = [
  { label: "Create", ms: 7000, Scene: CreateScene },
  { label: "Reply", ms: 7600, Scene: ReplyScene },
  { label: "Get found", ms: 6500, Scene: VisibilityScene },
  { label: "Publish", ms: 6500, Scene: PublishScene },
  { label: "Grow", ms: 6500, Scene: GrowScene },
];

export function AuthShowcase({ reduce }: { reduce: boolean }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % SCENES.length), SCENES[index].ms);
    return () => window.clearTimeout(id);
  }, [index, reduce]);

  const { Scene } = SCENES[index];

  return (
    <div
      aria-hidden
      className="absolute inset-3 isolate overflow-hidden rounded-[28px] text-[#16191b] ring-1 ring-inset ring-black/[0.04]"
    >
      <Sky reduce={reduce} />

      <div className="relative flex h-full items-center justify-center px-4 pb-14 sm:px-10 sm:pb-16">
        <motion.div
          className="relative w-full max-w-[468px] origin-center scale-[0.62] sm:scale-[0.8] lg:scale-[0.9] xl:scale-100"
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Scenes share one grid cell so the next one fades in while the last
              fades out — no empty frame between them. */}
          <div className="grid min-h-[470px] items-center">
            <AnimatePresence initial={false}>
              <motion.div
                key={index}
                className="[grid-area:1/1]"
                initial={reduce ? false : { opacity: 0, y: 18, scale: 0.985, filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{
                  opacity: 0,
                  y: -14,
                  scale: 0.985,
                  filter: "blur(10px)",
                  transition: { duration: 0.5, ease: EASE },
                }}
                transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
              >
                <Scene reduce={reduce} />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {!reduce && <Cursors />}
      <Progress index={index} reduce={reduce} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stage                                                               */
/* ------------------------------------------------------------------ */

/**
 * The website's sky and hills (`public/Home/scene`), in both themes: a day sky
 * with the sun and drifting clouds over the green hills, and at night (`.dark`)
 * a deep blue sky with stars, a moon and the night hills. The hills rise in
 * once; the clouds drift on the same slow loop as the website's hero.
 */
function Sky({ reduce }: { reduce: boolean }) {
  const drift = (x: number[], seconds: number) =>
    reduce
      ? {}
      : {
          animate: { x, y: [0, -6, 0, 4, 0] },
          transition: { duration: seconds, repeat: Infinity, ease: "easeInOut" as const },
        };
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* sky: matches the top row of the hills art by day, the website's dusk by night */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#6fa6de_0%,#90bbe6_45%,#c9e0f4_100%)] dark:bg-[linear-gradient(to_bottom,#060b22_0%,#0e1640_50%,#1a2456_100%)]" />

      {/* the far meadow, as in the website's hero: its top row is the plain sky colour */}
      <motion.div
        className="absolute inset-0 bg-[url(/Home/scene/meadow.webp)] bg-cover bg-bottom dark:bg-[url(/Home/scene/meadow-night.webp)]"
        style={{
          maskImage: "linear-gradient(to bottom, transparent, #000 22%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 22%)",
        }}
        initial={reduce ? false : { scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.4, ease: EASE }}
      />

      {/* sun by day */}
      <div className="absolute inset-0 bg-[radial-gradient(40%_32%_at_82%_6%,rgb(255_251_235/0.85),transparent_70%),radial-gradient(60%_36%_at_50%_30%,rgb(255_255_255/0.35),transparent_75%)] dark:hidden" />

      {/* stars and moon by night */}
      <motion.div
        className="absolute inset-x-0 top-0 hidden h-[60%] dark:block"
        style={{ backgroundImage: STARS }}
        animate={reduce ? undefined : { opacity: [1, 0.55, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className="absolute right-[12%] top-[9%] hidden size-10 rounded-full bg-[linear-gradient(160deg,#fffbe9,#e3e6ff)] shadow-[0_0_30px_10px_rgb(200_210_255/0.25),0_0_120px_50px_rgb(120_140_255/0.12)] dark:block" />

      {/* clouds */}
      <motion.img
        src="/Home/scene/cloud-1.webp"
        alt=""
        draggable={false}
        className="absolute -left-[14%] top-[6%] w-[62%] opacity-95 dark:opacity-[0.16]"
        {...drift([0, 26, 44, 18, 0], 22)}
      />
      <motion.img
        src="/Home/scene/cloud-3.webp"
        alt=""
        draggable={false}
        className="absolute -right-[16%] top-[30%] w-[54%] opacity-80 dark:opacity-[0.12]"
        {...drift([0, -24, -40, -14, 0], 26)}
      />
      <motion.img
        src="/Home/scene/cloud-1.webp"
        alt=""
        draggable={false}
        className="absolute left-[34%] top-[-3%] w-[30%] -scale-x-100 opacity-55 dark:opacity-10"
        {...drift([0, 18, 30, 10, 0], 30)}
      />

      {/* hills: rise into frame once */}
      <motion.div
        className="absolute inset-x-[-4%] bottom-0"
        initial={reduce ? false : { y: "18%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <img
          src="/Home/scene/hills.webp"
          alt=""
          draggable={false}
          className="block w-full dark:hidden"
        />
        <img
          src="/Home/scene/hills-night.webp"
          alt=""
          draggable={false}
          className="hidden w-full dark:block"
        />
      </motion.div>

      {/* a soft haze over the hills keeps the cards and the progress pill readable */}
      <div className="absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_top,rgb(255_255_255/0.18),transparent)] dark:bg-[linear-gradient(to_top,rgb(4_8_28/0.35),transparent)]" />
    </div>
  );
}

const STARS = [
  [6, 12, 1.4],
  [13, 31, 1],
  [19, 8, 1],
  [24, 44, 1.2],
  [31, 17, 1],
  [37, 5, 1.5],
  [43, 29, 1],
  [52, 11, 1],
  [58, 37, 1.2],
  [63, 6, 1],
  [69, 23, 1.5],
  [73, 46, 1],
  [79, 4, 1.1],
  [86, 34, 1.3],
  [93, 19, 1],
  [96, 48, 1.2],
  [3, 52, 1],
  [47, 51, 1],
  [9, 66, 1],
  [91, 63, 1],
  [28, 58, 1],
  [66, 56, 1],
]
  .map(
    ([x, y, r]) =>
      `radial-gradient(${r}px ${r}px at ${x}% ${y}%, rgb(255 255 255 / 0.95), transparent)`,
  )
  .join(", ");

/** The team's cursors wandering the stage, as on the website's sky. */
const CURSORS: {
  name: string;
  color: string;
  x: string[];
  y: string[];
  seconds: number;
  delay: number;
}[] = [
  {
    name: "Mox",
    color: "#16191b",
    x: ["78%", "70%", "84%", "76%", "78%"],
    y: ["20%", "30%", "38%", "26%", "20%"],
    seconds: 18,
    delay: 0,
  },
  {
    name: "Maya",
    color: BLUE,
    x: ["9%", "16%", "7%", "12%", "9%"],
    y: ["58%", "50%", "40%", "64%", "58%"],
    seconds: 22,
    delay: 1.5,
  },
  {
    name: "Sam",
    color: "#7c4dff",
    x: ["80%", "86%", "74%", "82%", "80%"],
    y: ["74%", "66%", "72%", "80%", "74%"],
    seconds: 20,
    delay: 3,
  },
];

function Cursors() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 hidden sm:block">
      {CURSORS.map((c) => (
        <motion.div
          key={c.name}
          className="absolute left-0 top-0"
          initial={{ left: c.x[0], top: c.y[0], opacity: 0 }}
          animate={{ left: c.x, top: c.y, opacity: 1 }}
          transition={{
            left: { duration: c.seconds, repeat: Infinity, ease: "easeInOut", delay: c.delay },
            top: { duration: c.seconds, repeat: Infinity, ease: "easeInOut", delay: c.delay },
            opacity: { duration: 0.8, delay: 0.6 + c.delay },
          }}
        >
          <svg
            width="16"
            height="18"
            viewBox="0 0 16 18"
            className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
          >
            <path
              d="M1.5 1.5 L14 8.6 L8.2 9.9 L5.6 15.8 Z"
              fill={c.color}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span
            className="ml-3 mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-[0_4px_10px_-4px_rgba(0,0,0,0.35)]"
            style={{ background: c.color }}
          >
            {c.name}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function Progress({ index, reduce }: { index: number; reduce: boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-5 z-20 flex justify-center sm:bottom-7">
      <div className="flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-2.5 shadow-[0_18px_50px_-22px_rgb(14_60_40/0.55)] ring-1 ring-white/70 backdrop-blur-xl sm:gap-4 sm:px-5">
        {SCENES.map((s, i) => (
          <div key={s.label} className="flex w-[50px] flex-col items-center gap-1.5 sm:w-[58px]">
            <span
              className={cn(
                "whitespace-nowrap text-[11px] font-medium transition-colors duration-500",
                i === index ? INK : "text-[#16191b]/40",
              )}
            >
              {s.label}
            </span>
            <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-black/[0.08]">
              {i === index && (
                <motion.span
                  key={index}
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ background: GRAD }}
                  initial={{ width: reduce ? "100%" : "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: reduce ? 0 : s.ms / 1000, ease: "linear" }}
                />
              )}
              {i < index && <span className="absolute inset-0 rounded-full bg-[#16191b]/25" />}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        // white glass on the Mox backdrop
        "rounded-[20px] bg-white/[0.9] ring-1 ring-white/80 backdrop-blur-xl",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_24px_60px_-24px_rgba(14,60,40,0.45)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Entrance props: fade and rise after `delay`, or already in place when reduced. */
function enter(
  reduce: boolean,
  delay: number,
  from: TargetAndTransition = { opacity: 0, y: 12 },
  duration = 0.6,
) {
  if (reduce) return { initial: false as const };
  return {
    initial: from,
    animate: { opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" },
    transition: { delay, duration, ease: EASE },
  };
}

const pop = (reduce: boolean, delay: number) =>
  reduce
    ? { initial: false as const }
    : {
        initial: { opacity: 0, scale: 0.4 },
        animate: { opacity: 1, scale: 1 },
        transition: { delay, type: "spring" as const, stiffness: 420, damping: 22 },
      };

function useTyped(text: string, startMs: number, perCharMs: number, reduce: boolean) {
  const [count, setCount] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) {
      setCount(text.length);
      return;
    }
    let iv = 0;
    const t = window.setTimeout(() => {
      let i = 0;
      iv = window.setInterval(() => {
        i += 1;
        setCount(i);
        if (i >= text.length) window.clearInterval(iv);
      }, perCharMs);
    }, startMs);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(iv);
    };
  }, [text, startMs, perCharMs, reduce]);
  return { typed: text.slice(0, count), done: count >= text.length };
}

/** True once `ms` has passed (or at once when reduced). */
function useAfter(ms: number, reduce: boolean) {
  const [on, setOn] = useState(reduce);
  useEffect(() => {
    if (reduce) {
      setOn(true);
      return;
    }
    const t = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(t);
  }, [ms, reduce]);
  return on;
}

function CountUp({
  to,
  delay = 0,
  duration = 1.6,
  reduce,
  format = (v) => Math.round(v).toString(),
}: {
  to: number;
  delay?: number;
  duration?: number;
  reduce: boolean;
  format?: (v: number) => string;
}) {
  const [value, setValue] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) {
      setValue(to);
      return;
    }
    const controls = animate(0, to, { delay, duration, ease: EASE, onUpdate: setValue });
    return () => controls.stop();
  }, [to, delay, duration, reduce]);
  return <span className="tabular-nums">{format(value)}</span>;
}

function Logo({ name, size = 14 }: { name: BrandKey; size?: number }) {
  return (
    // Brand marks keep their own colours, so they sit on a small light disc.
    <span
      className="grid shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/[0.06] shadow-[0_2px_6px_-2px_rgba(0,0,0,0.2)]"
      style={{ width: size * 2, height: size * 2 }}
    >
      <BrandLogo name={name} brand size={size} />
    </span>
  );
}

/** Mellox's own reply avatar: the mark on ink. */
function MelloxAvatar({ size = 26 }: { size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-[#16191b] ring-2 ring-white"
      style={{ width: size, height: size }}
    >
      <img src="/brand/mark-lime.svg" alt="" style={{ height: size * 0.46 }} className="w-auto" />
    </span>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-[3px] py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-[5px] rounded-full bg-[#16191b]/45"
          animate={{ y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14 }}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 1 — Create: a prompt becomes a real, on-brand post            */
/* ------------------------------------------------------------------ */

const PROMPT = "A launch post for our new smash burger";
const CAPTION =
  "Fresh bun, real ingredients, pure satisfaction. Made for you, every day this week.";

function CreateScene({ reduce }: SceneProps) {
  const { typed, done } = useTyped(PROMPT, 400, 32, reduce);
  const words = CAPTION.split(" ");

  return (
    <div className="space-y-3">
      <motion.div {...enter(reduce, 0.05)}>
        <Card className="flex items-center gap-3 p-2.5 pl-3.5">
          <span
            className="grid size-7 shrink-0 place-items-center rounded-full"
            style={{ background: GRAD, color: ON_LIME }}
          >
            <PenLine size={15} />
          </span>
          <p className={cn("min-w-0 flex-1 truncate text-[13.5px]", INK)}>
            {typed}
            {!done && (
              <motion.span
                className="ml-px inline-block h-[15px] w-[1.5px] translate-y-[3px] bg-[#16191b]"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
              />
            )}
          </p>
          <motion.span
            className="grid size-8 shrink-0 place-items-center rounded-full"
            style={{ color: ON_LIME }}
            animate={
              reduce
                ? { backgroundColor: LIME }
                : { backgroundColor: done ? LIME : "#e7ebe8", scale: done ? [1, 0.86, 1] : 1 }
            }
            transition={{ duration: 0.35, delay: done ? 0.15 : 0 }}
          >
            <ArrowUp size={15} />
          </motion.span>
        </Card>
      </motion.div>

      <motion.div {...enter(reduce, 2.0, { opacity: 0, y: 22, scale: 0.97 }, 0.8)}>
        <Card className="flex gap-4 p-3.5">
          <RevealPost src={POST.burger} reduce={reduce} delay={2.3} />

          <div className="flex min-w-0 flex-1 flex-col py-1">
            <div className="flex items-center gap-2">
              <MelloxAvatar size={24} />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-[12px] font-semibold", INK)}>Smash & Co.</p>
                <p className={cn("text-[10.5px]", MUTED)}>Image post · 4:5</p>
              </div>
            </div>

            <p className={cn("mt-3 text-[12.5px] leading-[1.5]", INK)}>
              {words.map((w, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  {...enter(reduce, 3.4 + i * 0.05, { opacity: 0, y: 4, filter: "blur(4px)" }, 0.4)}
                >
                  {w}&nbsp;
                </motion.span>
              ))}
            </p>

            <motion.div
              {...pop(reduce, 4.4)}
              className="mt-3 inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-semibold"
              style={{ background: `${GREEN}24`, color: DEEP }}
            >
              <Check size={11} /> On brand · your fonts & colours
            </motion.div>

            <div className="mt-auto flex items-center gap-1.5 pt-3">
              {(["instagram", "facebook", "linkedin", "tiktok"] as BrandKey[]).map((p, i) => (
                <motion.span key={p} {...pop(reduce, 4.7 + i * 0.1)}>
                  <Logo name={p} size={11} />
                </motion.span>
              ))}
              <motion.span
                {...enter(reduce, 5.2, { opacity: 0, x: -6 })}
                className={cn("ml-auto text-[11px]", MUTED)}
              >
                4 channels
              </motion.span>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}

/** The post appears: a shimmer while it is made, then the picture wipes in. */
function RevealPost({ src, reduce, delay }: { src: string; reduce: boolean; delay: number }) {
  return (
    <div className="relative aspect-[4/5] w-[168px] shrink-0 overflow-hidden rounded-[14px] bg-[#eef3ee] ring-1 ring-black/[0.05]">
      {!reduce && (
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.85) 50%, transparent 70%)",
            backgroundSize: "220% 100%",
          }}
          animate={{ backgroundPositionX: ["120%", "-120%"] }}
          transition={{ duration: 1.1, repeat: 2, ease: "linear", delay: delay - 0.2 }}
        />
      )}
      <motion.img
        src={src}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover"
        initial={reduce ? false : { clipPath: "inset(100% 0 0 0)", scale: 1.08 }}
        animate={{ clipPath: "inset(0% 0 0 0)", scale: 1 }}
        transition={{ delay: delay + 0.9, duration: 1.1, ease: EASE }}
      />
      {!reduce && (
        <motion.div
          className="absolute inset-y-0 w-1/2"
          style={{
            background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.55), transparent)",
          }}
          initial={{ x: "-130%" }}
          animate={{ x: "260%" }}
          transition={{ delay: delay + 2.1, duration: 1.2, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2 — Reply: comments answered by themselves, in the brand's voice */
/* ------------------------------------------------------------------ */

const THREAD: {
  handle: string;
  initial: string;
  tint: string;
  comment: string;
  reply: string;
  /** When the comment lands; the reply follows. */
  at: number;
}[] = [
  {
    handle: "lina.k",
    initial: "L",
    tint: "#ffb38a",
    comment: "Is this okay for sensitive skin?",
    reply: "Yes! It's made for sensitive skin. The full ingredient list is in our bio.",
    at: 0.7,
  },
  {
    handle: "omar.builds",
    initial: "O",
    tint: "#8fc3ff",
    comment: "Do you ship to Dubai?",
    reply: "We do, delivery takes 3–5 days. Sent you the link in DMs.",
    at: 3.1,
  },
];

function ReplyScene({ reduce }: SceneProps) {
  return (
    <div className="relative">
      <motion.div {...enter(reduce, 0.05)}>
        <Card className="overflow-hidden">
          {/* header: the post, the network, the switch */}
          <div className="flex items-center gap-3 border-b border-black/[0.06] p-3.5">
            <img
              src={POST.sunscreen}
              alt=""
              draggable={false}
              className="size-10 shrink-0 rounded-[10px] object-cover ring-1 ring-black/[0.06]"
            />
            <div className="min-w-0 flex-1">
              <p className={cn("flex items-center gap-1.5 text-[13px] font-medium", INK)}>
                Inbox
                <BrandLogo name="instagram" brand size={12} />
              </p>
              <p className={cn("truncate text-[11px]", MUTED)}>Comments on “Skin tone, SPF 50”</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={cn("text-[11px] font-medium", INK)}>Auto-reply</span>
              <span
                className="relative h-[18px] w-[30px] rounded-full"
                style={{ background: GRAD }}
              >
                <span className="absolute right-[2px] top-[2px] size-[14px] rounded-full bg-white shadow" />
              </span>
            </div>
          </div>

          <div className="space-y-3.5 p-3.5">
            {THREAD.map((t) => (
              <ThreadItem key={t.handle} item={t} reduce={reduce} />
            ))}
          </div>
        </Card>
      </motion.div>

      <motion.div
        {...enter(reduce, 6.0, { opacity: 0, y: 18, scale: 0.95 }, 0.6)}
        className="absolute -bottom-6 left-1/2 z-10 -translate-x-1/2"
      >
        <div className="flex items-center gap-2.5 whitespace-nowrap rounded-full bg-[#16191b] py-2 pl-2 pr-4 text-[12.5px] font-medium text-white ring-1 ring-white/15 shadow-[0_14px_30px_-10px_rgba(14,60,40,0.6)]">
          <span
            className="grid size-6 place-items-center rounded-full"
            style={{ background: LIME, color: ON_LIME }}
          >
            <MessageCircle size={13} />
          </span>
          <CountUp to={38} delay={6.1} duration={1} reduce={reduce} /> comments answered today
        </div>
      </motion.div>
    </div>
  );
}

function ThreadItem({ item, reduce }: { item: (typeof THREAD)[number]; reduce: boolean }) {
  const typing = useAfter((item.at + 0.9) * 1000, reduce);
  const replied = useAfter((item.at + 2.0) * 1000, reduce);

  return (
    <div>
      <motion.div
        {...enter(reduce, item.at, { opacity: 0, x: -14 }, 0.5)}
        className="flex items-start gap-2.5"
      >
        <span
          className="grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-[#16191b]"
          style={{ background: item.tint }}
        >
          {item.initial}
        </span>
        <div className="min-w-0 flex-1">
          <div className="inline-block rounded-2xl rounded-tl-md bg-black/[0.045] px-3 py-2">
            <p className={cn("text-[11px] font-semibold", INK)}>@{item.handle}</p>
            <p className={cn("text-[12.5px] leading-[1.4]", INK)}>{item.comment}</p>
          </div>
          <div className={cn("mt-1 flex items-center gap-3 pl-1 text-[10.5px]", MUTED)}>
            <span>now</span>
            <motion.span
              className="inline-flex items-center gap-1"
              animate={
                replied && !reduce ? { color: ["#16191b8c", "#e0245e", "#e0245e"] } : undefined
              }
              transition={{ duration: 0.4 }}
              style={reduce ? { color: "#e0245e" } : undefined}
            >
              <Heart size={11} /> Liked
            </motion.span>
          </div>
        </div>
      </motion.div>

      {/* Mellox's answer, nested under the comment */}
      <div className="ml-9 mt-2 min-h-[30px]">
        <AnimatePresence mode="wait" initial={false}>
          {typing && !replied ? (
            <motion.div
              key="typing"
              className="flex items-center gap-2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
            >
              <MelloxAvatar size={22} />
              <span className="rounded-2xl rounded-tl-md bg-white px-3 py-1.5 ring-1 ring-black/[0.06]">
                <TypingDots />
              </span>
            </motion.div>
          ) : replied ? (
            <motion.div
              key="reply"
              className="flex items-start gap-2"
              initial={reduce ? false : { opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <MelloxAvatar size={22} />
              <div className="min-w-0 flex-1">
                <div
                  className="inline-block rounded-2xl rounded-tl-md px-3 py-2 ring-1 ring-[#2ee66b]/30"
                  style={{ background: "linear-gradient(135deg, #f4fde4, #e6fbf2)" }}
                >
                  <p className={cn("text-[12.5px] leading-[1.4]", INK)}>{item.reply}</p>
                </div>
                <motion.p
                  {...pop(reduce, 0.35)}
                  className="mt-1 inline-flex items-center gap-1 pl-1 text-[10.5px] font-semibold"
                  style={{ color: DEEP }}
                >
                  <Send size={10} /> Replied in 4s · in your voice
                </motion.p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Get found: AI visibility score and engine mentions         */
/* ------------------------------------------------------------------ */

const ENGINES: { key: BrandKey; name: string; value: number }[] = [
  { key: "openai", name: "ChatGPT", value: 82 },
  { key: "gemini", name: "Gemini", value: 71 },
  { key: "claude", name: "Claude", value: 76 },
  { key: "google", name: "Google", value: 90 },
];

function VisibilityScene({ reduce }: SceneProps) {
  const R = 46;
  const C = 2 * Math.PI * R;
  const score = 0.86;

  return (
    <div className="relative">
      <motion.div {...enter(reduce, 0.05)}>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className={cn("text-[13px] font-medium", INK)}>AI visibility</span>
            <motion.span
              {...pop(reduce, 2.2)}
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{ background: `${GREEN}24`, color: DEEP }}
            >
              <TrendingUp size={12} /> +24
            </motion.span>
          </div>

          <div className="mt-4 flex items-center gap-6">
            <div className="relative size-[116px] shrink-0">
              <svg viewBox="0 0 116 116" className="size-full -rotate-90">
                <defs>
                  <linearGradient id="auth-gauge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#d9f53a" />
                    <stop offset="100%" stopColor={GREEN} />
                  </linearGradient>
                </defs>
                <circle
                  cx="58"
                  cy="58"
                  r={R}
                  fill="none"
                  stroke="rgba(22,25,27,0.08)"
                  strokeWidth="9"
                />
                <motion.circle
                  cx="58"
                  cy="58"
                  r={R}
                  fill="none"
                  stroke="url(#auth-gauge)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  initial={{ strokeDashoffset: reduce ? C * (1 - score) : C }}
                  animate={{ strokeDashoffset: C * (1 - score) }}
                  transition={{ delay: 0.4, duration: 1.8, ease: EASE }}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  <div className={cn("text-[30px] font-semibold leading-none tracking-tight", INK)}>
                    <CountUp to={86} delay={0.4} duration={1.8} reduce={reduce} />
                  </div>
                  <div className={cn("mt-1 text-[10.5px]", MUTED)}>of 100</div>
                </div>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              {ENGINES.map((e, i) => (
                <motion.div
                  key={e.key}
                  {...enter(reduce, 0.5 + i * 0.14, { opacity: 0, x: 10 })}
                  className="flex items-center gap-2.5"
                >
                  <Logo name={e.key} size={11} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className={cn("text-[11.5px] font-medium", INK)}>{e.name}</span>
                      <motion.span {...pop(reduce, 1.9 + i * 0.14)}>
                        <span
                          className="grid size-3.5 place-items-center rounded-full"
                          style={{ background: LIME, color: ON_LIME }}
                        >
                          <Check size={9} />
                        </span>
                      </motion.span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: GRAD }}
                        initial={{ width: reduce ? `${e.value}%` : "0%" }}
                        animate={{ width: `${e.value}%` }}
                        transition={{ delay: 0.7 + i * 0.14, duration: 1.2, ease: EASE }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </Card>
      </motion.div>

      {/* An AI answer that names the brand */}
      <motion.div
        {...enter(reduce, 2.8, { opacity: 0, y: 16, scale: 0.96 }, 0.7)}
        className="relative z-10 -mt-3 ml-auto w-[86%]"
      >
        <Card className="p-3.5">
          <div className="flex items-center gap-2">
            <Logo name="openai" size={10} />
            <span className={cn("text-[11px] font-medium", MUTED)}>
              “best skincare for sensitive skin”
            </span>
          </div>
          <p className={cn("mt-2 text-[12.5px] leading-[1.45]", INK)}>
            A strong pick is{" "}
            <motion.mark
              className="rounded-[5px] px-1 font-semibold text-[#16191b]"
              initial={reduce ? false : { backgroundColor: "rgba(198,242,78,0)" }}
              animate={{ backgroundColor: "rgba(198,242,78,0.85)" }}
              transition={{ delay: 3.8, duration: 0.6 }}
            >
              your brand
            </motion.mark>
            , known for gentle, fragrance-free formulas.
          </p>
        </Card>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4 — Publish: the week fills itself with real posts            */
/* ------------------------------------------------------------------ */

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const POSTS: { day: number; slot: number; key: BrandKey; src: string }[] = [
  { day: 0, slot: 0, key: "instagram", src: POST.burger },
  { day: 1, slot: 1, key: "linkedin", src: POST.finance },
  { day: 2, slot: 0, key: "tiktok", src: POST.swim },
  { day: 2, slot: 2, key: "facebook", src: POST.shampoo },
  { day: 3, slot: 1, key: "instagram", src: POST.sunscreen },
  { day: 4, slot: 0, key: "linkedin", src: POST.wallet },
  { day: 5, slot: 2, key: "pinterest", src: POST.milk },
  { day: 6, slot: 1, key: "instagram", src: POST.classes },
];

function PublishScene({ reduce }: SceneProps) {
  return (
    <div className="relative">
      <motion.div {...enter(reduce, 0.05)}>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className={cn("inline-flex items-center gap-2 text-[13px] font-medium", INK)}>
              <Calendar size={15} /> This week
            </span>
            <span className={cn("text-[11px]", MUTED)}>Best times picked for you</span>
          </div>

          <div className="mt-3.5 grid grid-cols-7 gap-1.5">
            {DAYS.map((d, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <span className={cn("text-[10.5px] font-medium", MUTED)}>{d}</span>
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-[11px] font-semibold",
                    i === 2 ? "bg-[#c6f24e] text-[#16191b]" : INK,
                  )}
                >
                  {14 + i}
                </span>
                <div className="relative grid h-[186px] w-full grid-rows-3 gap-1.5 rounded-xl bg-black/[0.03] p-1">
                  {[0, 1, 2].map((slot) => {
                    const post = POSTS.find((p) => p.day === i && p.slot === slot);
                    const order = post ? POSTS.indexOf(post) : 0;
                    return (
                      <div
                        key={slot}
                        className="rounded-lg border border-dashed border-black/[0.08]"
                      >
                        {post && (
                          <motion.div
                            className="relative h-full overflow-hidden rounded-lg ring-1 ring-white/80 shadow-[0_6px_14px_-8px_rgba(14,60,40,0.55)]"
                            {...(reduce
                              ? { initial: false as const }
                              : {
                                  initial: { opacity: 0, y: -28, scale: 0.8 },
                                  animate: { opacity: 1, y: 0, scale: 1 },
                                  transition: {
                                    delay: 0.6 + order * 0.28,
                                    type: "spring" as const,
                                    stiffness: 320,
                                    damping: 20,
                                  },
                                })}
                          >
                            <img
                              src={post.src}
                              alt=""
                              draggable={false}
                              className="absolute inset-0 size-full object-cover"
                            />
                            <span className="absolute bottom-0.5 right-0.5">
                              <Logo name={post.key} size={6} />
                            </span>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      <motion.div
        {...enter(reduce, 3.4, { opacity: 0, y: 18, scale: 0.95 }, 0.6)}
        className="absolute -bottom-6 left-1/2 z-10 -translate-x-1/2"
      >
        <div className="flex items-center gap-2.5 whitespace-nowrap rounded-full bg-[#16191b] py-2 pl-2 pr-4 text-[12.5px] font-medium text-white ring-1 ring-white/15 shadow-[0_14px_30px_-10px_rgba(14,60,40,0.6)]">
          <span
            className="grid size-6 place-items-center rounded-full"
            style={{ background: LIME, color: ON_LIME }}
          >
            <Check size={13} />
          </span>
          8 posts scheduled
        </div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 5 — Grow: results come in                                     */
/* ------------------------------------------------------------------ */

const LINE = "M0 112 C 30 108, 50 96, 80 98 S 130 80, 160 74 S 210 58, 240 46 S 290 22, 320 14";
const AREA = `${LINE} L 320 140 L 0 140 Z`;

function GrowScene({ reduce }: SceneProps) {
  return (
    <div className="space-y-3">
      <motion.div {...enter(reduce, 0.05)}>
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <span className={cn("text-[12px]", MUTED)}>Reach · last 30 days</span>
              <div
                className={cn("mt-1 text-[30px] font-semibold leading-none tracking-tight", INK)}
              >
                <CountUp
                  to={48.2}
                  delay={0.3}
                  duration={1.8}
                  reduce={reduce}
                  format={(v) => `${v.toFixed(1)}K`}
                />
              </div>
            </div>
            <motion.span
              {...pop(reduce, 1.9)}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-semibold"
              style={{ background: `${GREEN}24`, color: DEEP }}
            >
              <TrendingUp size={12} /> +38%
            </motion.span>
          </div>

          <div className="relative">
            <svg viewBox="0 0 320 140" className="mt-4 h-[132px] w-full overflow-visible">
              <defs>
                <linearGradient id="auth-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={GREEN} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={GREEN} stopOpacity="0" />
                </linearGradient>
              </defs>
              {[35, 70, 105].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="320"
                  y1={y}
                  y2={y}
                  stroke="rgba(22,25,27,0.08)"
                  strokeDasharray="3 4"
                />
              ))}
              <motion.path
                d={AREA}
                fill="url(#auth-area)"
                initial={{ opacity: reduce ? 1 : 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2, duration: 1 }}
              />
              <motion.path
                d={LINE}
                fill="none"
                stroke={GREEN}
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.3, duration: 1.8, ease: EASE }}
              />
              <motion.g {...pop(reduce, 2.0)}>
                {!reduce && (
                  <motion.circle
                    cx="320"
                    cy="14"
                    r="6"
                    fill={GREEN}
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    initial={{ scale: 1, opacity: 0 }}
                    animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
                    transition={{ delay: 2.1, duration: 1.6, repeat: Infinity }}
                  />
                )}
                <circle cx="320" cy="14" r="5" fill="#ffffff" stroke={GREEN} strokeWidth="2.5" />
              </motion.g>
            </svg>

            {/* the post that did best, pinned on the curve */}
            <motion.div
              {...enter(reduce, 2.4, { opacity: 0, y: 10, scale: 0.9 }, 0.6)}
              className="absolute left-[34%] top-0 flex items-center gap-2 rounded-xl bg-white py-1.5 pl-1.5 pr-3 ring-1 ring-black/[0.06] shadow-[0_10px_24px_-12px_rgba(14,60,40,0.5)]"
            >
              <img
                src={POST.swim}
                alt=""
                draggable={false}
                className="size-8 rounded-lg object-cover"
              />
              <div>
                <p className={cn("text-[10.5px] font-semibold leading-tight", INK)}>Top post</p>
                <p className={cn("text-[10px] leading-tight", MUTED)}>12.4K views</p>
              </div>
            </motion.div>
          </div>
        </Card>
      </motion.div>

      <div className="grid grid-cols-2 gap-3">
        <MiniStat
          reduce={reduce}
          delay={1.0}
          label="Clicks"
          to={3.1}
          unit="K"
          bars={[30, 42, 38, 60, 72, 88]}
        />
        <MiniStat
          reduce={reduce}
          delay={1.2}
          label="AI mentions"
          to={212}
          bars={[20, 34, 48, 52, 70, 94]}
        />
      </div>
    </div>
  );
}

function MiniStat({
  reduce,
  delay,
  label,
  to,
  unit = "",
  bars,
}: {
  reduce: boolean;
  delay: number;
  label: string;
  to: number;
  unit?: string;
  bars: number[];
}) {
  return (
    <motion.div {...enter(reduce, delay, { opacity: 0, y: 14 })}>
      <Card className="flex items-end justify-between p-4">
        <div>
          <span className={cn("text-[11.5px]", MUTED)}>{label}</span>
          <div className={cn("mt-1 text-[20px] font-semibold leading-none tracking-tight", INK)}>
            <CountUp
              to={to}
              delay={delay + 0.2}
              reduce={reduce}
              format={(v) => (unit ? `${v.toFixed(1)}${unit}` : Math.round(v).toString())}
            />
          </div>
        </div>
        <div className="flex h-9 items-end gap-[3px]">
          {bars.map((h, i) => (
            <motion.span
              key={i}
              className="w-[5px] origin-bottom rounded-full"
              style={{
                height: `${h}%`,
                background: i === bars.length - 1 ? GREEN : "rgba(22,25,27,0.12)",
              }}
              initial={{ scaleY: reduce ? 1 : 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: delay + 0.3 + i * 0.07, duration: 0.5, ease: EASE }}
            />
          ))}
        </div>
      </Card>
    </motion.div>
  );
}
