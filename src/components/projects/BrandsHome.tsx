"use client";

// The Projects page's own parts, all presentational (/projects-lab shows them
// with one, three and many brands). A brand is told apart by what is its own:
// its colour, its logo and its website, never by a badge.

import { useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight,
  Clock,
  Crown,
  ExternalLink,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Chip, SearchPill } from "@/components/app/pins";
import { SceneFilm } from "@/components/onboarding/ask/SceneFilm";
import type { WorkspaceSummary } from "@/hooks/use-workspaces";
import { opensInApp } from "@/lib/mobile/app-pages";
import { useNativeApp } from "@/lib/mobile/native";
import { faviconFor } from "@/lib/site-screenshot";
import { cn } from "@/lib/utils";
import {
  SEARCH_FROM,
  brandGround,
  brandState,
  siteShotUrl,
  type BrandFilter,
  type BrandTone,
} from "@/lib/workspace/brand-list";

type Brand = WorkspaceSummary;

export type BrandActions = {
  onOpen: () => void;
  onRename: () => void;
  /** Absent for non-owners: only the owner can delete a workspace. */
  onDelete?: () => void;
  onStatusChange: (status: Brand["clientStatus"]) => void;
};

const nameOf = (w: Brand) => w.name || w.domain || "Untitled";

const DOT: Record<BrandTone, string> = {
  bad: "bg-red-500",
  wait: "bg-amber-500",
  going: "bg-sky-500",
  off: "bg-zinc-400",
};

/** The brand's own mark on white, so any logo reads on any colour. */
export function BrandLogo({
  brand,
  size,
  className,
}: {
  brand: Brand;
  size: number;
  className?: string;
}) {
  const sources = [
    brand.logoUrl,
    brand.domain ? faviconFor(brand.domain, size > 48 ? 256 : 128) : null,
  ].filter((s): s is string => Boolean(s));
  const [failed, setFailed] = useState(0);
  const src = sources[failed];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[28%] bg-white font-semibold text-[#16191b] ring-1 ring-black/[0.08]",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed((n) => n + 1)}
          className="size-full object-contain p-[14%]"
        />
      ) : (
        nameOf(brand).slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

/**
 * A brand's cover: its website, edge to edge, once that picture is known to be
 * a real page; until then (or with no website) its logo on its own colour.
 */
function BrandCover({
  brand,
  shot,
  logo,
  className,
}: {
  brand: Brand;
  shot: boolean;
  logo: number;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const { ground } = brandGround(brand.colors, nameOf(brand));
  const ready = shot && loaded;
  // The service sends a small stand-in while it is still taking the picture.
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth >= 600) setLoaded(true);
  };
  return (
    <span
      aria-hidden
      className={cn("relative block overflow-hidden", className)}
      style={{ backgroundColor: ground }}
    >
      {!ready && (
        <span className="absolute inset-0 grid place-items-center">
          <BrandLogo brand={brand} size={logo} />
        </span>
      )}
      {shot && brand.domain && (
        <img
          src={siteShotUrl(brand.domain)}
          alt=""
          draggable={false}
          // A cached picture can be there before React listens for it.
          ref={check}
          onLoad={(e) => check(e.currentTarget)}
          className={cn(
            "absolute inset-0 size-full object-cover object-top transition-[opacity,transform] duration-500 ease-[var(--ds-ease)] group-hover:scale-[1.03]",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      <span className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/[0.08] dark:ring-white/10" />
    </span>
  );
}

function BrandMenu({
  brand,
  actions,
  className,
}: {
  brand: Brand;
  actions: BrandActions;
  className?: string;
}) {
  const paused = brand.clientStatus === "paused";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Options for ${nameOf(brand)}`}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
            className,
          )}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={actions.onOpen}>
          <ArrowRight className="mr-2 size-3.5" /> Open
        </DropdownMenuItem>
        {brand.websiteUrl && (
          <DropdownMenuItem asChild>
            <a href={brand.websiteUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="mr-2 size-3.5" /> Visit website
            </a>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={actions.onRename}>
          <Pencil className="mr-2 size-3.5" /> Rename
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => actions.onStatusChange(paused ? "active" : "paused")}>
          <Clock className="mr-2 size-3.5" /> {paused ? "Resume" : "Pause"}
        </DropdownMenuItem>
        {actions.onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={actions.onDelete}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 size-3.5" /> Delete…
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** What waits, else when the brand was last worked on. One line, never both. */
function BrandLine({ brand }: { brand: Brand }) {
  const state = brandState(brand);
  if (!state) return <>{formatRelative(brand.lastActivityAt)}</>;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span className={cn("size-1.5 shrink-0 rounded-full", DOT[state.tone])} />
      <span className="truncate whitespace-nowrap text-foreground">{state.label}</span>
    </span>
  );
}

/** A person's only brand: one wide card, not a wall with one picture in it. */
export function SoloBrand({
  brand,
  shot,
  actions,
}: {
  brand: Brand;
  shot: boolean;
  actions: BrandActions;
}) {
  return (
    <article
      data-solo-brand
      className="group ds-enter relative grid overflow-hidden rounded-[28px] border border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] md:grid-cols-[1.35fr_1fr]"
    >
      <BrandCover brand={brand} shot={shot} logo={104} className="aspect-[16/10]" />
      <div className="flex min-w-0 flex-col justify-center gap-5 p-6 sm:p-10">
        <div className="flex items-start justify-between">
          <BrandLogo brand={brand} size={56} />
          <BrandMenu
            brand={brand}
            actions={actions}
            className="text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground"
          />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-[28px] font-bold leading-tight tracking-[-0.035em] sm:text-[34px]">
            {nameOf(brand)}
          </h2>
          <p className="mt-1 truncate text-[14px] text-muted-foreground">
            <BrandLine brand={brand} />
          </p>
        </div>
        <button
          type="button"
          onClick={actions.onOpen}
          className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-foreground px-6 text-[14px] font-semibold text-background transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2"
        >
          Open <ArrowRight className="size-4" />
        </button>
      </div>
    </article>
  );
}

/** One brand among others: its website, its name, and what waits there. */
export function BrandTile({
  brand,
  index,
  shot,
  last,
  actions,
}: {
  brand: Brand;
  index: number;
  shot: boolean;
  /** Opened last on this device. */
  last: boolean;
  actions: BrandActions;
}) {
  return (
    <article
      data-brand-tile
      className="group ds-rise min-w-0"
      style={{ "--i": index } as CSSProperties}
    >
      <button
        type="button"
        onClick={actions.onOpen}
        aria-label={`Open ${nameOf(brand)}`}
        className="block w-full rounded-[20px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/60"
      >
        <BrandCover
          brand={brand}
          shot={shot}
          logo={72}
          className={cn(
            "aspect-[16/11] rounded-[20px]",
            brand.clientStatus === "paused" && "opacity-50 grayscale",
          )}
        />
      </button>
      <div className="flex items-center gap-2.5 pt-3">
        {/* Two across on a phone leaves room for the name only. */}
        <BrandLogo brand={brand} size={34} className="hidden sm:grid" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-semibold leading-tight tracking-[-0.01em]">
            {nameOf(brand)}
          </h3>
          <p className="truncate text-[12px] text-muted-foreground">
            {last && !brandState(brand) ? "Opened last" : <BrandLine brand={brand} />}
          </p>
        </div>
        <BrandMenu
          brand={brand}
          actions={actions}
          className="text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100 sm:data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
        />
      </div>
    </article>
  );
}

/** The same brand as a row, for people who work through a long list by name. */
export function BrandRow({ brand, actions }: { brand: Brand; actions: BrandActions }) {
  return (
    <li className="group flex items-center gap-3 border-b border-[var(--ds-card-border)] px-2 py-2.5 last:border-0 hover:bg-[var(--ds-well-bg)] sm:px-4">
      <button
        type="button"
        onClick={actions.onOpen}
        aria-label={`Open ${nameOf(brand)}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <BrandLogo brand={brand} size={36} />
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{nameOf(brand)}</span>
        <span className="hidden min-w-0 flex-1 truncate text-[13px] text-muted-foreground md:block">
          {brand.domain ?? brand.industry}
        </span>
        <span className="w-36 shrink-0 truncate text-right text-[12.5px] text-muted-foreground sm:text-left">
          <BrandLine brand={brand} />
        </span>
      </button>
      <BrandMenu
        brand={brand}
        actions={actions}
        className="text-muted-foreground hover:bg-[var(--ds-well-bg-hover)] hover:text-foreground"
      />
    </li>
  );
}

const FILTER_LABEL: Record<BrandFilter, string> = {
  all: "All",
  attention: "Needs you",
  paused: "Paused",
};

export type BrandLayout = "grid" | "list";

/** The heading over the other brands. Its tools only appear once they help. */
export function BrandsToolbar({
  title,
  total,
  searchLabel,
  query,
  onQuery,
  filters,
  filter,
  onFilter,
  layout,
  onLayout,
}: {
  title: string;
  total: number;
  searchLabel: string;
  query: string;
  onQuery: (value: string) => void;
  filters: { id: BrandFilter; count: number }[];
  filter: BrandFilter;
  onFilter: (value: BrandFilter) => void;
  layout: BrandLayout;
  onLayout: (value: BrandLayout) => void;
}) {
  const many = total >= SEARCH_FROM;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <h2 className="mr-auto text-[20px] font-bold tracking-[-0.025em]">{title}</h2>
      {many && filters.length > 1 && (
        <div data-chip-row className="order-last flex w-full gap-2 md:order-none md:w-auto">
          {filters.map((f) => (
            <Chip key={f.id} on={filter === f.id} onClick={() => onFilter(f.id)}>
              {FILTER_LABEL[f.id]}
              {f.id !== "all" && <span className="tabular-nums opacity-70">{f.count}</span>}
            </Chip>
          ))}
        </div>
      )}
      {many && (
        <>
          <SearchPill
            value={query}
            onChange={onQuery}
            placeholder={searchLabel}
            label={searchLabel}
            className="order-last w-full sm:order-none sm:w-60"
          />
          <div
            role="group"
            aria-label="Layout"
            className="flex rounded-full bg-[var(--ds-well-bg)] p-0.5"
          >
            {(["grid", "list"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={id === "grid" ? "Show as pictures" : "Show as a list"}
                aria-pressed={layout === id}
                onClick={() => onLayout(id)}
                className={cn(
                  "grid size-8 place-items-center rounded-full transition-colors",
                  layout === id
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {id === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The top of the page: Mox's landscape is the background itself, edge to edge,
 * and melts into the page. He stands on the left, the words on the right.
 */
export function BrandsHero({
  title,
  still,
  children,
}: {
  title: ReactNode;
  /** Reduced motion: only the picture. */
  still: boolean;
  children: ReactNode;
}) {
  return (
    <section className="brands-hero" data-testid="brands-hero">
      <div aria-hidden className="brands-hero__scene">
        <SceneFilm name="day" still={still} className="brands-hero__film" />
      </div>
      <div className="brands-hero__inner">
        <div className="brands-hero__words ds-enter">
          <h1 className="text-[32px] font-bold leading-[1.04] tracking-[-0.04em] text-balance sm:text-[48px]">
            {title}
          </h1>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </section>
  );
}

export type PlanPillProps = {
  plan: string;
  brands: { used: number; max: number } | null;
  credits: number;
  /** Few or no credits left. */
  low: boolean;
  onManage: () => void;
  /** Absent when there is nothing bigger to offer, or in the phone app. */
  onUpgrade?: () => void;
};

/** The plan, always in view in the top bar: its name, its brands, its credits. */
export function PlanPillView({ plan, brands, credits, low, onManage, onUpgrade }: PlanPillProps) {
  return (
    <div
      data-testid="plan-pill"
      className="flex h-10 items-center rounded-full bg-[var(--ds-card-bg)] p-1 text-[13px] ring-1 ring-[var(--ds-card-border)]"
    >
      <button
        type="button"
        onClick={onManage}
        title="Plan & billing"
        className="flex h-8 items-center gap-3 whitespace-nowrap rounded-full px-3 tabular-nums transition hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <b className="font-semibold">{plan}</b>
        {brands && (
          <span className="hidden text-muted-foreground md:inline">
            {brands.used} of {brands.max} {brands.max === 1 ? "brand" : "brands"}
          </span>
        )}
        <span
          className={cn(
            "hidden sm:inline",
            low ? "font-semibold text-warning" : "text-muted-foreground",
          )}
        >
          {credits.toLocaleString("en-US")} credits
        </span>
      </button>
      {onUpgrade && (
        <button
          type="button"
          onClick={onUpgrade}
          aria-label="Upgrade"
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground px-2.5 sm:px-3.5 font-semibold text-background transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Crown className="size-3.5" />
          <span className="hidden sm:inline">Upgrade</span>
        </button>
      )}
    </div>
  );
}

const FOOT_LINKS = [
  { label: "Docs", href: "/docs" },
  { label: "Changelog", href: "/changelog" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "AI safety & report abuse", href: "/safety" },
  { label: "Help", href: "mailto:support@mellox.ai?subject=Mellox%20AI%20support" },
] as const;

/** Quiet links over the wordmark: the page's signature, not another card. */
export function BrandsFoot() {
  const native = useNativeApp();
  return (
    <footer className="mt-auto overflow-hidden pt-16 text-muted-foreground">
      <nav
        aria-label="Footer"
        className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 text-[13px]"
      >
        {FOOT_LINKS.filter(
          (l) => !native || l.href.startsWith("mailto:") || opensInApp(l.href),
        ).map((l) => (
          <a
            key={l.href}
            href={l.href}
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {l.label}
          </a>
        ))}
      </nav>
      <p aria-hidden className="brand-signature">
        MELLOX
      </p>
    </footer>
  );
}

function formatRelative(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 35) return `${Math.floor(days / 7)}w ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
