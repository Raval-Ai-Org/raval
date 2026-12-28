"use client";

// Mox acting: a real 3D performance per mood (laughing, looking around, amazed,
// worried, nodding off), cut out so he can stand on anything. The film ends on
// its own still and rests between performances (MatteFilm). Films:
// scripts/mox-moods.py.

import { AnimatePresence, motion } from "framer-motion";
import type { MoxMoodName } from "@/lib/billing/gauge";
import { cn } from "@/lib/utils";
import { MatteFilm } from "../MatteFilm";

/** How long Mox rests between two performances. */
const REST_MS: Record<MoxMoodName, number> = {
  full: 9000,
  calm: 7000,
  wow: 1500,
  low: 6000,
  empty: 4000,
};

export function MoxMood({
  mood,
  cue = 0,
  className,
}: {
  mood: MoxMoodName;
  /** Change it to make Mox act now (a hover, a new balance). */
  cue?: number;
  className?: string;
}) {
  return (
    <span aria-hidden data-mood={mood} className={cn("relative block select-none", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={mood}
          className="absolute inset-0 block origin-bottom"
          initial={{ opacity: 0, scale: 0.9, y: "6%" }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ type: "spring", stiffness: 260, damping: 20, opacity: { duration: 0.2 } }}
        >
          <MatteFilm
            film={`/brand/mox/moods/${mood}.mp4`}
            still={`/brand/mox/moods/${mood}.webp`}
            frame={288}
            restMs={REST_MS[mood]}
            cue={cue}
          />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
