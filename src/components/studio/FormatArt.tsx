// What each format looks like when it is done: a real picture shown upright,
// with the one sign people know that format by (a play button, slide dots, a
// Story's bars, an ad's button). Fills whatever box it is given. Decoration
// only: the label next to it says the same in words. Inside a brand the
// pictures are that brand's own (BrandPictures.tsx); these are the defaults.

import { useState } from "react";
import { Play } from "@/components/icons";
import type { BrandPictures } from "@/lib/home/brand-pictures";
import { cn } from "@/lib/utils";
import { CardImage, useBrandPictures } from "./BrandPictures";

export type FormatArtKind =
  | "post"
  | "text"
  | "carousel"
  | "story"
  | "creator"
  | "product"
  | "animate"
  | "clips"
  | "slideshow"
  | "photo"
  | "website"
  | "idea"
  | "motion"
  | "article"
  | "script"
  | "ad"
  | "more";

type Sign = "play" | "slides" | "story" | "button" | "trim" | "none";

const PICTURE: Partial<Record<FormatArtKind, { src: string; sign: Sign; at?: string }>> = {
  post: { src: "/Home/wall/see-the-product.webp", sign: "none" },
  carousel: { src: "/Home/wall/burger-5.webp", sign: "slides" },
  story: { src: "/Home/wall/sunscreen-5.webp", sign: "story" },
  creator: { src: "/creators/amara.jpg", sign: "play", at: "50% 15%" },
  product: { src: "/Home/wall/sunscreen-3.webp", sign: "play" },
  animate: { src: "/Home/wall/burger-4.webp", sign: "play", at: "50% 70%" },
  clips: { src: "/ugc-formats/asmr-hands.jpg", sign: "trim" },
  slideshow: { src: "/ugc-formats/pack-order.jpg", sign: "story", at: "50% 90%" },
  photo: { src: "/Home/wall/nail-fit-1.webp", sign: "none", at: "50% 80%" },
  idea: { src: "/ugc-formats/walk-and-talk.jpg", sign: "play", at: "50% 20%" },
  motion: { src: "/Home/wall/reel-4.webp", sign: "play" },
  ad: { src: "/Home/wall/shampoo-1.webp", sign: "button", at: "50% 20%" },
  more: { src: "/Home/wall/build-2.webp", sign: "none", at: "100% 50%" },
};

/** `size` sets how big the sign is drawn: `sm` up to about 72px, `lg` above. */
export function FormatArt({
  kind,
  size = "sm",
  className,
}: {
  kind: FormatArtKind;
  size?: "sm" | "lg";
  className?: string;
}) {
  const big = size === "lg";
  const pic = PICTURE[kind];
  const brand = useBrandPictures();
  const [broken, setBroken] = useState<string | null>(null);
  const cards = brand?.cards as Record<string, BrandPictures["cards"]["post"]> | undefined;
  const chosen = cards?.[kind];
  const picture = chosen && chosen.src !== broken ? chosen : pic;
  // Still finding out: a calm empty box, never another brand's picture first.
  const waiting = brand === null;
  return (
    <span
      aria-hidden
      className={cn("relative block overflow-hidden bg-[var(--ds-well-bg)]", className)}
    >
      {pic ? (
        <>
          {picture && !waiting ? (
            <CardImage picture={picture} onError={() => setBroken(picture.src)} />
          ) : null}
          <SignMark sign={pic.sign} big={big} />
        </>
      ) : (
        <Page
          kind={kind}
          big={big}
          cover={waiting ? null : chosen && chosen.src !== broken ? chosen : ARTICLE_COVER}
          onCoverError={() => chosen && setBroken(chosen.src)}
          headline={brand ? brand.headline : waiting ? "" : "How we shape each sweet by hand"}
        />
      )}
      {/* A hairline, so a white picture never melts into a white card. */}
      <span className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.06] dark:ring-white/10" />
    </span>
  );
}

function SignMark({ sign, big }: { sign: Sign; big: boolean }) {
  if (sign === "play")
    return (
      <span
        className={cn(
          "absolute grid place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm",
          big ? "bottom-3 left-3 size-8" : "bottom-1.5 left-1.5 size-5",
        )}
      >
        <Play className={big ? "size-3.5" : "size-2.5"} />
      </span>
    );
  if (sign === "slides")
    return (
      <span
        className={cn(
          "absolute left-1/2 flex -translate-x-1/2 items-center rounded-full bg-black/45 backdrop-blur-sm",
          big ? "bottom-3 gap-1 px-2 py-1.5" : "bottom-1.5 gap-[3px] px-1.5 py-1",
        )}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "rounded-full",
              big ? "size-1.5" : "size-1",
              i === 0 ? "bg-white" : "bg-white/50",
            )}
          />
        ))}
      </span>
    );
  if (sign === "story")
    return (
      <span
        className={cn(
          "absolute flex",
          big ? "inset-x-3 top-3 gap-1" : "inset-x-1.5 top-1.5 gap-[3px]",
        )}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              "flex-1 rounded-full shadow-[0_0_2px_rgb(0_0_0/0.35)]",
              big ? "h-[3px]" : "h-[2px]",
              i === 0 ? "bg-white" : "bg-white/55",
            )}
          />
        ))}
      </span>
    );
  if (sign === "button")
    return (
      <span
        className={cn(
          "absolute flex items-center justify-center rounded-full bg-white font-semibold text-black",
          big ? "inset-x-3 bottom-3 h-7 text-[11px]" : "inset-x-1.5 bottom-1.5 h-3.5 text-[8px]",
        )}
      >
        {big ? "Shop now" : "Shop"}
      </span>
    );
  if (sign === "trim")
    return (
      <span
        className={cn(
          "absolute flex items-stretch justify-between rounded-[5px] border-white",
          big ? "inset-x-3 bottom-3 h-7 border-2" : "inset-x-1.5 bottom-1.5 h-3.5 border-[1.5px]",
        )}
      >
        <span className={cn("bg-white", big ? "w-1.5" : "w-1")} />
        <span className={cn("bg-white", big ? "w-1.5" : "w-1")} />
      </span>
    );
  return null;
}

const ARTICLE_COVER = { src: "/Home/wall/wagashi-box-1.webp", at: "50% 88%" };

/** Formats made of words are shown as the page itself. */
function Page({
  kind,
  big,
  cover,
  headline,
  onCoverError,
}: {
  kind: FormatArtKind;
  big: boolean;
  /** The article's picture; null while it is being chosen. */
  cover: { src: string; at?: string } | null;
  headline: string;
  onCoverError: () => void;
}) {
  const line = "block rounded-full bg-black/15";
  const h = big ? "h-1.5" : "h-[3px]";
  const pad = big ? "p-3.5 gap-2" : "p-2 gap-[5px]";
  if (kind === "article")
    return (
      <span className="absolute inset-0 flex flex-col bg-white">
        <span className="relative block h-[48%] shrink-0 overflow-hidden bg-black/5">
          {cover ? (
            <CardImage
              picture={{ src: cover.src, at: cover.at ?? "50% 85%" }}
              onError={onCoverError}
            />
          ) : null}
        </span>
        <span className={cn("flex flex-1 flex-col", pad)}>
          {big ? (
            <span className="font-serif text-[14px] font-semibold leading-[1.15] tracking-[-0.01em] text-black">
              {headline}
            </span>
          ) : (
            <span className="block h-1 w-[85%] rounded-full bg-black/80" />
          )}
          <span className={cn(line, h, "w-full")} />
          <span className={cn(line, h, "w-[70%]")} />
        </span>
      </span>
    );
  if (kind === "website")
    return (
      <span className="absolute inset-0 flex flex-col bg-white">
        <span
          className={cn("flex shrink-0 items-center gap-[3px]", big ? "h-5 px-2.5" : "h-3 px-1.5")}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn("rounded-full bg-black/20", big ? "size-1.5" : "size-[3px]")}
            />
          ))}
        </span>
        <span className="relative block flex-1">
          <img
            src="/Home/wall/build-2.webp"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover object-right"
          />
        </span>
      </span>
    );
  if (kind === "script")
    return (
      <span className={cn("absolute inset-0 flex flex-col justify-center bg-white", pad)}>
        {["w-[80%]", "w-full", "w-[60%]"].map((w, i) => (
          <span key={w} className="flex items-center gap-1.5">
            <span
              className={cn(
                "shrink-0 font-semibold tabular-nums leading-none text-black/70",
                big ? "text-[11px]" : "text-[8px]",
              )}
            >
              {i + 1}
            </span>
            <span className="flex-1">
              <span className={cn(line, h, w)} />
            </span>
          </span>
        ))}
      </span>
    );
  // A text post: the words are the picture.
  return (
    <span className={cn("absolute inset-0 flex flex-col justify-center bg-white", pad)}>
      <span className="flex items-center gap-1.5">
        <img
          src="/creators/elena.jpg"
          alt=""
          loading="lazy"
          decoding="async"
          className={cn("rounded-full object-cover object-top", big ? "size-7" : "size-4")}
        />
        <span className={cn("block w-[45%] rounded-full bg-black/70", h)} />
      </span>
      {big ? (
        <span className="text-[13px] font-medium leading-[1.3] tracking-[-0.01em] text-black">
          We started with three chairs. Today we open shop two.
        </span>
      ) : (
        <>
          <span className={cn(line, h, "w-full")} />
          <span className={cn(line, h, "w-[90%]")} />
          <span className={cn(line, h, "w-[55%]")} />
        </>
      )}
    </span>
  );
}
