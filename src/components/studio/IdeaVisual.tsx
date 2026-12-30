"use client";

// One idea drawn as a finished-looking card: the brand's colour, logo and own
// pictures in one of eighteen layouts (`planIdeaVisuals`). Drawn by code, so it
// is free and there at once. Everything is sized in `cqw`, from the card's own
// width: the small card on Home and the big one in the deck are one drawing.
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CalendarDays, Play, Search } from "@/components/icons";
import { readableOn } from "@/lib/brand-look/color";
import type { StudioIdea } from "@/lib/studio/ideas";
import {
  planIdeaVisuals,
  type IdeaLayout,
  type IdeaTone,
  type IdeaVisualPlan,
} from "@/lib/studio/idea-visuals";
import { cn } from "@/lib/utils";
import { useBrandPictures } from "./BrandPictures";

/** The brand, as its idea cards need it. */
export type IdeaLook = {
  brand?: string | null;
  logoUrl?: string | null;
  /** The brand's strong colour (`brandInk`); ink without one. */
  color?: string | null;
  /** A second strong colour, when it has one. */
  accent?: string | null;
};

const NONE: never[] = [];

/** A plan per idea; one that was already planned never changes. */
export function useIdeaVisuals(ideas: readonly StudioIdea[]): Map<string, IdeaVisualPlan> {
  const all = useBrandPictures();
  const pictures = all?.ideas ?? NONE;
  const kept = useRef<{ for: unknown; plans: Map<string, IdeaVisualPlan> }>({
    for: pictures,
    plans: new Map(),
  });
  return useMemo(() => {
    // The pictures arrived (or the brand changed): plan again.
    const before = kept.current.for === pictures ? kept.current.plans : undefined;
    const plans = planIdeaVisuals(ideas, pictures, before);
    kept.current = { for: pictures, plans };
    return plans;
  }, [ideas, pictures]);
}

function paint(look: IdeaLook, tone: IdeaTone): CSSProperties {
  const ink = look.color ?? "#16181a";
  const pop = look.accent ?? (look.color ? `color-mix(in oklab, ${ink} 45%, white)` : "#c6f24e");
  const tones: Record<IdeaTone, [string, string]> = {
    solid: [ink, readableOn(ink)],
    tint: [`color-mix(in oklab, ${ink} 13%, white)`, `color-mix(in oklab, ${ink} 38%, #0c0d0e)`],
    night: [`color-mix(in oklab, ${ink} 24%, #0b0c0d)`, "#ffffff"],
  };
  return {
    ["--iv-ink" as string]: ink,
    ["--iv-on" as string]: readableOn(ink),
    ["--iv-pop" as string]: pop,
    backgroundColor: tones[tone][0],
    color: tones[tone][1],
  };
}

/** cqw, so every part follows the card's width. */
const u = (n: number) => `${n}cqw`;
const box = (left: number, top: number, width: number, height: number): CSSProperties => ({
  position: "absolute",
  left: u(left),
  top: u(top),
  width: u(width),
  height: u(height),
});

function Title({
  children,
  scale = 1,
  className,
  style,
}: {
  children: string;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const n = children.length;
  const size = (n > 58 ? 7.6 : n > 36 ? 8.8 : n > 20 ? 10.4 : 12.4) * scale;
  return (
    <span
      className={cn(
        "line-clamp-5 text-balance font-semibold leading-[1.08] tracking-[-0.035em]",
        className,
      )}
      style={{ fontSize: u(size), ...style }}
    >
      {children}
    </span>
  );
}

/** The title at the bottom of the card, where most layouts have it. */
function Foot({ title, scale }: { title: string; scale?: number }) {
  return (
    <span className="absolute inset-x-0 bottom-0 flex flex-col" style={{ padding: u(7.5) }}>
      <Title scale={scale}>{title}</Title>
    </span>
  );
}

type Art = (p: { idea: StudioIdea; photo: (className?: string) => ReactNode }) => ReactNode;

const bar = (w: number, h = 2.6, opacity = 0.2): CSSProperties => ({
  width: u(w),
  height: u(h),
  borderRadius: u(h),
  backgroundColor: "currentColor",
  opacity,
});

const ART: Record<IdeaLayout, Art> = {
  cover: ({ idea, photo }) => (
    <>
      {photo("absolute inset-0 size-full object-cover")}
      <span className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.82),rgb(0_0_0/0.35)_38%,transparent_64%)]" />
      <Foot title={idea.title} />
    </>
  ),
  split: ({ idea, photo }) => (
    <>
      <span className="absolute inset-x-0 top-0 h-[58%] overflow-hidden">
        {photo("size-full object-cover")}
      </span>
      <Foot title={idea.title} scale={0.94} />
    </>
  ),
  arch: ({ idea, photo }) => (
    <>
      <span
        className="overflow-hidden bg-white"
        style={{ ...box(21, 10, 58, 68), borderRadius: `${u(30)} ${u(30)} ${u(5)} ${u(5)}` }}
      >
        {photo("size-full object-cover")}
      </span>
      <span
        className="absolute inset-x-0 flex justify-center text-center"
        style={{ top: u(84), paddingInline: u(8) }}
      >
        <Title scale={0.86} className="line-clamp-3">
          {idea.title}
        </Title>
      </span>
    </>
  ),
  circle: ({ idea, photo }) => (
    <>
      <span className="rounded-full bg-[var(--iv-pop)]" style={box(27, -13, 88, 88)} />
      <span className="overflow-hidden rounded-full bg-white" style={box(33, -7, 76, 76)}>
        {photo("size-full object-cover")}
      </span>
      <Foot title={idea.title} />
    </>
  ),
  frame: ({ idea, photo }) => (
    <>
      <span
        className="absolute inset-x-0 flex justify-center"
        style={{ top: u(9), height: u(72), paddingInline: u(9) }}
      >
        {photo(
          "h-full max-w-full rounded-[3.5cqw] object-contain shadow-[0_3cqw_8cqw_rgb(0_0_0/0.2)]",
        )}
      </span>
      <Foot title={idea.title} scale={0.84} />
    </>
  ),
  phone: ({ idea, photo }) => (
    <>
      <span
        className="rounded-full bg-[var(--iv-pop)] opacity-60 blur-[14cqw]"
        style={box(18, 12, 64, 64)}
      />
      <span
        className="overflow-hidden bg-black shadow-[0_4cqw_12cqw_rgb(0_0_0/0.45)] ring-[1.4cqw] ring-black"
        style={{ ...box(28, 9, 44, 74), borderRadius: u(7) }}
      >
        {photo("size-full object-cover") ?? (
          <span className="block size-full bg-[linear-gradient(160deg,var(--iv-pop),var(--iv-ink))]" />
        )}
        <span
          className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black"
          style={{ width: u(14), height: u(14) }}
        >
          <Play className="fill-current" style={{ width: u(6), height: u(6) }} />
        </span>
      </span>
      <Foot title={idea.title} scale={0.84} />
    </>
  ),
  poster: ({ idea }) => (
    <>
      {[92, 68, 44, 20].map((d, i) => (
        <span
          key={d}
          className="rounded-full"
          style={{
            ...box(68 - d / 2, 30 - d / 2, d, d),
            backgroundColor: i % 2 ? "var(--iv-ink)" : "var(--iv-pop)",
            opacity: i % 2 ? 1 : 0.9,
          }}
        />
      ))}
      <Foot title={idea.title} scale={1.05} />
    </>
  ),
  burst: ({ idea }) => (
    <>
      <span
        className="absolute inset-0 opacity-[0.22]"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 38%, var(--iv-pop) 0deg 9deg, transparent 9deg 18deg)",
        }}
      />
      <span
        className="grid place-items-center rounded-full bg-[var(--iv-pop)]"
        style={box(33, 30, 34, 34)}
      >
        <span
          className="bg-[var(--iv-ink)]"
          style={{
            width: u(19),
            height: u(19),
            clipPath:
              "polygon(50% 0,61% 36%,98% 35%,68% 57%,79% 92%,50% 70%,21% 92%,32% 57%,2% 35%,39% 36%)",
          }}
        />
      </span>
      <span
        className="absolute inset-x-0 flex justify-center text-center"
        style={{ top: u(76), paddingInline: u(9) }}
      >
        <Title>{idea.title}</Title>
      </span>
    </>
  ),
  quote: ({ idea }) => (
    <>
      <span
        className="absolute select-none font-serif font-bold leading-none text-[var(--iv-pop)]"
        style={{ fontSize: u(92), right: u(5), top: u(4) }}
      >
        ”
      </span>
      <Foot title={idea.title} scale={1.08} />
    </>
  ),
  list: ({ idea }) => (
    <>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="flex items-center bg-white/95 text-[#16181a]"
          style={{
            ...box(10 + i * 5, 27 + i * 17, 80 - i * 5, 14),
            borderRadius: u(4),
            gap: u(3.5),
            paddingInline: u(3),
          }}
        >
          <span
            className="grid shrink-0 place-items-center rounded-full bg-[var(--iv-ink)] font-bold text-[var(--iv-on)]"
            style={{ width: u(8.4), height: u(8.4), fontSize: u(4.6) }}
          >
            {i + 1}
          </span>
          <span style={bar(40 - i * 7)} />
        </span>
      ))}
      <Foot title={idea.title} scale={0.94} />
    </>
  ),
  stack: ({ idea }) => (
    <>
      <span className="bg-white/35" style={{ ...box(26, 32, 66, 68), borderRadius: u(5) }} />
      <span className="bg-white/60" style={{ ...box(18, 28, 68, 76), borderRadius: u(5) }} />
      <span
        className="flex flex-col justify-between bg-white text-[#16181a] shadow-[0_3cqw_9cqw_rgb(0_0_0/0.16)]"
        style={{ ...box(9, 24, 70, 84), borderRadius: u(5), padding: u(6.5) }}
      >
        <span
          className="rounded-full bg-[var(--iv-ink)]"
          style={{ width: u(12), height: u(3), borderRadius: u(3) }}
        />
        <Title scale={0.86}>{idea.title}</Title>
      </span>
      <span className="absolute inset-x-0 flex justify-center" style={{ bottom: u(6), gap: u(2) }}>
        {[1, 0.35, 0.35, 0.35].map((o, i) => (
          <span key={i} style={{ ...bar(i ? 2.4 : 7, 2.4, o) }} />
        ))}
      </span>
    </>
  ),
  calendar: ({ idea }) => {
    const date = idea.date ? new Date(`${idea.date}T12:00:00`) : null;
    return (
      <>
        <span
          className="flex flex-col overflow-hidden bg-white text-[#16181a] shadow-[0_3cqw_9cqw_rgb(0_0_0/0.14)]"
          style={{ ...box(24, 22, 52, 56), borderRadius: u(7) }}
        >
          <span
            className="grid place-items-center bg-[var(--iv-ink)] font-semibold text-[var(--iv-on)]"
            style={{ height: u(15), fontSize: u(6) }}
          >
            {date ? date.toLocaleDateString("en", { month: "long" }) : null}
          </span>
          <span
            className="grid flex-1 place-items-center font-semibold tracking-[-0.05em]"
            style={{ fontSize: u(29), lineHeight: 1 }}
          >
            {date ? date.getDate() : <CalendarDays style={{ width: u(20), height: u(20) }} />}
          </span>
        </span>
        <Foot title={idea.title} scale={0.94} />
      </>
    );
  },
  chart: ({ idea }) => (
    <>
      <span
        className="absolute flex items-end"
        style={{ left: u(9), right: u(9), top: u(14), height: u(62), gap: u(3) }}
      >
        {[26, 40, 36, 62, 100].map((h, i) => (
          <span
            key={h}
            className="flex-1"
            style={{
              height: `${h}%`,
              borderRadius: u(3.5),
              backgroundColor: i === 4 ? "currentColor" : "var(--iv-pop)",
              opacity: i === 4 ? 1 : 0.45 + i * 0.12,
            }}
          />
        ))}
      </span>
      <Foot title={idea.title} />
    </>
  ),
  search: ({ idea }) => (
    <>
      <span
        className="flex items-center bg-white text-[#16181a] shadow-[0_3cqw_9cqw_rgb(0_0_0/0.16)]"
        style={{ ...box(9, 28, 82, 15), borderRadius: u(9), gap: u(3), paddingInline: u(5) }}
      >
        <Search className="shrink-0" style={{ width: u(6.4), height: u(6.4) }} />
        <span style={bar(34, 2.8, 0.75)} />
        <span className="bg-[var(--iv-ink)]" style={{ width: u(0.8), height: u(7) }} />
      </span>
      {[46, 58, 38].map((w, i) => (
        <span
          key={w}
          className="flex items-center"
          style={{ ...box(15, 50 + i * 9, 70, 6), gap: u(3) }}
        >
          <Search className="shrink-0 opacity-50" style={{ width: u(4), height: u(4) }} />
          <span style={bar(w, 2.4, 0.35)} />
        </span>
      ))}
      <Foot title={idea.title} scale={0.94} />
    </>
  ),
  chat: ({ idea }) => (
    <>
      <span
        className="absolute bg-white text-[#16181a] shadow-[0_2cqw_7cqw_rgb(0_0_0/0.1)]"
        style={{
          left: u(8),
          top: u(28),
          maxWidth: u(78),
          padding: u(6),
          borderRadius: `${u(7)} ${u(7)} ${u(7)} ${u(1.5)}`,
        }}
      >
        <Title scale={0.9}>{idea.title}</Title>
      </span>
      <span
        className="absolute flex items-center bg-[var(--iv-ink)] text-[var(--iv-on)]"
        style={{
          right: u(8),
          bottom: u(10),
          gap: u(2),
          padding: `${u(5.5)} ${u(6.5)}`,
          borderRadius: `${u(7)} ${u(7)} ${u(1.5)} ${u(7)}`,
        }}
      >
        {[1, 0.7, 0.45].map((o) => (
          <span key={o} style={bar(3.4, 3.4, o)} />
        ))}
      </span>
    </>
  ),
  versus: ({ idea }) => (
    <>
      <span
        className="absolute inset-0 bg-[var(--iv-pop)]"
        style={{ clipPath: "polygon(100% 0,100% 52%,0 78%,0 62%,58% 0)" }}
      />
      <span
        className="grid place-items-center rounded-full bg-white font-bold tracking-[-0.03em] text-[#16181a] shadow-[0_2cqw_7cqw_rgb(0_0_0/0.18)]"
        style={{ ...box(37, 34, 26, 26), fontSize: u(9.5) }}
      >
        vs
      </span>
      <Foot title={idea.title} scale={0.9} />
    </>
  ),
  page: ({ idea }) => (
    <>
      <span
        className="flex flex-col bg-white text-[#16181a] shadow-[0_3cqw_10cqw_rgb(0_0_0/0.14)]"
        style={{
          ...box(12, 24, 76, 110),
          borderRadius: u(5),
          padding: u(6),
          gap: u(4.5),
        }}
      >
        <span
          className="block w-full bg-[linear-gradient(120deg,var(--iv-ink),var(--iv-pop))]"
          style={{ height: u(26), borderRadius: u(3) }}
        />
        <Title scale={0.76} className="line-clamp-4">
          {idea.title}
        </Title>
        {[62, 58, 60, 40].map((w, i) => (
          <span key={i} style={bar(w, 2.2, 0.14)} />
        ))}
      </span>
    </>
  ),
  ticket: ({ idea }) => (
    <span
      className="flex flex-col justify-between bg-white text-[#16181a]"
      style={{
        ...box(10, 26, 80, 86),
        borderRadius: u(6),
        padding: u(7),
        maskImage: `radial-gradient(circle at 0 26%, transparent ${u(4.6)}, black ${u(4.8)}), radial-gradient(circle at 100% 26%, transparent ${u(4.6)}, black ${u(4.8)})`,
        maskSize: "51% 100%",
        maskPosition: "left, right",
        maskRepeat: "no-repeat",
      }}
    >
      <span
        className="bg-[var(--iv-ink)]"
        style={{ width: u(26), height: u(6), borderRadius: u(6) }}
      />
      <span
        className="absolute border-t-[0.7cqw] border-dashed border-black/25"
        style={{ left: u(7), right: u(7), top: "26%" }}
      />
      <Title scale={0.96}>{idea.title}</Title>
    </span>
  ),
};

/** Layouts whose own art fills the corner the logo sits in. */
const NO_LOGO: readonly IdeaLayout[] = ["arch", "frame", "phone", "chart"];

export function IdeaVisual({
  idea,
  plan,
  look,
  className,
}: {
  idea: StudioIdea;
  plan: IdeaVisualPlan;
  look: IdeaLook;
  className?: string;
}) {
  const [noLogo, setNoLogo] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  const src = plan.picture && plan.picture.src !== broken ? plan.picture.src : null;
  // A picture that won't load: the same idea as a drawn card.
  const layout: IdeaLayout =
    plan.picture && !src && plan.layout !== "phone" ? "poster" : plan.layout;
  const tone = layout === plan.layout ? plan.tone : "solid";
  const photo = (cls?: string) =>
    src ? (
      <img
        src={src}
        alt=""
        decoding="async"
        draggable={false}
        onError={() => setBroken(src)}
        className={cls}
        style={plan.picture?.from === "scene" ? { objectPosition: "50% 20%" } : undefined}
      />
    ) : null;
  return (
    <span
      data-layout={layout}
      className={cn("@container relative block overflow-hidden text-left", className)}
      style={paint(look, tone)}
    >
      {ART[layout]({ idea, photo })}
      {look.logoUrl && !noLogo && !NO_LOGO.includes(layout) ? (
        <span
          className="grid place-items-center overflow-hidden bg-white shadow-[0_1cqw_3cqw_rgb(0_0_0/0.12)]"
          style={{ ...box(7, 7, 13, 13), borderRadius: u(3.6), padding: u(2) }}
        >
          <img
            src={look.logoUrl}
            alt=""
            draggable={false}
            onError={() => setNoLogo(true)}
            className="max-h-full max-w-full object-contain"
          />
        </span>
      ) : null}
    </span>
  );
}
