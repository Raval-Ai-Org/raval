// The picture side of a Create card: the format's own icon on a soft tile, tinted with one of the colours of the
// four Mellox symbols. The creator video keeps its photo (FormatArt), because a person is what that format is.
// Decoration only: the words beside it say what the card makes.

import {
  BookOpen,
  Camera,
  GalleryHorizontalEnd,
  Image,
  Layers,
  LayoutGrid,
  Megaphone,
  Monitor,
  Package,
  PenLine,
  Scissors,
  Shapes,
  Story,
  Type,
  Video,
  Wand,
  type LucideIcon,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { FormatArt, type FormatArtKind } from "./FormatArt";

const VIOLET = "#8b5cb8";
const BLUE = "#0756e7";
const ORANGE = "#f2661f";
const RED = "#e02f3f";
const GREEN = "#3f8f1f";

const TILES: Record<Exclude<FormatArtKind, "creator">, { Icon: LucideIcon; tint: string }> = {
  post: { Icon: Image, tint: BLUE },
  carousel: { Icon: GalleryHorizontalEnd, tint: VIOLET },
  story: { Icon: Story, tint: ORANGE },
  product: { Icon: Package, tint: GREEN },
  animate: { Icon: Wand, tint: VIOLET },
  ad: { Icon: Megaphone, tint: RED },
  text: { Icon: Type, tint: BLUE },
  more: { Icon: LayoutGrid, tint: GREEN },
  clips: { Icon: Scissors, tint: ORANGE },
  slideshow: { Icon: Layers, tint: VIOLET },
  photo: { Icon: Camera, tint: BLUE },
  website: { Icon: Monitor, tint: GREEN },
  idea: { Icon: Video, tint: RED },
  motion: { Icon: Shapes, tint: ORANGE },
  article: { Icon: BookOpen, tint: BLUE },
  script: { Icon: PenLine, tint: VIOLET },
};

export function MethodArt({ kind }: { kind: FormatArtKind }) {
  if (kind === "creator")
    return (
      <FormatArt
        kind={kind}
        className="w-[92px] shrink-0 max-[419px]:h-[68px] max-[419px]:w-full [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:w-12 max-[419px]:[@media(max-height:760px)]:h-auto! max-[419px]:[@media(max-height:760px)]:w-11!"
      />
    );
  const { Icon, tint } = TILES[kind];
  return (
    <span
      aria-hidden
      className="grid w-[92px] shrink-0 place-items-center pl-2 max-[419px]:h-[68px] max-[419px]:w-full max-[419px]:justify-items-start max-[419px]:pl-3 max-[419px]:pt-2 [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:w-12 max-[419px]:[@media(max-height:760px)]:h-auto! max-[419px]:[@media(max-height:760px)]:w-11! max-[419px]:[@media(max-height:760px)]:pt-0!"
    >
      <span
        style={{ ["--tint" as string]: tint }}
        className={cn(
          "grid size-[60px] place-items-center rounded-[18px] ring-1 ring-inset",
          "bg-[color-mix(in_srgb,var(--tint)_11%,transparent)] ring-[color-mix(in_srgb,var(--tint)_16%,transparent)]",
          "text-[var(--tint)] dark:bg-[color-mix(in_srgb,var(--tint)_24%,transparent)] dark:text-[color-mix(in_srgb,var(--tint)_45%,white)]",
          "transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none",
          "max-[419px]:size-11 max-[419px]:rounded-[14px] [@media(max-height:760px)]:size-12 [@media(max-height:500px)]:size-9 [@media(max-height:500px)]:rounded-[11px]",
        )}
      >
        <Icon className="size-[46%]" />
      </span>
    </span>
  );
}

/** The phone app's list: one 48px tile for every format, the creator's photo cut to the same shape. */
export function MethodTile({ kind }: { kind: FormatArtKind }) {
  if (kind === "creator")
    return <FormatArt kind={kind} className="size-12 overflow-hidden rounded-2xl" />;
  const { Icon, tint } = TILES[kind];
  return (
    <span
      style={{ ["--tint" as string]: tint }}
      className="grid size-12 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--tint)_10%,transparent)] text-[var(--tint)] dark:bg-[color-mix(in_srgb,var(--tint)_24%,transparent)] dark:text-[color-mix(in_srgb,var(--tint)_45%,white)]"
    >
      <Icon className="size-[22px]" />
    </span>
  );
}
