import "server-only";
// When Inspo's site capture lands (Playwright, the fonts the browser really
// drew), Brand DNA's scan-detected fonts are re-ranked with that measurement
// (Round 10). Only fonts the scan wrote are touched: once a person changed
// them, the measurement is left alone. Fails open.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  measuredFontSignals,
  pickDetectedFonts,
  rankFonts,
  type FontSignal,
  type MeasuredFonts,
} from "@/lib/crawl/fonts";
import { readBrandDna, writeBrandDna } from "@/server/workspaces/brand-dna.server";
import { invalidateLookCache } from "@/server/brand-look/resolve.server";

/** Capture tokens (capture.server.ts) as measured fonts. Pure. */
export function measuredFromTokens(tokens: unknown): MeasuredFonts | null {
  if (!tokens || typeof tokens !== "object") return null;
  const t = tokens as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    headings: arr(t.headings).filter(
      (h) => h && typeof h === "object",
    ) as MeasuredFonts["headings"],
    buttons: arr(t.buttons).filter((b) => b && typeof b === "object") as MeasuredFonts["buttons"],
    body: typeof t.bodyFont === "string" ? t.bodyFont : null,
    fonts: arr(t.fonts).filter((f): f is string => typeof f === "string"),
  };
}

/** The families the scan wrote, read back from its source note. Pure. */
export function scanWrittenFonts(dna: Record<string, unknown>): string[] | null {
  const source = (dna.sources as Record<string, { label?: string; snippet?: string }> | undefined)
    ?.fonts;
  if (!source?.label?.startsWith("Detected") || !source.snippet) return null;
  return source.snippet
    .split(",")
    .map((s) => s.replace(/\s*\(closest free:[^)]*\)\s*$/, "").trim())
    .filter(Boolean);
}

/**
 * The re-ranked list, or null when nothing should change. Pure: the stored
 * fonts must still be exactly what the scan wrote, and the measurement must
 * name at least one family.
 */
export function adoptMeasured(
  dna: Record<string, unknown>,
  measured: MeasuredFonts | null,
): string[] | null {
  const current = Array.isArray(dna.fonts)
    ? (dna.fonts as unknown[]).filter((f): f is string => typeof f === "string")
    : [];
  const written = scanWrittenFonts(dna);
  if (current.length && (!written || written.join("|") !== current.join("|"))) return null;
  const signals: FontSignal[] = measuredFontSignals(measured);
  if (!signals.length) return null;
  // The scan's own ranking stays as a weaker signal (CSS read, not drawn).
  current.forEach((family, i) =>
    signals.push({
      family,
      score: 3 - i,
      role: i === 0 ? "heading" : "body",
      source: "css-selector",
    }),
  );
  const next = pickDetectedFonts(rankFonts(signals), [], 3);
  return next.join("|") === current.join("|") ? null : next;
}

export async function adoptMeasuredFonts(args: {
  workspaceId: string;
  userId: string;
  tokens: unknown;
}): Promise<boolean> {
  try {
    const db = supabaseAdmin as unknown as SupabaseClient;
    const stored = await readBrandDna(db, args.workspaceId);
    if (!stored) return false;
    const next = adoptMeasured(stored.dna, measuredFromTokens(args.tokens));
    if (!next) return false;
    const sources = (stored.dna.sources ?? {}) as Record<string, unknown>;
    await writeBrandDna({
      workspaceId: args.workspaceId,
      userId: args.userId,
      dna: {
        ...stored.dna,
        fonts: next,
        sources: {
          ...sources,
          fonts: {
            ...((sources.fonts as object) ?? {}),
            label: "Detected and measured on your site",
            snippet: next.join(", "),
          },
        },
      },
    });
    invalidateLookCache(args.workspaceId);
    return true;
  } catch (error) {
    console.warn(
      "[fonts] measured fonts not adopted",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}
