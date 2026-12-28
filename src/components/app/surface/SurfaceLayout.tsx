"use client";

// SurfaceLayout — the one structure every large Mellox window uses (AI
// Visibility, Analytics, Inspo, Competitors, Settings...). Mellox 2.0 (Holo):
// the window sits beside the app sidebar, so its sections are a row of pill
// tabs at the top, never a second sidebar. `variant="rail"` keeps the old
// left rail for screens with no app sidebar (the admin console).
//
// The layout owns scrolling, so nothing has to be sticky with negative
// offsets: the rail never moves, the page scrolls under its own header.
// Visual values come from the `ds-*` tokens in src/styles.css; see
// docs/design-system.md.

import { useEffect, useId, useRef, type ComponentType, type ReactNode } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type SurfaceNavItem<T extends string> = {
  id: T;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** A small count shown after the label (hidden when 0 or undefined). */
  count?: number;
  /** Draw the count as a lime "new" badge rather than a quiet number. */
  highlight?: boolean;
};

export function SurfaceLayout<T extends string>({
  items,
  value,
  onChange,
  railTop,
  railBottom,
  children,
  label,
  variant = "tabs",
}: {
  items: SurfaceNavItem<T>[];
  value: T | null;
  onChange: (id: T) => void;
  /** Above the navigation (desktop only), e.g. the primary action. */
  railTop?: ReactNode;
  /** Pinned to the bottom of the rail (desktop only). */
  railBottom?: ReactNode;
  children: ReactNode;
  label: string;
  /** "tabs" (default): pill tabs on top. "rail": a left rail (admin). */
  variant?: "tabs" | "rail";
}) {
  // One animated highlight per rail, so two open surfaces never share it.
  const group = useId();
  const activeItemRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value]);
  // A new section fades in without remounting it, so nothing it holds is lost
  // and nothing can stay hidden if the animation never runs.
  const scrollRef = useRef<HTMLDivElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    if (shown.current === value) return;
    shown.current = value;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    scrollRef.current?.animate?.(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [value]);
  const pick = (id: T) => {
    // A section a person picks starts at its top.
    if (id !== value) scrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
    onChange(id);
  };
  if (variant === "tabs") {
    return (
      <div className="flex h-full min-h-0 min-w-0 flex-col">
        <nav aria-label={label} className="flex min-w-0 shrink-0 justify-center px-3 pb-1 pt-1">
          <LayoutGroup id={group}>
            <ul
              data-section-tabs
              className="flex min-w-0 max-w-full gap-0.5 overflow-x-auto rounded-full bg-[var(--ds-well-bg)] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="list"
            >
              {items.map((item) => {
                const active = item.id === value;
                const Icon = item.icon;
                return (
                  <li key={item.id} className="shrink-0">
                    <button
                      ref={active ? activeItemRef : undefined}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => pick(item.id)}
                      className={cn(
                        "group relative flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-[color,transform] active:scale-[0.97]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="tab-active"
                          aria-hidden
                          transition={{ type: "spring", stiffness: 460, damping: 38 }}
                          className="absolute inset-0 rounded-full bg-[var(--ds-card-bg)] shadow-[0_1px_2px_hsl(160_20%_10%/0.06),0_6px_16px_-8px_hsl(160_30%_12%/0.22)] dark:bg-white/[0.1]"
                        />
                      )}
                      <Icon
                        className={cn(
                          "relative h-4 w-4 shrink-0",
                          active
                            ? "text-[var(--mox-green-deep)] dark:text-[var(--mox-lime)]"
                            : "text-muted-foreground group-hover:text-foreground",
                        )}
                        strokeWidth={active ? 2.2 : 1.9}
                      />
                      <span className="relative">{item.label}</span>
                      {!!item.count && (
                        <span
                          className={cn(
                            "relative min-w-[18px] rounded-full px-1 text-center text-[11px] font-bold tabular-nums leading-[18px]",
                            item.highlight
                              ? "bg-foreground text-background"
                              : "bg-foreground/[0.07] text-muted-foreground",
                          )}
                        >
                          {item.count > 99 ? "99+" : item.count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>
        <div
          ref={scrollRef}
          className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-thin"
        >
          {railTop && (
            <div className="mx-auto hidden w-full max-w-[1100px] px-7 pt-4 lg:block [&>*]:max-w-[360px]">
              {railTop}
            </div>
          )}
          {children}
          {railBottom && (
            <div className="mx-auto hidden w-full max-w-[1100px] px-7 pb-8 lg:block">
              {railBottom}
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col lg:flex-row">
      <nav
        aria-label={label}
        className="min-h-0 min-w-0 shrink-0 border-b border-[var(--ds-card-border)] lg:flex lg:w-[220px] lg:flex-col lg:border-b-0 lg:border-r lg:bg-[var(--ds-well-bg)]/50 lg:px-3 lg:py-4"
      >
        {railTop && <div className="mb-4 hidden min-w-0 shrink-0 px-1 lg:block">{railTop}</div>}
        <LayoutGroup id={group}>
          <ul
            data-section-tabs
            className="flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] lg:min-h-0 lg:overflow-y-auto lg:flex-col lg:px-0 lg:py-0 [&::-webkit-scrollbar]:hidden"
            role="list"
          >
            {items.map((item) => {
              const active = item.id === value;
              const Icon = item.icon;
              return (
                <li key={item.id} className="shrink-0">
                  <button
                    ref={active ? activeItemRef : undefined}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => pick(item.id)}
                    className={cn(
                      "group relative flex h-11 w-full items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-[color,transform] active:scale-[0.97] lg:h-9",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:bg-[var(--ds-well-bg)] hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="rail-active"
                        aria-hidden
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                        className="absolute inset-0 rounded-full bg-[var(--ds-card-bg)] shadow-[0_1px_2px_hsl(160_20%_10%/0.06),0_6px_16px_-8px_hsl(160_30%_12%/0.22)] ring-1 ring-[var(--ds-card-border)] dark:bg-white/[0.08]"
                      />
                    )}
                    <Icon
                      className={cn(
                        "relative h-[18px] w-[18px] shrink-0",
                        active
                          ? "text-[var(--mox-green-deep)] dark:text-[var(--mox-lime)]"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                      strokeWidth={active ? 2.2 : 1.9}
                    />
                    <span className="relative min-w-0 flex-1 truncate text-left">{item.label}</span>
                    {!!item.count && (
                      <span
                        className={cn(
                          "relative min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums leading-5",
                          item.highlight
                            ? "bg-foreground text-background"
                            : "text-muted-foreground",
                        )}
                      >
                        {item.count > 99 ? "99+" : item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </LayoutGroup>
        {railBottom && (
          <div className="mt-auto hidden min-w-0 shrink-0 px-1 pt-4 lg:block">{railBottom}</div>
        )}
      </nav>
      <div
        ref={scrollRef}
        className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-thin"
      >
        {children}
      </div>
    </div>
  );
}

/**
 * A page inside a SurfaceLayout: one clear title, optional actions on the
 * right, then the content. `width` keeps reading pages from stretching.
 */
export function SurfacePage({
  title,
  subtitle,
  actions,
  children,
  width = "wide",
  className,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  width?: "narrow" | "wide";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto min-w-0 w-full px-4 pb-10 pt-5 sm:px-7 sm:pt-6",
        width === "narrow" ? "max-w-[760px]" : "max-w-[1100px]",
        className,
      )}
    >
      {(title || actions) && (
        <header className="mb-5 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 max-w-full">
            {title && <h3 className="ds-page-title break-words">{title}</h3>}
            {subtitle && (
              // One title per page; the subtitle stays for screen readers only.
              <p className="sr-only">{subtitle}</p>
            )}
          </div>
          {actions && (
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      {children}
    </div>
  );
}

/** The basic surface of these pages. `interactive` for tiles that open something. */
export function Tile({
  children,
  className,
  interactive,
  as: Tag = "div",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  as?: "div" | "section" | "li" | "article";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn("ds-tile min-w-0 p-4 sm:p-5", interactive && "ds-tile-hover", className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** A short heading above a group of tiles. */
export function GroupLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-7 flex flex-wrap items-center justify-between gap-3 first:mt-0">
      <h4 className="ds-label">{children}</h4>
      {action}
    </div>
  );
}

const TONE_TEXT = {
  default: "text-foreground",
  primary: "text-primary-ink",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
} as const;
const TONE_ICON = {
  default: "bg-foreground/[0.06] text-foreground/80",
  primary: "bg-primary/12 text-primary-ink",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  destructive: "bg-destructive/12 text-destructive",
} as const;

/** A big number with a short label — the visual unit of every overview. */
export function Stat({
  label,
  value,
  icon: Icon,
  tone = "default",
  hint,
  onClick,
}: {
  label: string;
  value: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: keyof typeof TONE_TEXT;
  hint?: ReactNode;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        {Icon && (
          <span
            className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full", TONE_ICON[tone])}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
        )}
        <span className="truncate text-[12.5px] font-medium text-muted-foreground">{label}</span>
      </div>
      <div
        className={cn(
          "mt-2.5 text-[26px] font-semibold leading-none tracking-[-0.02em]",
          TONE_TEXT[tone],
        )}
      >
        {value}
      </div>
      {hint && <div className="mt-1.5 truncate text-[12px] text-muted-foreground">{hint}</div>}
    </>
  );
  const cls = "ds-tile flex min-w-0 flex-col justify-start p-4 text-left";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        cls,
        "ds-tile-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
      )}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
