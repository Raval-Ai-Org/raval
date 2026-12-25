"use client";

// "This or that": two real posts, tap the better one. The winners become the
// brand's styles, only when the person presses the button at the end. Rules in
// src/lib/inspo/style-game.ts. Arrow keys work too.
import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, RotateCcw, X } from "@/components/icons";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { dsFocus, dsGhostBtn, dsIconBtn, dsPrimaryBtn } from "@/components/app/surface/buttons";
import { pictureStyleById, type PictureStyleId } from "@/lib/brand-look/picture-styles";
import {
  chooseStyle,
  gameProgress,
  gameStyles,
  startStyleGame,
  type StyleGame as Game,
} from "@/lib/inspo/style-game";
import { celebrate } from "@/lib/celebrate";
import { cn } from "@/lib/utils";
import { EASE } from "./parts";

const PAIR_SIZES = "(min-width: 1024px) 280px, 45vw";

/** The final shows another post in the same style, so it is the style that wins
 * and not one lucky picture. */
function pictureFor(id: PictureStyleId, round: Game["round"]): string {
  const examples = pictureStyleById(id)?.examples ?? [];
  return (round === "final" ? examples[1] : undefined) ?? examples[0] ?? "";
}

/** Long enough to see the pick land, short enough to keep the pace. */
const LAND_MS = 420;

export function StyleGame({
  suited,
  onTry,
  onUse,
  onClose,
}: {
  suited: readonly PictureStyleId[];
  /** The style being looked at, for the live preview. */
  onTry: (id: PictureStyleId | null) => void;
  onUse: (ids: PictureStyleId[]) => void;
  onClose: () => void;
}) {
  const [game, setGame] = React.useState<Game>(() => startStyleGame(suited, Date.now()));
  const [history, setHistory] = React.useState<Game[]>([]);
  const [picked, setPicked] = React.useState<PictureStyleId | "none" | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    root.current?.focus({ preventScroll: true });
    // Bring the whole game on screen, question included.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    return () => {
      if (timer.current) clearTimeout(timer.current);
      onTry(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pair = game.pairs[game.index];
  const result = gameStyles(game);

  const choose = (id: PictureStyleId | null) => {
    if (picked || game.round === "done") return;
    setPicked(id ?? "none");
    if (id) onTry(id);
    timer.current = setTimeout(
      () => {
        const next = chooseStyle(game, id);
        setHistory((h) => [...h, game]);
        setGame(next);
        setPicked(null);
        if (next.round === "done") {
          onTry(gameStyles(next)[0] ?? null);
          if (gameStyles(next).length) celebrate({ y: 0.4 });
        }
      },
      id ? LAND_MS : 120,
    );
  };
  const back = () => {
    const last = history[history.length - 1];
    if (!last || picked) return;
    setHistory(history.slice(0, -1));
    setGame(last);
    onTry(null);
  };
  const again = () => {
    setGame(startStyleGame(suited, Date.now()));
    setHistory([]);
    onTry(null);
    root.current?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-testid="style-game"
      role="group"
      aria-label="This or that"
      className="scroll-mt-16 outline-none"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        } else if (pair && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          e.preventDefault();
          choose(pair[e.key === "ArrowLeft" ? 0 : 1]);
        }
      }}
    >
      <div className="flex items-center gap-3">
        <MoxFace mood={game.round === "done" ? "excited" : picked ? "wow" : "happy"} size={40} />
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold" aria-live="polite">
            {game.round === "done"
              ? result.length
                ? "This is your style"
                : "None of these, then"
              : game.round === "final"
                ? "Final round: which is more you?"
                : "Which is more you?"}
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--ds-well-bg-hover)]"
            role="progressbar"
            aria-label="Game progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(gameProgress(game) * 100)}
          >
            <motion.div
              className="h-full origin-left rounded-full [background:var(--mox-gradient)]"
              initial={false}
              animate={{ scaleX: Math.max(0.03, gameProgress(game)) }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
            />
          </div>
        </div>
        <button type="button" aria-label="Close the game" className={dsIconBtn} onClick={onClose}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {game.round !== "done" && pair ? (
          <motion.div
            key={`${game.round}-${game.index}`}
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -28 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="mt-4 grid min-h-[220px] grid-cols-2 items-center gap-3 sm:min-h-[calc(max(200px,38vh)+28px)] sm:gap-4"
          >
            {pair.map((id) => {
              const s = pictureStyleById(id);
              if (!s) return null;
              const on = picked === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  aria-label={`Pick ${s.label}`}
                  onClick={() => choose(id)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && !picked && onTry(id)}
                  whileHover={picked ? undefined : { y: -4 }}
                  whileTap={{ scale: 0.97 }}
                  animate={
                    picked
                      ? on
                        ? { scale: 1.03, opacity: 1 }
                        : { scale: 0.94, opacity: 0.35 }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                  className={cn(
                    "relative mx-auto block w-fit rounded-[16px] text-left hover:bg-transparent!",
                    dsFocus,
                  )}
                >
                  <span
                    className={cn(
                      "mx-auto block w-fit overflow-hidden rounded-[16px] ring-1 ring-[var(--ds-tile-border)]",
                      on && "ring-[3px] ring-foreground",
                    )}
                  >
                    <Image
                      src={pictureFor(id, game.round)}
                      alt=""
                      width={640}
                      height={640}
                      priority
                      sizes={PAIR_SIZES}
                      className="block h-auto max-h-[max(200px,38vh)] w-auto max-w-full"
                    />
                  </span>
                  <span className="mt-2 block text-center text-[13px] font-semibold">
                    {s.label}
                  </span>
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ type: "spring", stiffness: 520, damping: 20 }}
                        className="absolute left-1/2 top-[44%] -ml-7 -mt-7 grid size-14 place-items-center rounded-full bg-foreground text-background"
                      >
                        <Check className="size-6" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mt-4"
          >
            {result.length ? (
              <div className="grid grid-cols-3 items-end gap-3">
                {result.map((id, i) => {
                  const s = pictureStyleById(id);
                  return s ? (
                    <motion.button
                      key={id}
                      type="button"
                      aria-label={`Show ${s.label}`}
                      onClick={() => onTry(id)}
                      initial={{ opacity: 0, y: 26, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 24,
                        delay: 0.1 + i * 0.12,
                      }}
                      className={cn(
                        "block w-fit self-start rounded-[14px] text-left hover:bg-transparent!",
                        dsFocus,
                      )}
                    >
                      <span className="block w-fit overflow-hidden rounded-[14px] ring-1 ring-[var(--ds-tile-border)]">
                        <Image
                          src={s.examples[0]}
                          alt=""
                          width={640}
                          height={640}
                          sizes="(min-width: 1024px) 180px, 30vw"
                          className="block h-auto max-h-[max(180px,30vh)] w-auto max-w-full"
                        />
                      </span>
                      <span className="mt-2 block text-[13px] font-semibold leading-tight">
                        {s.label}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">
                        {s.line}
                      </span>
                    </motion.button>
                  ) : null;
                })}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                Mox will keep choosing for you, or play again with new pictures.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* The next two are loaded ahead, so a tap never waits for a picture. */}
      <span className="hidden" aria-hidden>
        {(game.pairs[game.index + 1] ?? []).map((id) => (
          <Image
            key={id}
            src={pictureFor(id, game.round)}
            alt=""
            width={640}
            height={640}
            loading="eager"
            sizes={PAIR_SIZES}
          />
        ))}
      </span>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {game.round === "done" ? (
          <>
            {result.length > 0 && (
              <button
                type="button"
                className={cn(dsPrimaryBtn, "h-10 px-5 text-[13.5px]")}
                onClick={() => onUse(result)}
              >
                <Check className="h-4 w-4" />
                {result.length === 1 ? "Use this style" : `Use these ${result.length} styles`}
              </button>
            )}
            <button
              type="button"
              className={cn(dsGhostBtn, "h-10 px-4 text-[13px]")}
              onClick={again}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Play again
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={cn(dsGhostBtn, "h-9 px-4 text-[13px]")}
              disabled={!history.length || !!picked}
              onClick={back}
            >
              Back
            </button>
            <button
              type="button"
              className={cn(dsGhostBtn, "h-9 px-4 text-[13px]")}
              disabled={!!picked}
              onClick={() => choose(null)}
            >
              Neither
            </button>
          </>
        )}
      </div>
    </div>
  );
}
