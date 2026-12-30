"use client";

// How the Projects page lays brands out, for one, a few or many. One brand is
// a wide card; a few are large tiles; many get search, filters, a list view
// and a first page. Presentational: the page passes data and actions in.

import { useMemo, useState } from "react";
import type { WorkspaceSummary } from "@/hooks/use-workspaces";
import {
  FIRST_PAGE,
  arrangeBrands,
  brandFilters,
  matchesFilter,
  type BrandFilter,
} from "@/lib/workspace/brand-list";
import { cn } from "@/lib/utils";
import {
  BrandRow,
  BrandTile,
  BrandsToolbar,
  SoloBrand,
  type BrandActions,
  type BrandLayout,
} from "./BrandsHome";

const LAYOUT_KEY = "projects:layout";
const readLayout = (): BrandLayout => {
  try {
    return localStorage.getItem(LAYOUT_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
};

export function BrandsView({
  brands,
  lastOpened,
  shots,
  nouns,
  searchLabel,
  actionsFor,
}: {
  brands: WorkspaceSummary[];
  lastOpened: string | null;
  /** Domains whose website picture is worth showing. */
  shots: ReadonlySet<string>;
  nouns: string;
  searchLabel: string;
  actionsFor: (brand: WorkspaceSummary) => BrandActions;
}) {
  const [query, setQuery] = useState("");
  const [picked, setFilter] = useState<BrandFilter>("all");
  const [layout, setLayout] = useState<BrandLayout>(readLayout);
  const [all, setAll] = useState(false);

  const list = useMemo(() => arrangeBrands(brands, lastOpened), [brands, lastOpened]);
  const filters = useMemo(() => brandFilters(brands), [brands]);
  // The last brand a filter showed may just have been resumed or approved.
  const filter = filters.some((f) => f.id === picked) ? picked : "all";
  const needle = query.trim().toLowerCase();
  const looking = needle !== "" || filter !== "all";
  const found = list.filter(
    (w) =>
      matchesFilter(w, filter) &&
      (!needle || [w.name, w.domain, w.industry].some((v) => v?.toLowerCase().includes(needle))),
  );
  const shown = looking || all ? found : found.slice(0, FIRST_PAGE);
  const hasShot = (w: WorkspaceSummary) => Boolean(w.domain && shots.has(w.domain));

  if (list.length === 1) {
    return (
      <section id="your-brands" className="scroll-mt-20">
        <SoloBrand brand={list[0]} shot={hasShot(list[0])} actions={actionsFor(list[0])} />
      </section>
    );
  }

  return (
    <section id="your-brands" className="scroll-mt-20">
      <BrandsToolbar
        title={`Your ${nouns}`}
        total={brands.length}
        searchLabel={searchLabel}
        query={query}
        onQuery={setQuery}
        filters={filters}
        filter={filter}
        onFilter={setFilter}
        layout={layout}
        onLayout={(next) => {
          setLayout(next);
          try {
            localStorage.setItem(LAYOUT_KEY, next);
          } catch {
            // Private windows: the choice just isn't kept.
          }
        }}
      />
      {shown.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-[15px] font-medium">No {nouns} found</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="mt-2 text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Show all
          </button>
        </div>
      ) : layout === "list" && brands.length > FIRST_PAGE / 2 ? (
        <ul className="overflow-hidden rounded-[20px] border border-[var(--ds-card-border)]">
          {shown.map((w) => (
            <BrandRow key={w.id} brand={w} actions={actionsFor(w)} />
          ))}
        </ul>
      ) : (
        <div
          className={cn(
            "grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3",
            // A few brands stay large; many sit four across.
            brands.length > 6 && "lg:grid-cols-4",
          )}
        >
          {shown.map((w, i) => (
            <BrandTile
              key={w.id}
              brand={w}
              index={i}
              shot={hasShot(w)}
              last={w.id === lastOpened}
              actions={actionsFor(w)}
            />
          ))}
        </div>
      )}
      {shown.length < found.length && (
        <div className="mt-9 text-center">
          <button
            type="button"
            onClick={() => setAll(true)}
            className="h-10 rounded-full bg-[var(--ds-well-bg)] px-6 text-[14px] font-semibold transition hover:bg-[var(--ds-well-bg-hover)]"
          >
            Show all {found.length}
          </button>
        </div>
      )}
    </section>
  );
}
