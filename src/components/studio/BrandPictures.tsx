"use client";

// Which pictures the format cards show for this brand (src/lib/home/
// brand-pictures.ts). The workspace's app layout provides it once; Home, Create and Autopilot's
// set-up read it, so a brand sees its own posts everywhere and a new brand
// sees examples from its own trade.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBrandPictures } from "@/lib/pulse.functions";
import { brandPictures, type BrandPictures, type CardPicture } from "@/lib/home/brand-pictures";
import { localDay } from "@/lib/home/momentum";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { readableOn } from "@/lib/brand-look/color";
import { cn } from "@/lib/utils";

/** `undefined`: outside a brand (a lab). `null`: still finding out. */
const Pictures = createContext<BrandPictures | null | undefined>(undefined);

export function BrandPicturesValue({
  value,
  children,
}: {
  value: BrandPictures | null;
  children: ReactNode;
}) {
  return <Pictures.Provider value={value}>{children}</Pictures.Provider>;
}

export function BrandPicturesProvider({ children }: { children: ReactNode }) {
  const { id: workspaceId } = useWorkspace();
  const { dna, settled } = useBrandDna(workspaceId);
  const { data: own, isPending } = useQuery({
    queryKey: ["brand-pictures", workspaceId],
    // The links last six hours; new posts join well before that.
    staleTime: 15 * 60_000,
    refetchInterval: 4 * 3_600_000,
    // A new read signs new links, and the browser would load every picture again.
    refetchOnReconnect: false,
    // A tab left open overnight comes back with links that have run out.
    refetchOnWindowFocus: true,
    retry: 1,
    queryFn: () => getBrandPictures({ data: { workspaceId } }),
  });
  const { brandName, industry, products, audience, about } = dna;
  const value = useMemo(
    () =>
      // A failed read still shows the examples for this kind of business.
      isPending || (!settled && !industry && !own?.length)
        ? null
        : brandPictures({
            workspaceId,
            day: localDay(new Date()),
            facts: { brandName, industry, products, audience, about },
            own,
          }),
    [workspaceId, own, isPending, settled, brandName, industry, products, audience, about],
  );
  return <Pictures.Provider value={value}>{children}</Pictures.Provider>;
}

export function useBrandPictures(): BrandPictures | null | undefined {
  return useContext(Pictures);
}

/**
 * One picture filling its box. A post keeps its true shape: whole, over a soft
 * copy of itself, so a headline is never cut.
 */
export function CardImage({
  picture,
  className,
  onError,
}: {
  picture: CardPicture;
  className?: string;
  onError?: () => void;
}) {
  return (
    <>
      {picture.whole ? (
        <img
          src={picture.src}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className={cn("absolute inset-0 size-full scale-125 object-cover blur-xl", className)}
        />
      ) : null}
      <img
        src={picture.src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={onError}
        className={cn(
          "absolute inset-0 size-full",
          picture.whole ? "object-contain" : "object-cover",
          className,
        )}
        style={picture.at ? { objectPosition: picture.at } : undefined}
      />
    </>
  );
}

/** What the Swipe ideas card draws when the brand has no pictures of its own. */
export type IdeaCardLook = {
  /** Ideas for this brand (`ideaCards`), never sample pictures. */
  titles: string[];
  brand?: string | null;
  logoUrl?: string | null;
  /** The brand's strong colour (`brandInk`); ink without one. */
  color?: string | null;
};

/** One idea as a card in the brand's own colour, with its logo. */
function IdeaCard({ title, look }: { title: string; look: IdeaCardLook }) {
  const [noLogo, setNoLogo] = useState(false);
  const bg = look.color ?? "#16181a";
  return (
    <span
      className="absolute inset-0 flex flex-col p-4"
      style={{ backgroundColor: bg, color: readableOn(bg) }}
    >
      {look.logoUrl && !noLogo ? (
        <span className="grid size-10 place-items-center overflow-hidden rounded-xl bg-white p-1.5">
          <img
            src={look.logoUrl}
            alt=""
            loading="lazy"
            onError={() => setNoLogo(true)}
            className="max-h-full max-w-full object-contain"
          />
        </span>
      ) : null}
      <span
        className={cn(
          "mt-auto line-clamp-6 text-balance pb-1 font-semibold leading-[1.15] tracking-[-0.02em]",
          title.length > 60 ? "text-[15px]" : title.length > 32 ? "text-[18px]" : "text-[22px]",
        )}
      >
        {title}
      </span>
    </span>
  );
}

const TURN_MS = 4200;

/**
 * The deck on the Swipe ideas card: the brand's own pictures, else its ideas
 * as cards in its colour, one at a time. It goes round once and rests;
 * pointing at the card turns it on again.
 */
export function SwipePictures({ ideas, className }: { ideas: IdeaCardLook; className?: string }) {
  const all = useBrandPictures();
  const [at, setAt] = useState(0);
  const [over, setOver] = useState(false);
  const [broken, setBroken] = useState<string[]>([]);
  const pictures = (all?.swipe ?? []).filter((p) => !broken.includes(p.src));
  // Still finding out (`null`): an empty card, not one that then changes.
  const titles = all === null || pictures.length ? [] : ideas.titles;
  const n = pictures.length || titles.length;

  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let turns = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      turns += 1;
      setAt((i) => i + 1);
      if (turns >= n && !over) window.clearInterval(timer);
    }, TURN_MS);
    return () => window.clearInterval(timer);
  }, [n, over]);

  const slide = (key: string, i: number, children: ReactNode) => (
    <span
      key={key}
      data-shown={i === at % n}
      className="absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-700 ease-[var(--ds-ease)] data-[shown=true]:opacity-100 motion-reduce:transition-none"
    >
      {children}
    </span>
  );

  return (
    <span
      aria-hidden
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      className={cn("relative block overflow-hidden bg-[var(--ds-well-bg)]", className)}
    >
      {pictures.map((p, i) =>
        slide(
          p.src,
          i,
          // Only the one on show and its neighbours are loaded.
          [0, 1, n - 1].includes((i - (at % n) + n) % n) ? (
            <CardImage picture={p} onError={() => setBroken((b) => [...b, p.src])} />
          ) : null,
        ),
      )}
      {titles.map((t, i) => slide(t, i, <IdeaCard title={t} look={ideas} />))}
      <span className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.06] dark:ring-white/10" />
    </span>
  );
}
