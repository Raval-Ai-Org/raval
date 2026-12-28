"use client";
// BrainMark — a brain's character at icon size: the real 3D still
// (public/brains/<brain>-s.webp), and under 14px its one-colour glyph
// (public/brains/*.svg), where a picture would only be a smudge. They pop in,
// and hop softly while a brain has something new. Reduced motion draws them
// still. Big and acting: BrainCharacter.
import { motion } from "framer-motion";
import { BRAINS, BRAIN_META, type BrainId } from "@/lib/brain/brain";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { cn } from "@/lib/utils";

/** Below this a picture is a smudge: the glyph takes over. */
const GLYPH_BELOW = 14;

/** Each character as one flat shape. */
const GLYPH: Record<BrainId, string> = {
  brand: "/brains/brand.svg",
  audience: "/brains/customer.svg",
  competitors: "/brains/competitor.svg",
  market: "/brains/market.svg",
};

export function BrainMark({
  brain,
  size = 24,
  active = false,
  muted = false,
  delay = 0,
  className,
  still = false,
}: {
  brain: BrainId;
  size?: number;
  /** Something new here: it hops. */
  active?: boolean;
  /** Nothing in this brain yet: drawn faint. */
  muted?: boolean;
  /** Seconds before it arrives. */
  delay?: number;
  className?: string;
  /** Drawn at once, with no entrance: an icon is never a gap while a page loads. */
  still?: boolean;
}) {
  const reduce = useReducedMotionSafe();
  const glyph = size < GLYPH_BELOW;
  const url = glyph ? `url(${GLYPH[brain]})` : `url(/brains/${brain}-s.webp)`;
  return (
    <motion.span
      aria-hidden
      className={cn(
        "inline-block shrink-0 transition-opacity duration-300",
        muted && (glyph ? "opacity-35" : "opacity-50 grayscale-[0.7]"),
        className,
      )}
      style={{
        width: size,
        height: size,
        ...(glyph
          ? {
              backgroundColor: BRAIN_META[brain].color,
              WebkitMask: `${url} center / contain no-repeat`,
              mask: `${url} center / contain no-repeat`,
            }
          : { background: `${url} center / contain no-repeat` }),
      }}
      initial={reduce || still ? false : { opacity: 0, scale: 0.6 }}
      animate={
        active && !reduce
          ? { opacity: 1, scale: [1, 0.94, 1.06, 1], y: ["0%", "4%", "-14%", "0%"] }
          : { opacity: 1, scale: 1, y: "0%" }
      }
      transition={
        active && !reduce
          ? { duration: 0.7, repeat: Infinity, repeatDelay: 1.6, delay, ease: "easeInOut" }
          : { duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }
      }
    />
  );
}

/**
 * The Brain itself: the four characters in a 2×2. Used as the section's icon in the
 * sidebar, the window header and the Coach pill. `news` lights up the marks
 * that have something new.
 */
export function BrainIcon({
  className,
  size,
  news,
}: {
  className?: string;
  size?: number;
  /** strokeWidth is accepted (and ignored) so this fits anywhere an icon does. */
  strokeWidth?: number;
  news?: Partial<Record<BrainId, number>>;
}) {
  const px = size ?? 18;
  const cell = Math.floor((px - 2) / 2);
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 grid-cols-2 place-items-center gap-[2px]", className)}
      style={size ? { width: px, height: px } : undefined}
    >
      {BRAINS.map((brain, i) => (
        <BrainMark
          key={brain}
          brain={brain}
          size={size ? cell : 8}
          delay={i * 0.06}
          active={!!news?.[brain]}
          still
        />
      ))}
    </span>
  );
}
