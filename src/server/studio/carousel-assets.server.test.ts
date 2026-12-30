// What a carousel publishes: current slides as stored, edited slides redrawn,
// and nothing at all when edited slides can't be redrawn.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { carouselTheme } from "@/lib/studio/carousel/design";
import { normalizeSlides } from "@/lib/studio/carousel/story";
import { createMemoryDb } from "../../../tests/fixtures/memory-supabase";

const h = vi.hoisted(() => ({ db: null as any, render: vi.fn(), persist: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return h.db;
  },
}));
vi.mock("@/server/assets/persist.server", () => ({ persistAsset: h.persist }));
vi.mock("@/server/assets/storage.server", () => ({
  downloadAssetObject: async () => ({ data: null, error: new Error("none") }),
}));
vi.mock("./carousel-render.server", async () => {
  const { canRenderText } = await import("@/lib/studio/carousel/design");
  return {
    carouselRenderable: (input: { slides: { heading: string; body: string }[] }) =>
      canRenderText(input.slides.map((s) => s.heading + s.body).join(" ")),
    renderCarouselSlides: h.render,
  };
});

const { ensureCarouselMedia, storeCarouselSlides } = await import("./carousel-assets.server");

const WS = "11111111-1111-4111-8111-111111111111";
const slides = normalizeSlides(
  [
    { heading: "Cover", body: "One" },
    { heading: "Point", body: "Two" },
    { heading: "Save this", body: "Three" },
  ],
  3,
);
const spec = {
  design: {
    v: 1 as const,
    look: "soft" as const,
    colorway: "light" as const,
    motif: "orbit" as const,
  },
  theme: carouselTheme({ palette: { primary: "#d4482f" }, colorway: "light" }),
  brand: "Acme",
  ratio: "4:5",
};

const row = () => h.db.rows("content_items")[0];
const edit = (body: string) => {
  const item = structuredClone(row());
  item.meta.slides[1].body = body;
  return item;
};

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  let n = 0;
  h.render
    .mockReset()
    .mockImplementation(async (a: { slides: unknown[] }) => a.slides.map(() => Buffer.from("x")));
  h.persist.mockReset().mockImplementation(async () => {
    n += 1;
    return { ok: true, asset: { id: `a${n}`, storage_path: `workspace/${WS}/assets/s${n}.jpg` } };
  });
  h.db = createMemoryDb({
    content_items: [
      { id: "c1", workspace_id: WS, kind: "carousel", meta: { studio_type: "carousel", slides } },
    ],
  });
  await storeCarouselSlides({ workspaceId: WS, contentItemIds: ["c1"], slides, spec });
  h.render.mockClear();
});

describe("ensureCarouselMedia", () => {
  it("returns the stored slides of an unedited carousel without drawing", async () => {
    expect(row().meta.carousel.render_mode).toBe("drawn");
    expect(await ensureCarouselMedia(row())).toEqual(row().meta.asset_storage_paths);
    expect(h.render).not.toHaveBeenCalled();
  });

  it("redraws an edited carousel", async () => {
    const before = row().meta.asset_storage_paths;
    const paths = await ensureCarouselMedia(edit("New words"));
    expect(paths).toHaveLength(3);
    expect(paths).not.toEqual(before);
  });

  it("answers null when edited slides can't be drawn or stored", async () => {
    expect(await ensureCarouselMedia(edit("Done ✓"))).toBeNull();
    h.render.mockRejectedValue(new Error("no font"));
    expect(await ensureCarouselMedia(edit("New words"))).toBeNull();
  });

  it("keeps the stored slides when nobody edited them but a redraw fails", async () => {
    // As after a renderer change: the full hash is old, the content is not.
    const item = structuredClone(row());
    item.meta.carousel.hash = "older-renderer";
    h.render.mockRejectedValue(new Error("storage down"));
    expect(await ensureCarouselMedia(item)).toEqual(item.meta.asset_storage_paths);
    expect(h.render).toHaveBeenCalled();
  });
});
