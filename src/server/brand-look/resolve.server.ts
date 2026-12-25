// resolve.server.ts — the ONE way a generator gets the brand's look.
//
// Callers pass the request's VERIFIED workspace id. Brand DNA (and the look
// stored on it as `dna.look`) is read here on the server, never taken from the
// browser.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { readBrandDnaStrict } from "@/server/workspaces/brand-dna.server";
import { resolveLook, type BrandLook } from "@/lib/brand-look/resolve";
import { applyVisualTaste } from "@/lib/brand-visuals/apply";
import { loadGenerationVisualSnapshot } from "@/server/brand-visuals/service.server";
import { ProfileSchema, type VisualSnapshot } from "@/lib/brand-visuals/contracts";
import { ownDesignLine } from "@/lib/brand-visuals/bible";

export type LoadedLook = {
  visualTaste?: VisualSnapshot | null;
  look: BrandLook;
  /** The stored Brand DNA this was resolved against (server copy, never the browser's). */
  dna: Record<string, unknown> | null;
};

const TTL_MS = 60_000;
const cache = new Map<string, { at: number; value: LoadedLook }>();

/** Brand DNA saves call this (see saveBrandDna). */
export function invalidateLookCache(workspaceId: string) {
  cache.delete(workspaceId);
}

const admin = () => supabaseAdmin as unknown as SupabaseClient;

/**
 * The brand's own learned design in words (the active style direction from
 * Inspo's site or post read), or null. One small read by the verified
 * workspace id; a missing table is "no design". A failed read throws, so it is
 * retried and never cached as "no design".
 */
async function loadOwnDesign(workspaceId: string): Promise<string | null> {
  const failed = (error: { message?: string } | null) => {
    if (!error) return false;
    if (/does not exist|schema cache/i.test(error.message ?? "")) return true;
    throw new Error(`Could not load the brand's own design: ${error.message}`);
  };
  const settings = await admin()
    .from("brand_visual_settings")
    .select("active_profile_id")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (failed(settings.error)) return null;
  const id = (settings.data as { active_profile_id?: string | null } | null)?.active_profile_id;
  if (!id) return null;
  const row = await admin()
    .from("brand_visual_profiles")
    .select("profile")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .eq("status", "approved")
    .maybeSingle();
  if (failed(row.error)) return null;
  const parsed = ProfileSchema.safeParse((row.data as { profile?: unknown } | null)?.profile);
  if (!parsed.success) return null;
  return ownDesignLine(parsed.data.directions[parsed.data.selected]);
}

/** One more try after a failed read: most are a single dropped connection. */
async function twice<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch {
    return read();
  }
}

export async function loadBrandLook(
  workspaceId: string,
  opts: { dna?: Record<string, unknown> | null; includeVisualTaste?: boolean } = {},
): Promise<LoadedLook> {
  // Existing writing/chat callers retain the original Look. Media callers opt in.
  const withVisualTaste = async (value: LoadedLook): Promise<LoadedLook> => {
    if (!opts.includeVisualTaste) return value;
    const visualTaste = await loadGenerationVisualSnapshot(workspaceId, "image");
    return {
      ...value,
      visualTaste,
      look: applyVisualTaste(value.look, value.dna?.look, visualTaste),
    };
  };
  if (opts.dna !== undefined) {
    const ownDesign = await twice(() => loadOwnDesign(workspaceId)).catch((error) => {
      console.error("[brand-look] own design unavailable", error);
      return null;
    });
    return withVisualTaste({
      look: resolveLook(opts.dna as never, { ownDesign }),
      dna: opts.dna ?? null,
    });
  }
  const hit = cache.get(workspaceId);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return withVisualTaste(hit.value);
  }
  const [stored, design] = await Promise.allSettled([
    twice(() => readBrandDnaStrict(admin(), workspaceId)),
    twice(() => loadOwnDesign(workspaceId)),
  ]);
  const failure = [stored, design].find((r) => r.status === "rejected");
  if (failure) {
    // A failed read is not "no look": the last good one stands in, and nothing
    // is cached, so the next piece reads again.
    console.error("[brand-look] look read failed", failure.reason);
    const last = cache.get(workspaceId);
    if (last) return withVisualTaste(last.value);
  }
  const dna = stored.status === "fulfilled" ? (stored.value?.dna ?? null) : null;
  const ownDesign = design.status === "fulfilled" ? design.value : null;
  const value: LoadedLook = { look: resolveLook(dna as never, { ownDesign }), dna };
  if (!failure) cache.set(workspaceId, { at: Date.now(), value });
  return withVisualTaste(value);
}

/**
 * Look text for a text generator, or "" when the brand hasn't set anything
 * beyond its Brand DNA facts (those already reach the prompt as brand context).
 * Never throws — generation without a look is still generation.
 */
export async function lookTextFor(workspaceId: string, format: string): Promise<string> {
  try {
    const [{ styleBlockFor }, loaded] = await Promise.all([
      import("@/lib/brand-look/prompt"),
      loadBrandLook(workspaceId),
    ]);
    // Round 10 (`culture` pack): the market norms (modest imagery, weekend,
    // currency, numerals). Off: exactly the old text.
    const { creativeSkillsFor } = await import("@/lib/feature-flags");
    const norms = creativeSkillsFor(workspaceId).culture
      ? await import("@/server/studio/market.server")
          .then((m) => m.marketNormsBlock(workspaceId, loaded.dna))
          .catch(() => "")
      : "";
    if (!loaded.look.customized) return norms;
    const block = styleBlockFor(loaded.look, format);
    return norms ? `${block}\n\n${norms}` : block;
  } catch (error) {
    console.error("[brand-look] look text failed, using Brand DNA only", error);
    return "";
  }
}
