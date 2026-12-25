"use client";
// The brand look's shared preview pieces: its palette, its fonts and a video
// frame. Pure rendering; resolveLook, the one the server uses, decides them.
import * as React from "react";
import { cn } from "@/lib/utils";
import type { BrandLook } from "@/lib/brand-look/resolve";
import { ensureGoogleFonts, fontStack } from "@/lib/brand-look/fonts";

/** Load the Google Fonts the look uses. */
export function useLookFonts(resolved: BrandLook) {
  const t = resolved.visual.typography ?? {};
  const caption = resolved.video.captions?.font;
  React.useEffect(() => {
    ensureGoogleFonts([t.heading, t.body, t.accent, caption]);
  }, [t.heading, t.body, t.accent, caption]);
}

export function readableOn(hex: string | undefined): string {
  if (!hex) return "#111111";
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? "#111111" : "#ffffff";
}

export function paletteOf(resolved: BrandLook) {
  const p = resolved.visual.palette;
  const bg = p.background ?? "#ffffff";
  const primary = p.primary ?? "#1f2937";
  return {
    bg,
    fg: p.text ?? readableOn(bg),
    primary,
    onPrimary: readableOn(primary),
    secondary: p.secondary ?? primary,
    accent: p.accent ?? p.secondary ?? primary,
  };
}

/** A vertical video frame with burned-in captions in the style. */
export function VideoPreview({
  resolved,
  posterUrl,
}: {
  resolved: BrandLook;
  posterUrl?: string | null;
}) {
  const c = paletteOf(resolved);
  const cap = resolved.video.captions ?? {};
  const pos = cap.position ?? "bottom";
  const show = cap.show !== false;
  return (
    <div
      className="relative aspect-[9/16] w-full overflow-hidden rounded-[16px] ring-1 ring-black/5 [container-type:inline-size]"
      style={{
        background: posterUrl ? "#000" : `linear-gradient(160deg, ${c.primary}, ${c.secondary})`,
      }}
    >
      {posterUrl && (
        <img
          src={posterUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
      )}
      {show && (
        <div
          className={cn(
            "absolute inset-x-[8%] text-center",
            pos === "top"
              ? "top-[16%]"
              : pos === "center"
                ? "top-1/2 -translate-y-1/2"
                : "bottom-[22%]",
          )}
        >
          <span
            className="rounded-[6px] px-1.5 py-0.5 text-[clamp(11px,4.8cqw,16px)] font-extrabold leading-snug [box-decoration-break:clone]"
            style={{
              fontFamily: fontStack(cap.font ?? resolved.visual.typography?.heading),
              color: cap.color ?? "#ffffff",
              background: cap.highlight ?? "rgba(0,0,0,0.35)",
            }}
          >
            This is how it{" "}
            <span style={{ color: cap.highlight ? (cap.color ?? "#fff") : c.accent }}>looks</span>
          </span>
        </div>
      )}
      <div className="absolute bottom-[6%] left-[8%] flex items-center gap-1.5 text-[10px] font-medium text-white/85">
        <span className="h-1.5 w-1.5 rounded-full bg-white/85" />
        {resolved.video.pacing ? `${resolved.video.pacing} pacing` : "video"}
      </div>
    </div>
  );
}

export function paletteList(resolved: BrandLook): string[] {
  const p = resolved.visual.palette;
  return [p.primary, p.secondary, p.accent, p.background, p.text, ...(p.extra ?? [])].filter(
    (h, i, all): h is string => !!h && all.indexOf(h) === i,
  );
}
