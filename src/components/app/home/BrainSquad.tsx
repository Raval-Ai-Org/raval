"use client";
// The four brains as phone Home's hello: a symmetrical little group, the inner
// two standing higher. They come in from both sides, then act one at a time.
import { motion } from "framer-motion";
import { BrainCharacter } from "@/components/app/brain/BrainCharacter";
import { useTurns } from "@/components/app/brain/use-turns";
import { BRAINS } from "@/lib/brain/brain";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";

const ALL = [true, true, true, true];

export function BrainSquad({ className }: { className?: string }) {
  const reduce = useReducedMotionSafe();
  const turns = useTurns(ALL);
  return (
    <div aria-hidden className={cn("flex w-full max-w-[360px] justify-center", className)}>
      {BRAINS.map((brain, i) => {
        const outer = i === 0 || i === 3;
        return (
          <motion.div
            key={brain}
            // A character fills about 63% of its box, so neighbours overlap the air.
            className={cn("-mx-2 w-[28%] min-w-0", outer && "translate-y-3")}
            initial={reduce ? false : { opacity: 0, x: i < 2 ? -36 : 36, scale: 0.7 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ delay: outer ? 0.18 : 0.05, type: "spring", stiffness: 220, damping: 18 }}
          >
            <BrainCharacter brain={brain} rest="cue" cue={turns[i]} className="w-full" />
          </motion.div>
        );
      })}
    </div>
  );
}
