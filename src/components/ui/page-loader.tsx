import { BRAINS } from "@/lib/brain/brain";
import { cn } from "@/lib/utils";

/**
 * The Mellox loading mark: the four brains. With room (40px up) they stand in a
 * row and hop one at a time; smaller, one place shows each in turn. Pure CSS
 * (styles.css `.mx-loader`), so it moves from the first paint, before the
 * page's JavaScript has loaded.
 */
export function MelloxLoader({ size = 56, className }: { size?: number; className?: string }) {
  const solo = size < 40;
  const px = solo ? size : Math.round(size * 0.85);
  return (
    <span
      aria-hidden
      className={cn("mx-loader", solo && "mx-loader--solo", className)}
      style={{ ["--mx-brain" as string]: `${px}px` }}
    >
      {BRAINS.map((brain, i) => (
        <span
          key={brain}
          className="mx-loader__brain"
          style={{
            backgroundImage: `url(/brains/${brain}-s.webp)`,
            // Each takes its quarter of the 2s round; negative, so no late start.
            animationDelay: `${i * 0.5 - 2}s`,
          }}
        />
      ))}
    </span>
  );
}

/** Full-screen loading state: the Mellox mark and one short line. */
export function PageLoader({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "mx-page-loader flex min-h-dvh w-full flex-col items-center justify-center gap-5 bg-background",
        className,
      )}
    >
      <MelloxLoader />
      <span className="mx-loader__label text-[14px] font-medium">{label}</span>
    </div>
  );
}

/**
 * Shown while a panel's code downloads after a click, so the wait is never
 * silent. It fades in after a short delay, so fast loads never flash it.
 */
export function OpeningPill({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-opening-pill pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center"
    >
      <span className="flex items-center gap-2.5 rounded-full border border-border/70 bg-background/95 py-1.5 pl-2 pr-4 text-[13px] font-medium text-foreground shadow-lg backdrop-blur-xl">
        <MelloxLoader size={22} />
        {label}
      </span>
    </div>
  );
}
