"use client";

// One picture being made: a tile in the piece's real shape, filled with the
// moving dot light (dot-light.ts). Give it `src` when the picture is ready and
// the light sweeps it into view. Used everywhere Mellox makes something, so
// waiting looks the same in Studio, the corner, the rail and chat.

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { lightSeed, REVEAL_MS, startDotLight, type DotLight } from "./dot-light";

function isDark() {
  return document.documentElement.classList.contains("dark");
}

/** The light alone, filling its parent. */
export function DotField({
  id,
  over = false,
  dark,
  revealed = false,
  onRevealed,
  className,
}: {
  /** What is being made; decides how its light moves. */
  id: string;
  /** Something shows underneath: draw the light and dots only. */
  over?: boolean;
  /** Always dark, whatever the theme (inside a phone screen). */
  dark?: boolean;
  revealed?: boolean;
  onRevealed?: () => void;
  className?: string;
}) {
  const reduce = !!useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<DotLight | null>(null);
  const [plain, setPlain] = useState(false);
  const done = useRef(onRevealed);
  useEffect(() => {
    done.current = onRevealed;
  }, [onRevealed]);

  useEffect(() => {
    if (!canvas.current) return;
    const started = startDotLight(canvas.current, {
      seed: lightSeed(id),
      dark: dark ?? isDark(),
      over,
      still: reduce,
    });
    light.current = started;
    if (!started) setPlain(true);
    const theme = new MutationObserver(() => started?.set({ dark: dark ?? isDark() }));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      theme.disconnect();
      started?.destroy();
      light.current = null;
    };
  }, [id, dark, over, reduce]);

  useEffect(() => {
    if (!revealed) return;
    if (light.current && !reduce) light.current.reveal(() => done.current?.());
    else done.current?.();
  }, [revealed, reduce]);

  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      {plain ? <span className="studio-develop absolute inset-0" /> : null}
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </span>
  );
}

export function MakingTile({
  id,
  src,
  kind = "image",
  under,
  dark,
  alt = "",
  className,
  style,
  children,
}: {
  id: string;
  /** The finished picture or video. Absent while it is being made. */
  src?: string | null;
  kind?: "image" | "video";
  /** A picture that already exists and is being worked on (a key frame). */
  under?: string | null;
  dark?: boolean;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const reduce = !!useReducedMotion();
  const [loaded, setLoaded] = useState<string | null>(null);
  const [cleared, setCleared] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const shown = src && broken !== src ? src : null;
  const ready = !!shown && loaded === shown;
  // The picture fades in while the soft edge closes, so it never peeks round it.
  const settle = ready
    ? {
        filter: "brightness(1)",
        transform: "scale(1)",
        transition: `opacity 420ms cubic-bezier(.6,0,1,1), filter ${REVEAL_MS}ms cubic-bezier(.2,.7,.2,1), transform ${REVEAL_MS + 300}ms cubic-bezier(.2,.7,.2,1)`,
      }
    : { filter: "brightness(1.9)", transform: "scale(1.035)" };

  return (
    <span
      data-making={ready ? "ready" : "working"}
      className={cn("relative block overflow-hidden", className)}
      style={style}
    >
      {under && !ready ? (
        <img
          key={under}
          src={under}
          alt=""
          className="studio-enter-blur absolute inset-0 size-full object-cover"
        />
      ) : null}
      {shown && kind === "video" ? (
        <video
          key={shown}
          src={shown}
          muted
          loop
          autoPlay={!reduce}
          playsInline
          preload="metadata"
          aria-label={alt || undefined}
          onLoadedData={() => setLoaded(shown)}
          onError={() => setBroken(shown)}
          className={cn("absolute inset-0 size-full object-cover", !ready && "opacity-0")}
          style={reduce ? undefined : settle}
        />
      ) : shown ? (
        <img
          key={shown}
          src={shown}
          alt={alt}
          onLoad={() => setLoaded(shown)}
          onError={() => setBroken(shown)}
          ref={(el) => {
            // A cached picture can finish before React attaches onLoad.
            if (el?.complete && el.naturalWidth && loaded !== shown) setLoaded(shown);
          }}
          className={cn("absolute inset-0 size-full object-cover", !ready && "opacity-0")}
          style={reduce ? undefined : settle}
        />
      ) : null}
      {!ready || cleared !== shown ? (
        <DotField
          id={id}
          dark={dark}
          over={!!under && !ready}
          revealed={ready}
          onRevealed={() => setCleared(shown)}
        />
      ) : null}
      {children}
    </span>
  );
}

/**
 * A finished picture at its own size. New, it arrives under the light; while a
 * change is being made to it, the light plays over it and then clears.
 */
export function LitPicture({
  id,
  src,
  alt,
  ratio,
  fresh = false,
  working = false,
  className,
}: {
  id: string;
  src: string;
  alt: string;
  /** Width over height, held while the picture loads. */
  ratio: number;
  fresh?: boolean;
  working?: boolean;
  className?: string;
}) {
  const reduce = !!useReducedMotion();
  const [loaded, setLoaded] = useState<string | null>(null);
  // The picture that needs no light: the one that was already here.
  const [settled, setSettled] = useState<string | null>(fresh ? null : src);
  useEffect(() => {
    if (working) setSettled(null);
  }, [working]);
  const ready = loaded === src;
  const lit = working || settled !== src;
  return (
    <span className="relative block overflow-hidden">
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(src)}
        onError={() => setLoaded(src)}
        ref={(el) => {
          if (el?.complete && el.naturalWidth && loaded !== src) setLoaded(src);
        }}
        className={className}
        style={{
          ...(ready ? {} : { aspectRatio: String(ratio), height: "min(62dvh, 640px)" }),
          ...(reduce || !lit || working
            ? {}
            : {
                opacity: ready ? 1 : 0,
                filter: ready ? "brightness(1)" : "brightness(1.9)",
                transition: `opacity 420ms cubic-bezier(.6,0,1,1), filter ${REVEAL_MS}ms cubic-bezier(.2,.7,.2,1)`,
              }),
        }}
      />
      {lit ? (
        <DotField
          id={id}
          over={working}
          revealed={!working && ready}
          onRevealed={() => setSettled(src)}
        />
      ) : null}
    </span>
  );
}

/** Three small dots changing places: "Mellox is on it", beside one line of text. */
export function MakingMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("making-mark", className)}>
      <i />
      <i />
      <i />
    </span>
  );
}
