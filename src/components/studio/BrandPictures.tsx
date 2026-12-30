"use client";

// Which pictures the format cards show for this brand (src/lib/home/
// brand-pictures.ts). The workspace's app layout provides it once; Home, Create and Autopilot's
// set-up read it, so a brand sees its own posts everywhere and a new brand
// sees examples from its own trade.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBrandPictures } from "@/lib/pulse.functions";
import { brandPictures, type BrandPictures, type CardPicture } from "@/lib/home/brand-pictures";
import { localDay } from "@/lib/home/momentum";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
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
