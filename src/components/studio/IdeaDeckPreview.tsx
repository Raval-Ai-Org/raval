"use client";

// The deck on Home's Swipe ideas card: the brand's next ideas as drawn cards,
// swiping by one at a time. It goes round once and rests; pointing at the card
// turns it on again.
import { useEffect, useState } from "react";
import type { StudioIdea } from "@/lib/studio/ideas";
import { cn } from "@/lib/utils";
import { IdeaVisual, useIdeaVisuals, type IdeaLook } from "./IdeaVisual";

const TURN_MS = 3400;

export function IdeaDeckPreview({
  ideas,
  look,
  className,
}: {
  ideas: StudioIdea[];
  look: IdeaLook;
  className?: string;
}) {
  const plans = useIdeaVisuals(ideas);
  const [at, setAt] = useState(0);
  const [over, setOver] = useState(false);
  const n = ideas.length;

  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let turns = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      turns += 1;
      setAt((i) => i + 1);
      if (turns >= n && !over) window.clearInterval(timer);
    }, TURN_MS);
    return () => window.clearInterval(timer);
  }, [n, over]);

  return (
    <span
      aria-hidden
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      className={cn("relative block", className)}
    >
      {ideas.map((idea, i) => {
        // 0 is on top, 1 and 2 wait behind it, n-1 has just been swiped away.
        const place = n ? (i - (at % n) + n) % n : 0;
        const gone = n > 3 && place === n - 1;
        const plan = plans.get(idea.id);
        if (!plan || (place > 2 && !gone)) return null;
        return (
          <span
            key={idea.id}
            className="absolute inset-0 origin-bottom transition-[transform,opacity] duration-500 ease-[var(--ds-ease)] motion-reduce:transition-none"
            style={{
              zIndex: gone ? 4 : 3 - place,
              opacity: gone ? 0 : 1,
              transform: gone
                ? "translateX(55%)"
                : `translateY(${place * 3.6}%) scale(${1 - place * 0.075})`,
            }}
          >
            <IdeaVisual
              idea={idea}
              plan={plan}
              look={look}
              className="size-full rounded-[18px] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-12px_rgb(0_0_0/0.28)] ring-1 ring-inset ring-black/[0.05]"
            />
          </span>
        );
      })}
    </span>
  );
}
