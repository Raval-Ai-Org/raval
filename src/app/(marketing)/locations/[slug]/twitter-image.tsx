import { placeBySlug, placeTitle } from "@/marketing/lib/locations";
import { ogImage } from "@/marketing/lib/og";

export const alt = "Mellox AI local marketing guide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = placeBySlug((await params).slug);
  return ogImage({
    title: p ? placeTitle(p) : "Mellox AI",
    subtitle: p?.lede,
    eyebrow: p?.region ?? "Local guides",
  });
}
