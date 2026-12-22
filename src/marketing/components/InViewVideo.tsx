"use client";

import { type ComponentProps, useEffect, useRef } from "react";
import { savesData } from "@/marketing/lib/motion";

/**
 * A muted loop that downloads and plays only while it is on screen. `autoPlay` would fetch and decode it
 * straight away, even far below the fold, which weak phones and slow connections pay for.
 */
export default function InViewVideo(props: ComponentProps<"video">) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || savesData()) return; // the poster stays
    const play = () => void video.play().catch(() => {});
    if (typeof IntersectionObserver === "undefined") return play();
    const io = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? play() : video.pause(),
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return <video ref={ref} muted loop playsInline preload="none" {...props} />;
}
