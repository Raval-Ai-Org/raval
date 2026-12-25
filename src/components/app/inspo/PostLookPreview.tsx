"use client";

// The preview beside Inspo → Post look. The picture is a real Mellox post in
// the style that is picked (tap a small one to see the next), so the biggest
// choice on the page is the biggest thing here. Under it, the brand's own name
// in its own fonts and colours. Nothing is drawn to stand in for a post.
import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { dsFocus } from "@/components/app/surface/buttons";
import { paletteList, paletteOf, readableOn } from "@/components/app/brain/brand/look/preview";
import type { BrandDna } from "@/hooks/use-brand-dna";
import { fontStack } from "@/lib/brand-look/fonts";
import {
  CUSTOM_STYLE,
  pictureStyleById,
  type PictureStyle,
  type PictureStyleId,
} from "@/lib/brand-look/picture-styles";
import type { BrandLook } from "@/lib/brand-look/resolve";
import { cn } from "@/lib/utils";
import { EASE } from "./parts";

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The brand's text colour, unless it can't be read on its background. */
function textOn(bg: string, fg: string): string {
  const [a, b] = [luminance(bg), luminance(fg)];
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return ratio >= 4.5 ? fg : readableOn(bg);
}

function BrandAvatar({ dna, color }: { dna: BrandDna; color: string }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [dna.logoUrl]);
  return (
    <span
      className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-[13px] font-semibold ring-1 ring-black/5"
      style={
        dna.logoUrl && !failed
          ? { background: "#ffffff" }
          : { background: color, color: readableOn(color) }
      }
    >
      {dna.logoUrl && !failed ? (
        <img
          src={dna.logoUrl}
          alt=""
          className="size-full object-contain p-1"
          onError={() => setFailed(true)}
        />
      ) : (
        ([...(dna.brandName.trim() || "B")][0] ?? "B").toUpperCase()
      )}
    </span>
  );
}

export function PostLookPreview({
  dna,
  resolved,
  styleIds,
  customPreview,
  trying = null,
}: {
  dna: BrandDna;
  resolved: BrandLook;
  /** The styles posts are made in now: the person's picks, or Mox's mix. */
  styleIds: readonly PictureStyleId[];
  /** A picture of the brand's own website, for the Custom style. */
  customPreview: string | null;
  /** The style a person is pointing at now; shown before anything is picked. */
  trying?: PictureStyleId | null;
}) {
  const reduce = useReducedMotion();
  const custom = trying ? trying === CUSTOM_STYLE : styleIds.includes(CUSTOM_STYLE);
  const styles = styleIds
    .map(pictureStyleById)
    .filter((s): s is PictureStyle => !!s && s.examples.length > 0);
  const [shownId, setShownId] = React.useState<PictureStyleId | null>(null);

  // The picture is never cropped: the frame takes its shape once it is known.
  const [ratio, setRatio] = React.useState(1);
  const measure = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (w && h) setRatio(Math.min(1.6, Math.max(0.75, w / h)));
  };

  // A newly picked style is the one shown.
  const before = React.useRef(styleIds);
  const key = styleIds.join(",");
  React.useEffect(() => {
    const ids = key.split(",") as PictureStyleId[];
    const added = ids.filter((id) => !before.current.includes(id));
    if (added.length === 1) setShownId(added[0]);
    before.current = ids;
  }, [key]);

  const tried = trying ? pictureStyleById(trying) : null;
  const style =
    (tried?.examples.length ? tried : null) ?? styles.find((s) => s.id === shownId) ?? styles[0];
  const picked = !trying || styleIds.includes(trying);
  const picture = custom ? customPreview : (style?.examples[0] ?? null);
  const logo = resolved.visual.logo;
  const corner = logo?.corner ?? "bottom-right";
  const c = paletteOf(resolved);
  const t = resolved.visual.typography ?? {};
  const ink = textOn(c.bg, c.fg);
  const name = dna.brandName.trim() || "Your brand";
  const headline =
    t.casing === "upper" ? name.toUpperCase() : t.casing === "lower" ? name.toLowerCase() : name;
  const fonts = [t.heading, t.body].filter((f, i, all): f is string => !!f && all.indexOf(f) === i);

  return (
    <aside
      aria-label="Preview"
      data-testid="post-look-preview"
      className="mx-auto w-full max-w-[360px] space-y-2.5 lg:sticky lg:top-2 lg:max-w-none lg:self-start"
    >
      {(picture || !custom) && (
        <div className="overflow-hidden rounded-[var(--ds-radius-tile)] bg-[var(--ds-tile-bg)] ring-1 ring-[var(--ds-tile-border)]">
          <div className="flex items-center gap-2.5 px-3 py-2">
            <BrandAvatar dna={dna} color={c.primary} />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold leading-tight">{name}</span>
              <span className="block truncate text-[11.5px] leading-tight text-muted-foreground">
                {custom ? "Your own look" : style?.label}
              </span>
            </span>
            <AnimatePresence>
              {!picked && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.16 }}
                  className="ml-auto shrink-0 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background"
                >
                  Trying
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div
            className="relative w-full overflow-hidden bg-[var(--ds-well-bg)] transition-[aspect-ratio] duration-300 ease-out motion-reduce:transition-none"
            style={{ aspectRatio: ratio }}
          >
            <AnimatePresence initial={false}>
              {picture && (
                <motion.span
                  key={picture}
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}
                >
                  {custom ? (
                    <img
                      src={picture}
                      alt=""
                      className="size-full object-cover object-top"
                      onLoad={measure}
                    />
                  ) : (
                    <>
                      {/* The tile's own small copy is already loaded, so the
                          change is instant; the sharp one settles over it. */}
                      <Image
                        src={picture}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 160px, 30vw"
                        className="object-cover"
                        onLoad={measure}
                      />
                      <Image src={picture} alt="" fill sizes="360px" className="object-cover" />
                    </>
                  )}
                </motion.span>
              )}
            </AnimatePresence>
            {logo?.use === true && dna.logoUrl && (
              <span
                className={cn(
                  "absolute block rounded-[8px] bg-white p-1.5 shadow-sm",
                  corner.startsWith("top") ? "top-3" : "bottom-3",
                  corner.endsWith("left") ? "left-3" : "right-3",
                )}
              >
                <img
                  src={dna.logoUrl}
                  alt="Your logo"
                  className={cn(
                    "block w-auto max-w-[96px] object-contain",
                    logo.size === "large" ? "h-9" : logo.size === "small" ? "h-4" : "h-6",
                  )}
                />
              </span>
            )}
          </div>
          {!styleIds.includes(CUSTOM_STYLE) && styles.length > 1 && (
            <div className="grid grid-cols-6 gap-1.5 px-3 pt-3">
              {styles.map((s) => {
                const on = s.id === style?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Show ${s.label}`}
                    title={s.label}
                    onClick={() => setShownId(s.id)}
                    className={cn(
                      "relative aspect-square overflow-hidden rounded-[9px] transition-opacity duration-200",
                      on
                        ? "ring-2 ring-foreground ring-offset-2 ring-offset-[var(--ds-tile-bg)]"
                        : "opacity-70 hover:opacity-100",
                      dsFocus,
                    )}
                  >
                    <Image
                      src={s.examples[0]}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          )}
          <p className="px-3 py-2.5 text-[11.5px] leading-snug text-muted-foreground">
            {custom
              ? "Your website. Mox makes every picture in this design."
              : "Example. Yours use your own words and colours."}
          </p>
        </div>
      )}

      <div className="overflow-hidden rounded-[var(--ds-radius-tile)] ring-1 ring-[var(--ds-tile-border)]">
        <div
          className="px-4 pb-4 pt-3.5 transition-colors duration-200"
          style={{ background: c.bg, color: ink }}
        >
          <motion.div
            key={`${t.heading}|${t.casing}|${t.tracking}|${t.headingWeight}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="line-clamp-2 text-[23px] leading-[1.12] [overflow-wrap:anywhere]"
            style={{
              fontFamily: fontStack(t.heading),
              fontWeight: t.headingWeight ?? 700,
              letterSpacing:
                t.tracking === "tight" ? "-0.03em" : t.tracking === "wide" ? "0.06em" : "-0.01em",
            }}
          >
            {headline}
          </motion.div>
          <div
            className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug"
            style={{ fontFamily: fontStack(t.body) }}
          >
            {dna.oneLiner.trim() || "The words on your posts are set in these fonts."}
          </div>
        </div>
        <div className="flex h-6" aria-hidden>
          {paletteList(resolved).map((hex, i) => (
            <span
              key={i}
              className="shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.08)] transition-[background-color,flex-grow] duration-200"
              style={{ background: hex, flexGrow: i === 0 ? 3 : 1 }}
            />
          ))}
        </div>
        <div className="bg-[var(--ds-tile-bg)] px-4 py-2 text-[11.5px] text-muted-foreground">
          {fonts.length ? fonts.join(" and ") : "Your fonts and colours"}
        </div>
      </div>
    </aside>
  );
}
