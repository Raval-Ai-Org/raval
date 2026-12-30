"use client";
// IdeaSwipeDeck — ideas one card at a time, each drawn as the post it could be
// (IdeaVisual). Drag or press → to save, ← to skip, Enter to make the top one.
// It opens full at once: ideas kept in this browser and free starters. A model
// writes new ones only when few written ideas are left, or on "More ideas".
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, Heart, RefreshCw, RotateCcw, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { duration, ease } from "@/lib/motion";
import { cachedIdeas, loadIdeas } from "@/lib/studio/idea-cache";
import { STUDIO_FORMATS, type StudioType } from "@/lib/studio/formats";
import type { StudioIdea } from "@/lib/studio/ideas";
import type { IdeaVisualPlan } from "@/lib/studio/idea-visuals";
import {
  addIdeas,
  joinIdeas,
  newDeck,
  persistDeck,
  readSavedIdeas,
  readSkippedIdeas,
  swipe,
  swipeFromDrag,
  undoSwipe,
  unsave,
  type Deck,
  type DeckAction,
} from "@/lib/studio/idea-deck";
import { IdeaVisual, useIdeaVisuals, type IdeaLook } from "./IdeaVisual";

/** Fewer written ideas than this left: new ones are asked for. */
const FEW = 3;
const NO_IDEAS: StudioIdea[] = [];

export function IdeaSwipeDeck({
  open,
  onOpenChange,
  workspaceId,
  type,
  look,
  starters = NO_IDEAS,
  onPick,
  fixtureIdeas,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  type?: StudioType;
  /** The brand's colours and logo, for the cards. */
  look: IdeaLook;
  /** Free ideas shown at once, before any written ones (`starterIdeas`). */
  starters?: StudioIdea[];
  /** Make this idea: fills the brief. */
  onPick: (idea: StudioIdea) => void;
  /** Preview/testing: these instead of calling the API. */
  fixtureIdeas?: StudioIdea[];
}) {
  const reduce = useReducedMotion();
  const [deck, setDeck] = useState<Deck>(() => {
    const written = fixtureIdeas ?? cachedIdeas(workspaceId, type)?.ideas ?? [];
    const own = newDeck(written, readSavedIdeas(workspaceId), readSkippedIdeas(workspaceId));
    return addIdeas(own, starters);
  });
  const [writing, setWriting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [exit, setExit] = useState<DeckAction>("skip");
  const plans = useIdeaVisuals(deck.queue);

  // New ideas are a model call, so they are asked for only when this browser
  // has few written ones left to swipe. They slip in under the cards in sight.
  useEffect(() => {
    if (!open || fixtureIdeas) return;
    const kept = cachedIdeas(workspaceId, type);
    const left = newDeck(
      kept?.ideas ?? [],
      readSavedIdeas(workspaceId),
      readSkippedIdeas(workspaceId),
    ).queue.length;
    if (left >= FEW) return;
    let cancelled = false;
    setWriting(true);
    setFailed(false);
    // Not aborted on close: the request is shared and its answer is kept.
    loadIdeas(workspaceId, type)
      .then((ideas) => !cancelled && setDeck((d) => joinIdeas(d, ideas)))
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setWriting(false));
    return () => {
      cancelled = true;
    };
  }, [open, workspaceId, type, fixtureIdeas, attempt]);

  const update = useCallback(
    (next: Deck) => {
      setDeck(next);
      if (!fixtureIdeas) persistDeck(workspaceId, next);
    },
    [workspaceId, fixtureIdeas],
  );
  const act = useCallback(
    (action: DeckAction) => {
      setExit(action);
      update(swipe(deck, action));
    },
    [deck, update],
  );
  const make = useCallback(
    (idea: StudioIdea) => {
      onPick(idea);
      onOpenChange(false);
    },
    [onPick, onOpenChange],
  );
  const more = async () => {
    setWriting(true);
    setFailed(false);
    try {
      const ideas = await loadIdeas(workspaceId, type, { refresh: true });
      setDeck((d) => addIdeas(d, ideas));
    } catch {
      setFailed(true);
      toast.error("Couldn't get more ideas. Please try again.");
    } finally {
      setWriting(false);
    }
  };

  const top = deck.queue[0];
  const cards = useMemo(() => deck.queue.slice(0, 3).reverse(), [deck.queue]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input,textarea")) return;
      if (e.key === "ArrowRight" && top) act("save");
      else if (e.key === "ArrowLeft" && top) act("skip");
      else if (e.key === "Enter" && top && !(e.target as HTMLElement)?.closest("button")) make(top);
      else if ((e.key === "z" || e.key === "Backspace") && deck.last) update(undoSwipe(deck));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, top, act, make, deck, update]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] gap-0 overflow-hidden p-0 sm:p-0">
        <div className="flex h-14 items-center gap-1.5 pl-6 pr-14">
          <DialogTitle className="text-[17px] font-semibold sm:text-[17px]">
            <span className="sr-only">Swipe through ideas</span>
            <span aria-hidden>Ideas for you</span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Right to save, left to skip. Make the one you like.
          </DialogDescription>
          <span className="ml-auto" />
          {deck.last ? (
            <button
              type="button"
              onClick={() => update(undoSwipe(deck))}
              aria-label="Undo last swipe"
              title="Undo"
              className="grid size-9 max-md:size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-[var(--ds-well-bg)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="size-4" />
            </button>
          ) : null}
          {deck.saved.length ? (
            <button
              type="button"
              aria-expanded={showSaved}
              onClick={() => setShowSaved((v) => !v)}
              className="inline-flex h-8 max-md:h-10 items-center rounded-full bg-[var(--ds-well-bg)] px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Saved · {deck.saved.length}
            </button>
          ) : null}
        </div>

        {showSaved && deck.saved.length ? (
          <ul
            className="mx-4 mb-3 max-h-40 space-y-0.5 overflow-y-auto rounded-2xl bg-[var(--ds-well-bg)] p-1.5"
            aria-label="Saved ideas"
          >
            {deck.saved.map((idea) => (
              <li key={idea.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => make(idea)}
                  className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 text-left text-[13.5px] font-medium hover:bg-[var(--ds-card-bg)]"
                >
                  <span className="truncate">{idea.title}</span>
                  <ArrowRight className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
                </button>
                <button
                  type="button"
                  onClick={() => update(unsave(deck, idea.id))}
                  aria-label={`Remove saved idea: ${idea.title}`}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-[var(--ds-card-bg)] hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {/* The card's true shape, with the same room on both sides; the two
            behind it peek out below. Short screens get a smaller card. */}
        <div
          className="relative mx-auto mb-10 aspect-[4/5] w-[min(calc(100%-4rem),calc((100dvh-17rem)*0.8))]"
          data-testid="idea-deck"
        >
          {top ? (
            <AnimatePresence initial={false} custom={exit}>
              {cards.map((idea) => {
                const plan = plans.get(idea.id);
                return plan ? (
                  <SwipeCard
                    key={idea.id}
                    idea={idea}
                    plan={plan}
                    look={look}
                    depth={deck.queue.indexOf(idea)}
                    reduce={!!reduce}
                    onSwipe={act}
                  />
                ) : null;
              })}
            </AnimatePresence>
          ) : (
            <div className="grid h-full place-items-center rounded-[24px] bg-[var(--ds-well-bg)] p-6 text-center">
              <div className="space-y-4">
                <p role="status" className="text-[17px] font-semibold tracking-[-0.02em]">
                  {writing
                    ? "Mox is writing new ideas"
                    : failed
                      ? "Ideas didn't load"
                      : "You've seen them all"}
                </p>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => (failed ? setAttempt((n) => n + 1) : void more())}
                  disabled={writing || !!fixtureIdeas}
                >
                  <RefreshCw className={cn("size-4", writing && "animate-spin")} />
                  {failed ? "Try again" : "More ideas"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* One line on what it is; the picture says the rest. */}
        <p className="flex h-6 items-center justify-center gap-2 px-6 text-[13px] text-muted-foreground">
          {top ? (
            <>
              <span className="shrink-0 font-semibold text-foreground">
                {STUDIO_FORMATS[top.type].label}
              </span>
              {top.why ? <span className="truncate">{top.why}</span> : null}
            </>
          ) : null}
        </p>

        <div className="flex items-center gap-3 px-6 pb-6 pt-4">
          <RoundButton label="Skip" onClick={() => act("skip")} disabled={!top}>
            <X className="size-5" />
          </RoundButton>
          <button
            type="button"
            disabled={!top}
            onClick={() => top && make(top)}
            className="ds-grad-pill inline-flex h-12 flex-1 items-center justify-center rounded-full text-[15px] font-semibold transition active:scale-[0.98] disabled:opacity-40"
          >
            Make this
          </button>
          <RoundButton label="Save" onClick={() => act("save")} disabled={!top} solid>
            <Heart className="size-5" />
          </RoundButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** How far a swiped card flies: past the edge of the window. */
const AWAY = 460;

/**
 * One card, on top or waiting behind. The same element all the way up the
 * stack, so its picture is already drawn when it reaches the top.
 */
function SwipeCard({
  idea,
  plan,
  look,
  depth,
  reduce,
  onSwipe,
}: {
  idea: StudioIdea;
  plan: IdeaVisualPlan;
  look: IdeaLook;
  depth: number;
  reduce: boolean;
  onSwipe: (action: DeckAction) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-5, 0, 5]);
  const saveOpacity = useTransform(x, [20, 100], [0, 1]);
  const skipOpacity = useTransform(x, [-100, -20], [1, 0]);
  const top = depth === 0;
  const onDragEnd = (_: unknown, info: PanInfo) => {
    const action = swipeFromDrag(info.offset.x, info.velocity.x);
    if (action) onSwipe(action);
  };
  const mark =
    "pointer-events-none absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-[0_10px_30px_rgb(0_0_0/0.25)]";
  return (
    <motion.div
      className={cn(
        "absolute inset-0 origin-bottom touch-pan-y",
        top ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
      )}
      style={{ x, rotate: reduce ? 0 : rotate, zIndex: 3 - depth }}
      drag={top ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.7}
      onDragEnd={onDragEnd}
      initial={{ scale: 0.88, y: 26, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.06, y: depth * 13, opacity: 1 }}
      variants={{
        exit: (action: DeckAction) =>
          reduce
            ? { opacity: 0, transition: { duration: duration.fast } }
            : {
                x: action === "save" ? AWAY : -AWAY,
                opacity: 0,
                zIndex: 4,
                transition: { duration: 0.34, ease: ease.emphasized, zIndex: { duration: 0 } },
              },
      }}
      exit="exit"
      transition={{ duration: duration.medium, ease: ease.emphasized }}
      {...(top
        ? { role: "group", "aria-roledescription": "idea card", "aria-label": idea.title }
        : { "aria-hidden": true })}
    >
      <IdeaVisual
        idea={idea}
        plan={plan}
        look={look}
        className="size-full select-none rounded-[24px] shadow-[0_1px_2px_rgb(0_0_0/0.08),0_18px_40px_-20px_rgb(0_0_0/0.35)]"
      />
      {top ? (
        <>
          <motion.span
            aria-hidden
            style={{ opacity: saveOpacity }}
            className={cn(mark, "bg-foreground text-background")}
          >
            <Heart className="size-8" />
          </motion.span>
          <motion.span
            aria-hidden
            style={{ opacity: skipOpacity }}
            className={cn(mark, "bg-white text-[#16181a]")}
          >
            <X className="size-8" />
          </motion.span>
        </>
      ) : null}
    </motion.div>
  );
}

function RoundButton({
  children,
  label,
  onClick,
  disabled,
  solid,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  solid?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full transition active:scale-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        solid
          ? "bg-foreground text-background hover:opacity-90"
          : "border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] text-foreground hover:bg-[var(--ds-well-bg)]",
      )}
    >
      {children}
    </button>
  );
}
