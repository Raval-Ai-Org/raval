"use client";

import { useEffect, useRef } from "react";

const FADE = 3.6; // seconds the end of one pass overlaps the start of the next; long and eased, so the change is never noticed

/**
 * A muted background video that never visibly restarts. Two copies are stacked: shortly before the playing one ends, the other starts
 * from the beginning and fades in on top of it. The old one stays fully opaque underneath, so the page never shows through mid-blend.
 */
/** `poster` is a still of the first frame, shown while the video loads (it is several MB on a phone). */
export default function LoopVideo({ src, poster }: { src: string; poster?: string }) {
  const first = useRef<HTMLVideoElement>(null);
  const second = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const a = first.current;
    const b = second.current;
    if (!a || !b) return;
    let live = a;
    let spare = b;
    let blending = false;
    let timer = 0;

    const onTime = (e: Event) => {
      if (
        e.target !== live ||
        blending ||
        !live.duration ||
        live.duration - live.currentTime > FADE + 0.3
      )
        return;
      blending = true;
      const from = live;
      const to = spare;
      to.muted = true;
      to.currentTime = 0;
      to.play()
        .then(() => {
          from.style.zIndex = "0";
          to.style.zIndex = "1";
          to.style.transition = `opacity ${FADE}s cubic-bezier(0.45, 0, 0.55, 1)`;
          to.style.opacity = "1";
          timer = window.setTimeout(() => {
            from.pause();
            from.style.transition = "none";
            from.style.opacity = "0";
            live = to;
            spare = from;
            blending = false;
          }, FADE * 1000);
        })
        .catch(() => {
          blending = false;
        });
    };
    // if the other copy could not start in time, simply begin this one again
    const onEnded = (e: Event) => {
      if (e.target !== live || blending) return;
      live.currentTime = 0;
      live.play().catch(() => {});
    };

    for (const v of [a, b]) {
      v.addEventListener("timeupdate", onTime);
      v.addEventListener("ended", onEnded);
    }
    return () => {
      window.clearTimeout(timer);
      for (const v of [a, b]) {
        v.removeEventListener("timeupdate", onTime);
        v.removeEventListener("ended", onEnded);
      }
    };
  }, []);

  return (
    <div
      className="pz-loop"
      style={poster ? { background: `url(${poster}) center / cover no-repeat` } : undefined}
    >
      <video
        ref={first}
        src={src}
        poster={poster}
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      {/* fetched only when the first is about to end, so the page doesn't download the film twice */}
      <video
        ref={second}
        src={src}
        muted
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        style={{ opacity: 0 }}
      />
    </div>
  );
}
