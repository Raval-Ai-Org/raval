"use client";

import { memo } from "react";
import logoAsset from "@/assets/mellox-logo.svg.asset.json";

type LogoProps = {
  className?: string;
  /** Total height of the lockup in px. Mark scales with it. */
  height?: number;
  /** Hide the wordmark and show only the mark. */
  markOnly?: boolean;
};

/**
 * Mellox brand lockup: the mark and the word "Mellox" (no "AI") using the canonical mark and brand typeface.
 */
function LogoBase({ className = "", height: heightProp = 18, markOnly = false }: LogoProps) {
  // Responsive scaling: base size fluidly interpolates between a mobile floor
  // and a desktop ceiling using clamp(), so the lockup stays proportional on
  // any viewport. `heightProp` sets the desktop target; the floor is 78% of it.
  const desktop = heightProp;
  const mobile = desktop * 0.78;
  // Fluid interpolation between 360px and 1280px viewport widths.
  const heightCss = `clamp(${mobile}px, ${mobile}px + (100vw - 360px) * ${(desktop - mobile) / (1280 - 360)}, ${desktop}px)`;
  // The mark is a wide shape (360x195) in a file that declares a square size:
  // beside the word the box takes the shape's proportions and "cover" trims the
  // file's empty top and bottom, so the mark is not drawn tiny.
  const markW = `calc(${heightCss} * ${markOnly ? 0.96 : 1.4})`;
  const markH = `calc(${heightCss} * ${markOnly ? 0.96 : 0.76})`;
  const textCss = `calc(${heightCss} * 0.7)`;
  const gapCss = `calc(${heightCss} * 0.32)`;

  return (
    <div
      className={`inline-flex items-center select-none ${className}`}
      style={{ height: heightCss, gap: gapCss }}
      aria-label="Mellox"
      role="img"
    >
      <img
        src={logoAsset.url}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="logo-mark-dark hidden shrink-0"
        style={{ width: markW, height: markH, objectFit: markOnly ? "contain" : "cover" }}
      />
      <img
        src="/assets/Light-Logo-Green.svg"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="logo-mark-light shrink-0"
        style={{ width: markW, height: markH, objectFit: markOnly ? "contain" : "cover" }}
      />
      {!markOnly && (
        <span
          className="logo-word leading-none"
          style={{
            fontFamily: "var(--font-brand)",
            fontSize: textCss,
            fontWeight: 600,
            letterSpacing: "0",
          }}
        >
          Mellox
        </span>
      )}
    </div>
  );
}

export const Logo = memo(LogoBase);
