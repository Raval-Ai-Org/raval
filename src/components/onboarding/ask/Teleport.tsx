"use client";

import { useEffect, useRef, useState } from "react";
import { onboardingFilm } from "@/lib/onboarding/films";
import { cn } from "@/lib/utils";
import { SceneFilm, savesData, useTallScreen } from "./SceneFilm";

/** idle → holding (the button is pressed) → going (it filled: no way back). */
export type TeleportState = "idle" | "holding" | "going";

/** The film may stand still this long before the plain way in takes over. */
const STALL_MS = 1200;
/** How long the plain way in lasts: the picture opens into white. */
const PLAIN_MS = 1100;
/** Nobody is ever kept waiting longer than this. */
const LONGEST_MS = 8000;
const FILM_FPS = 60;

/** Where a moment of the finish loop sits in the film (see `finish()` in
 *  scripts/onboarding-films.py: 6 s there and back over 24 frames). */
function cheerToFilm(t: number) {
  return (12 * (1 - Math.cos((2 * Math.PI * t) / 6))) / FILM_FPS;
}

/**
 * The finish screen's own picture, which is also the way in. Mox cheers on it;
 * pressing the button starts the film from that same frame, in that same place
 * (he puts his headset on), and once the press is complete the camera goes on
 * through the visor and out over the meadow into white. Letting go early
 * settles back to the picture. No second window or box is ever drawn.
 *
 * If the film can't play (data saver, low power mode, reduced motion), the
 * picture opens into white instead.
 */
export function Teleport({
  state,
  reduce,
  onArrived,
  freezeAt,
}: {
  state: TeleportState;
  reduce: boolean;
  onArrived?: () => void;
  /** Labs only: hold the film at this second. */
  freezeAt?: number;
}) {
  // The square crop follows Mox's face; it suits phones, not tablets.
  const tall = useTallScreen("(max-aspect-ratio: 3/5)");
  const film = onboardingFilm("teleport", tall);
  const ref = useRef<HTMLVideoElement>(null);
  const [canMove, setCanMove] = useState(false);
  const [showing, setShowing] = useState(false);
  const [plain, setPlain] = useState(false);
  const [white, setWhite] = useState(false);
  const arrived = useRef(false);
  const refused = useRef(false);
  const done = useRef(onArrived);
  done.current = onArrived;
  const arrive = useRef(() => {
    if (arrived.current) return;
    arrived.current = true;
    setWhite(true);
    done.current?.();
  });

  useEffect(() => setCanMove(!reduce && !savesData()), [reduce]);

  // The press plays the film; letting go settles back to the picture.
  useEffect(() => {
    const v = ref.current;
    if (!v || freezeAt !== undefined) return;
    if (state === "idle") {
      v.pause();
      setShowing(false);
      const t = window.setTimeout(() => (v.currentTime = 0), 350);
      return () => window.clearTimeout(t);
    }
    // The picture is a slow loop over the film's own first second: start where
    // Mox stands right now, so his arms never double in the hand-over.
    if (v.currentTime < 0.05) {
      const cheer = v.parentElement?.querySelector<HTMLVideoElement>('[data-film="finish"]');
      if (cheer?.currentTime) v.currentTime = cheerToFilm(cheer.currentTime);
    }
    // Refused (low power mode) is remembered; letting go early only aborts it.
    void v.play().catch((e: unknown) => {
      if ((e as Error)?.name === "NotAllowedError") refused.current = true;
    });
  }, [state, canMove, freezeAt, film.src]);

  useEffect(() => {
    const v = ref.current;
    if (!v || freezeAt === undefined) return;
    const seek = () => {
      v.currentTime = freezeAt;
      setShowing(true);
    };
    if (v.readyState >= 1) seek();
    else v.addEventListener("loadedmetadata", seek, { once: true });
    return () => v.removeEventListener("loadedmetadata", seek);
  }, [freezeAt, canMove, film.src]);

  // Once it is going, it always arrives.
  useEffect(() => {
    if (state !== "going" || freezeAt !== undefined) return;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const plainWay = () => {
      setPlain(true);
      setWhite(true);
      later(() => arrive.current(), reduce ? 320 : PLAIN_MS);
    };
    const v = ref.current;
    if (!v || refused.current) plainWay();
    else {
      // Judged by the film really moving on, so a slow machine's short pause
      // never cuts it off.
      let at = v.currentTime;
      let since = performance.now();
      const watch = () => {
        if (arrived.current) return;
        if (v.currentTime !== at) {
          at = v.currentTime;
          since = performance.now();
        } else if (!v.ended && performance.now() - since > STALL_MS) return plainWay();
        later(watch, 200);
      };
      watch();
    }
    later(() => arrive.current(), LONGEST_MS);
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [state, reduce, freezeAt]);

  const going = state === "going" || (freezeAt ?? 0) > 1.2;
  return (
    <div className="ob-tele absolute inset-0" data-going={going} data-plain={plain}>
      <div className="ob-tele-frame">
        <SceneFilm
          name="finish"
          tall={tall}
          still={reduce}
          paused={state !== "idle"}
          className="ob-tele-pic size-full object-cover"
        />
        {canMove && (
          <video
            key={film.src}
            ref={ref}
            src={film.src}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            tabIndex={-1}
            onPlaying={() => setShowing(true)}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (state === "going" && v.duration && v.currentTime > v.duration - 0.12)
                arrive.current();
            }}
            onEnded={() => state === "going" && arrive.current()}
            className={cn(
              "ob-tele-pic absolute inset-0 size-full object-cover transition-opacity duration-300",
              showing ? "opacity-100" : "opacity-0",
            )}
          />
        )}
        <span className="ob-tele-ground absolute inset-0" />
      </div>
      <span className="ob-tele-scrim absolute inset-0" />
      <span
        className="absolute inset-0 bg-white transition-opacity"
        style={{
          opacity: white ? 1 : 0,
          transitionDuration: plain ? `${reduce ? 300 : PLAIN_MS - 100}ms` : "120ms",
        }}
      />
    </div>
  );
}
