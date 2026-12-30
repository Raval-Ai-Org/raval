"use client";

import { savesData } from "@/lib/saves-data";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { onboardingFilm, type OnboardingFilm } from "@/lib/onboarding/films";
import { cn } from "@/lib/utils";

/** True on screens tall enough for the phone crop of a film. */
export function useTallScreen(query = "(max-aspect-ratio: 3/4)") {
  const subscribe = useCallback(
    (on: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", on);
      return () => m.removeEventListener("change", on);
    },
    [query],
  );
  // Right on a scene's first frame, so it never loads one crop and swaps to another.
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export { savesData };

/**
 * A quiet looping scene: its first frame shows at once and the film fades in
 * over it when it can really play, so nothing pops or flashes. Reduced motion
 * and data savers keep the picture.
 */
export function SceneFilm({
  name,
  tall = false,
  wide = false,
  still,
  paused = false,
  className,
}: {
  name: OnboardingFilm;
  tall?: boolean;
  wide?: boolean;
  /** Only the picture. */
  still: boolean;
  paused?: boolean;
  className?: string;
}) {
  const film = onboardingFilm(name, tall, wide);
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  useEffect(() => setMoving(!still && !savesData()), [still]);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (paused) v.pause();
    // Refused (low power mode): the picture simply stays.
    else void v.play().catch(() => undefined);
  }, [paused, moving, film.src]);
  return (
    <>
      <img
        src={film.poster}
        alt=""
        draggable={false}
        className={cn("absolute inset-0", className)}
      />
      {moving && (
        <video
          key={film.src}
          data-film={name}
          ref={ref}
          src={film.src}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => setPlaying(film.src)}
          className={cn(
            "absolute inset-0 transition-opacity duration-500",
            playing === film.src ? "opacity-100" : "opacity-0",
            className,
          )}
        />
      )}
    </>
  );
}
