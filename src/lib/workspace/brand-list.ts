// brand-list.ts — what the Projects page shows, decided in one place: which
// brand comes first, which colour a brand wears, and the one thing its card says.
// Pure and browser-safe.

import { contrastRatio, hexToRgb, normalizeHex, relLuminance } from "@/lib/color";
import type { WorkspaceSummary } from "@/server/workspaces/service.server";

type Summary = WorkspaceSummary;

/** Quiet grounds for a brand with no colours yet; each brand keeps its own. */
const PLAIN_GROUNDS = ["#dfe6d6", "#e9e1d2", "#d8e3e6", "#ecdcd3", "#dedcea"] as const;

/** 0 (grey) to 1 (pure): how much of a colour a colour is. */
function chroma(hex: string): number {
  const rgb = hexToRgb(hex);
  return (Math.max(...rgb) - Math.min(...rgb)) / 255;
}

export type BrandGround = { ground: string; ink: string };

/**
 * The colour behind a brand's card: its first real colour, else its dark one
 * (a black-and-white brand is black), else a quiet one picked from its name.
 */
export function brandGround(colors: readonly string[], seed: string): BrandGround {
  const own = colors.map(normalizeHex).filter((c): c is string => c !== null);
  const lum = own.map((c) => [c, relLuminance(c)] as const);
  const ground =
    lum.find(([c, l]) => chroma(c) >= 0.15 && l >= 0.015 && l <= 0.8)?.[0] ??
    lum.find(([, l]) => l < 0.05)?.[0] ??
    plainGround(seed);
  const ink =
    contrastRatio(ground, "#111111") >= contrastRatio(ground, "#ffffff") ? "#111111" : "#ffffff";
  return { ground, ink };
}

function plainGround(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PLAIN_GROUNDS[h % PLAIN_GROUNDS.length];
}

export type BrandTone = "bad" | "wait" | "going" | "off";
export type BrandState = { label: string; tone: BrandTone };

/** The one thing worth saying about a brand, or null when all is quiet. */
export function brandState(w: Summary): BrandState | null {
  if (w.clientStatus === "paused") return { label: "Paused", tone: "off" };
  if (w.duplicateOf) return { label: "Possible duplicate", tone: "wait" };
  if (!w.onboarded) return { label: "Finish setup", tone: "wait" };
  if (w.failedCount) return { label: `${w.failedCount} failed`, tone: "bad" };
  if (w.pendingApprovals) return { label: `${w.pendingApprovals} to approve`, tone: "wait" };
  if (w.scheduledCount) return { label: `${w.scheduledCount} scheduled`, tone: "going" };
  return null;
}

export type BrandFilter = "all" | "attention" | "paused";

export function matchesFilter(w: Summary, filter: BrandFilter): boolean {
  if (filter === "paused") return w.clientStatus === "paused";
  if (filter === "attention") {
    const tone = brandState(w)?.tone;
    return tone === "bad" || tone === "wait";
  }
  return true;
}

/** Filters worth offering: only those that would show something. */
export function brandFilters(list: readonly Summary[]): { id: BrandFilter; count: number }[] {
  const ids: BrandFilter[] = ["all", "attention", "paused"];
  return ids
    .map((id) => ({ id, count: list.filter((w) => matchesFilter(w, id)).length }))
    .filter((f) => f.id === "all" || f.count > 0);
}

/** Search and paging only help once there are more brands than one look takes in. */
export const SEARCH_FROM = 7;
/** Three rows of four; the rest wait behind "Show all". */
export const FIRST_PAGE = 12;

/**
 * The brand opened last on this device comes first, then the latest work. Only
 * an order: nothing is ever opened for the person.
 */
export function arrangeBrands(list: readonly Summary[], lastOpened: string | null): Summary[] {
  return [...list].sort(
    (a, b) =>
      Number(b.id === lastOpened) - Number(a.id === lastOpened) ||
      b.lastActivityAt.localeCompare(a.lastActivityAt),
  );
}

/** A picture of a website, 4:3 so a card shows its top without cutting the sides. */
export function siteShotUrl(domain: string): string {
  return `https://s.wordpress.com/mshots/v1/${encodeURIComponent(`https://${domain}`)}?w=720&h=540`;
}
