"use client";

// Home's small pieces (Mellox 2.0, ADR-0044):
//   CreatorPhone  a creator Reel playing, hook text sliding in
//   NeedsAndNews  what is left to finish and what the brains found lately
// Pictures are decoration and never show a number; the lists come from the
// free Brain overview only. CSS keyframes live in styles.css (`home-*`), off
// for reduced motion.

import type { CSSProperties } from "react";
import { ArrowRight, Play } from "@/components/icons";
import type { BrainTileId, HomeNeed, HomeUpdate } from "@/lib/home/explore";

const vars = (v: Record<string, string>) => v as CSSProperties;

/* ── Creator video: a Reel playing ───────────────────────────────────── */

export function CreatorPhone({ photo, hook }: { photo: string; hook: string }) {
  return (
    <span
      aria-hidden
      className="relative block h-[176px] w-[99px] shrink-0 overflow-hidden rounded-[20px] @2xl:h-[248px] @2xl:w-[140px] border-[3px] border-foreground/85 bg-foreground"
    >
      <img
        src={photo}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
      <span className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 to-black/55" />
      <span className="home-hook absolute inset-x-2 bottom-5 rounded-md bg-white px-1.5 py-1 text-center text-[11px] font-extrabold leading-tight text-black shadow">
        {hook}
      </span>
      <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-black/45 text-white">
        <Play className="size-3" />
      </span>
      <span className="absolute inset-x-2 bottom-2 h-[3px] overflow-hidden rounded-full bg-white/30">
        <span className="home-play block h-full w-full rounded-full [background:var(--mox-gradient)]" />
      </span>
    </span>
  );
}

/* ── What to finish, and what is new ─────────────────────────────────── */

export function NeedsAndNews({
  needs,
  updates,
  onOpen,
}: {
  needs: HomeNeed[];
  updates: HomeUpdate[];
  onOpen: (brain: BrainTileId) => void;
}) {
  if (!needs.length && !updates.length) return null;
  return (
    <div className="grid grid-cols-1 gap-2.5 @xl:grid-cols-2">
      {needs.length ? (
        <div className="ds-card ds-rise p-4" style={vars({ "--i": "1" })}>
          <p className="ds-label">To finish</p>
          <ul className="mt-2 flex flex-col">
            {needs.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => onOpen(n.brain)}
                  className="group flex w-full items-center gap-2.5 rounded-[12px] px-1.5 py-1.5 max-md:min-h-10 text-left text-[13px] font-medium transition-colors hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    aria-hidden
                    className="size-4 shrink-0 rounded-full border-[1.5px] border-foreground/25"
                  />
                  <span className="min-w-0 flex-1 truncate">{n.label}</span>
                  <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {updates.length ? (
        <div className="ds-card ds-rise p-4" style={vars({ "--i": "2" })}>
          <p className="ds-label">Lately</p>
          <ul className="mt-2 flex flex-col">
            {updates.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => onOpen(u.brain)}
                  className="group flex w-full items-center gap-2.5 rounded-[12px] px-1.5 py-1.5 max-md:min-h-10 text-left text-[13px] transition-colors hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{u.title}</span>
                  {u.when ? (
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {u.when}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
