"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrainMark } from "@/components/app/brain/BrainMark";
import type { BrainId } from "@/lib/brain/brain";
import { cn } from "@/lib/utils";

/**
 * The brain behind a reply as a live presence (one at a time, `replyBrain`):
 * still when idle, a slow breathing orbit and a hop while the reply is written.
 */
export function MelloxPulse({
  active,
  brain = "brand",
  className,
}: {
  active: boolean;
  brain?: BrainId;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("mx-pulse relative grid size-7 shrink-0 place-items-center", className)}
      data-active={active ? "true" : "false"}
    >
      <motion.span
        className="mx-pulse__orbit absolute inset-0 rounded-full"
        // Orbit and breathing are loading signals, so they keep going with reduced motion.
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={active ? { duration: 2.4, ease: "linear", repeat: Infinity } : {}}
      />
      <motion.span
        className="mx-pulse__core relative grid place-items-center"
        animate={active ? { scale: [1, 0.92, 1] } : { scale: 1 }}
        transition={active ? { duration: 1.6, ease: "easeInOut", repeat: Infinity } : {}}
      >
        <BrainMark brain={brain} size={28} active={active} still />
      </motion.span>
    </span>
  );
}

const LABELS = ["Thinking", "Reading your brand", "Putting it together"];

/** Shown between sending and the first words of the reply. */
export function ThinkingIndicator({ label, brain }: { label?: string; brain?: BrainId }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (label) return;
    const t = window.setInterval(() => setI((n) => Math.min(n + 1, LABELS.length - 1)), 2600);
    return () => window.clearInterval(t);
  }, [label]);
  const text = label ?? LABELS[i];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-center gap-2.5 py-1"
      role="status"
      aria-live="polite"
    >
      <MelloxPulse active brain={brain} />
      <span className="relative h-5 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={text}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="mx-shimmer block text-[14px] font-medium leading-5"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.div>
  );
}
