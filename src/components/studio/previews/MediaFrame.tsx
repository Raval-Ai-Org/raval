"use client";

import { Spinner } from "@/components/icons";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Maximize2 } from "lucide-react";
import { AlertTriangle, RefreshCw } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ease } from "@/lib/motion";
import { RATIOS, type AspectRatio } from "@/lib/studio/aspect";
import type { MediaOutput } from "@/lib/studio/jobs";
import { DotField } from "../making/MakingTile";
import { REVEAL_MS } from "../making/dot-light";
import { RatioFrame } from "../studio-ui";

/** The media slot of a preview, at its true ratio, in every state. */
export function MediaFrame({
  media,
  ratio,
  alt,
  onRetry,
  onExpand,
  maxHeight = 520,
  className,
  rounded = true,
}: {
  media?: MediaOutput | null;
  ratio: AspectRatio;
  alt: string;
  onRetry?: () => void;
  onExpand?: () => void;
  maxHeight?: number;
  className?: string;
  rounded?: boolean;
}) {
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [cleared, setCleared] = useState(false);
  const frame = cn(rounded && "rounded-xl", className);

  if (!media || media.status === "pending") {
    return (
      <RatioFrame ratio={ratio} maxHeight={maxHeight} className={frame}>
        <DotField id={`media:${alt}:${ratio}`} />
        <span className="sr-only">
          {media?.kind === "video" ? "Creating the video" : "Creating the picture"}
        </span>
      </RatioFrame>
    );
  }

  if (media.status === "failed") {
    return (
      <RatioFrame
        ratio={ratio}
        maxHeight={maxHeight}
        className={cn(
          frame,
          "bg-[repeating-linear-gradient(135deg,hsl(var(--surface-2))_0_10px,hsl(var(--surface-1))_10px_20px)]",
        )}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center">
          <span className="grid size-9 place-items-center rounded-full bg-danger-surface ring-1 ring-danger-border">
            <AlertTriangle className="size-4 text-danger" />
          </span>
          <p className="text-sm font-medium text-foreground">
            The {media.kind === "video" ? "video" : "visual"} didn't render
          </p>
          <p className="line-clamp-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
            {media.error ?? "The provider couldn't finish this one."} Your copy is safe.
          </p>
          {onRetry ? (
            <Button size="sm" variant="outline" onClick={onRetry} className="mt-1.5">
              <RefreshCw />
              Render again
            </Button>
          ) : null}
        </div>
      </RatioFrame>
    );
  }

  if (!media.url) {
    return (
      <RatioFrame ratio={ratio} maxHeight={maxHeight} className={cn(frame, "bg-surface-2")}>
        <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Spinner className="size-3.5 animate-spin" aria-hidden /> Loading preview…
          </span>
        </div>
      </RatioFrame>
    );
  }

  return (
    <RatioFrame
      ratio={ratio}
      maxHeight={maxHeight}
      className={cn(frame, "group/media bg-surface-2")}
    >
      {media.kind === "video" ? (
        <video
          key={media.url}
          src={media.url}
          controls
          playsInline
          preload="metadata"
          onLoadedData={() => setLoaded(true)}
          className="absolute inset-0 size-full bg-black object-contain"
        />
      ) : (
        <button
          type="button"
          onClick={onExpand}
          disabled={!onExpand}
          className="absolute inset-0 cursor-zoom-in overflow-hidden disabled:cursor-default"
          aria-label={`Expand ${RATIOS[ratio].label.toLowerCase()} visual`}
        >
          <motion.img
            key={media.url}
            src={media.url}
            alt={alt}
            onLoad={() => setLoaded(true)}
            ref={(el) => {
              // Cached images can finish before React attaches onLoad.
              if (el?.complete && el.naturalWidth && !loaded) setLoaded(true);
            }}
            initial={reduce ? false : { scale: 1.035, filter: "brightness(1.9)" }}
            animate={loaded ? { scale: 1, filter: "brightness(1)" } : undefined}
            transition={{ duration: REVEAL_MS / 1000, ease: ease.emphasized }}
            className="size-full object-cover transition-transform duration-[--motion-duration-xslow] ease-[--motion-ease-emphasized] group-hover/media:scale-[1.015]"
          />
        </button>
      )}
      {onExpand ? (
        <span className="pointer-events-none absolute right-2.5 top-2.5 opacity-0 transition-opacity duration-[--motion-duration-base] group-hover/media:opacity-100 group-focus-within/media:opacity-100">
          <button
            type="button"
            onClick={onExpand}
            aria-label="Open full size"
            title="Open full size"
            className="pointer-events-auto grid size-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/75"
          >
            <Maximize2 className="size-3.5" />
          </button>
        </span>
      ) : null}
      {/* The light that was over the piece sweeps it into view. */}
      {!cleared ? (
        <DotField
          id={`media:${alt}:${ratio}`}
          revealed={loaded}
          onRevealed={() => setCleared(true)}
        />
      ) : null}
    </RatioFrame>
  );
}
