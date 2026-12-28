"use client";
// BrainCharacter — a brain as its own character, acting: the artist (Brand),
// the shopper (Audience), the detective (Competitors), the analyst (Market).
// It dances, then does its own work, in turn; the still and both films are made
// by scripts/brain-characters.py and leave room for a whole dance, so the
// character fills about 63% of its box and is never cut. Alone, it acts when it arrives, rests, and
// acts again. In a group give each a `cue` from `useTurns` and `rest="cue"`, so
// one acts at a time and the others stand still. For anything under about 60px
// use BrainMark, which is the still.
import { MatteFilm } from "@/components/brand/MatteFilm";
import { BRAIN_META, type BrainId } from "@/lib/brain/brain";
import { cn } from "@/lib/utils";

/** How long each rests between two performances. */
const REST_MS: Record<BrainId, number> = {
  brand: 3600,
  audience: 4600,
  competitors: 4100,
  market: 5200,
};

export function BrainCharacter({
  brain,
  cue = 0,
  busy = false,
  rest = "own",
  muted = false,
  shadow = true,
  className,
}: {
  brain: BrainId;
  /** Change it to make it act now (a hover, new news). */
  cue?: number;
  /** Work is running here: it hardly rests. */
  busy?: boolean;
  /** "cue": it acts only when `cue` changes (it is one of a group). */
  rest?: "own" | "cue";
  /** Nothing in this brain yet: it waits, still and pale. */
  muted?: boolean;
  shadow?: boolean;
  /** Give it a width; it is always square. */
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-brain-character={brain}
      className={cn("relative block aspect-square select-none", className)}
    >
      {shadow && (
        <span
          className="absolute inset-x-[30%] bottom-[11%] h-[5%] rounded-[50%] blur-[6px]"
          style={{
            background: `color-mix(in srgb, ${BRAIN_META[brain].color} 45%, #000)`,
            opacity: muted ? 0.1 : 0.26,
          }}
        />
      )}
      <span className={cn("absolute inset-0 block", muted && "opacity-45 grayscale-[0.65]")}>
        {muted ? (
          <img
            src={`/brains/${brain}.webp`}
            alt=""
            draggable={false}
            decoding="async"
            className="absolute inset-0 size-full object-contain"
          />
        ) : (
          <MatteFilm
            film={[`/brains/film/${brain}-dance.mp4`, `/brains/film/${brain}.mp4`]}
            still={`/brains/${brain}.webp`}
            frame={400}
            restMs={rest === "cue" ? null : busy ? 500 : REST_MS[brain]}
            delayMs={350}
            cue={cue}
          />
        )}
      </span>
    </span>
  );
}
