// carousel-render.server.tsx — turns carousel slides into the images that get
// published. It draws the same SlideArt element the Studio preview shows
// (next/og: satori + resvg), then encodes JPEG, which every social network
// accepts. No model call and no provider: rendering costs nothing.
//
// Fonts come from src/server/fonts/font-data.server.ts: the brand's uploaded
// file when its font is an upload, else catalogue families from the bundled
// copy, the disk cache or Google Fonts once. If none loads the renderer's
// built-in face is used, so a slide is never lost to a font.
import "server-only";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { SlideArt } from "@/lib/studio/carousel/SlideArt";
import {
  canRenderText,
  isRtlText,
  RTL_FONT,
  carouselCanvas,
  isSeamless,
  type CarouselDesign,
  type CarouselTheme,
} from "@/lib/studio/carousel/design";
import { SCREEN_ASPECT, type PhotoFrame } from "@/lib/studio/carousel/photos";
import type { CarouselSlide } from "@/lib/studio/jobs";
import { loadFontFaces, type FontFace } from "@/server/fonts/font-data.server";
import { PHOTO_PIXEL_LIMIT } from "@/server/assets/image-limits";

/** The faces for these families (font-data.server: upload, cache, then Google once). */
export async function loadFonts(
  families: string[],
  opts: { workspaceId?: string | null } = {},
): Promise<FontFace[]> {
  return loadFontFaces(families, opts);
}

export type CarouselRenderInput = {
  slides: CarouselSlide[];
  design: CarouselDesign;
  theme: CarouselTheme;
  ratio: string | null | undefined;
  brand: string;
  site?: string | null;
  /** The generated cover picture's bytes, if there is one. */
  coverArt?: Buffer | null;
  /** The brand's own pictures, in photo order; null where one couldn't be read. */
  photos?: ({ bytes: Buffer; frame: PhotoFrame } | null)[] | null;
  /** The story structure; a running joke has its own layout. */
  structure?: string | null;
  /** The verified workspace: its uploaded font is drawn when the theme uses it. */
  workspaceId?: string | null;
};

/**
 * A picture ready for a slide: a screen cut to its window's shape from the
 * top (the first screen of a page is what people recognise), a photo kept
 * whole and made light enough to draw.
 */
export async function slidePhotoData(
  bytes: Buffer,
  frame: PhotoFrame,
): Promise<{ src: string; frame: PhotoFrame } | null> {
  try {
    const image = sharp(bytes, { limitInputPixels: PHOTO_PIXEL_LIMIT, failOn: "none" }).rotate();
    const fitted =
      frame === "photo"
        ? image.resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
        : image.resize(
            frame === "phone" ? 700 : 1280,
            Math.round((frame === "phone" ? 700 : 1280) / SCREEN_ASPECT[frame]),
            { fit: "cover", position: "north" },
          );
    const jpeg = await fitted.jpeg({ quality: 86 }).toBuffer();
    return { src: `data:image/jpeg;base64,${jpeg.toString("base64")}`, frame };
  } catch (error) {
    console.warn("[carousel] slide photo unreadable, drawing without it", error);
    return null;
  }
}

/** Slides this renderer can draw faithfully (see canRenderText). */
export function carouselRenderable(
  input: Pick<CarouselRenderInput, "slides" | "brand">,
  /** Round 9 (flag `scripts`): Arabic and Urdu are drawn right to left in Vazirmatn. */
  opts: { arabic?: boolean } = {},
): boolean {
  return canRenderText(
    [input.brand, ...input.slides.flatMap((s) => [s.heading, s.body, s.kicker ?? ""])].join(" "),
    opts,
  );
}

/** One JPEG per slide, in order. Throws if a slide can't be drawn. */
export async function renderCarouselSlides(input: CarouselRenderInput): Promise<Buffer[]> {
  const { width, height } = carouselCanvas(input.ratio);
  // Arabic-script slides use the one font that draws joined letters correctly.
  const rtl = input.slides.some((s) => isRtlText(`${s.heading} ${s.body} ${s.kicker ?? ""}`));
  const theme = rtl ? { ...input.theme, headingFont: RTL_FONT, bodyFont: RTL_FONT } : input.theme;
  const fonts = await loadFonts([theme.headingFont, theme.bodyFont], {
    workspaceId: input.workspaceId,
  });
  // Without its font, next/og reaches for a fallback that breaks joined
  // letters (or crashes); the caller then keeps the old carousel instead.
  if (rtl && !fonts.some((f) => f.name === RTL_FONT)) {
    throw new Error(`[carousel] ${RTL_FONT} unavailable; Arabic-script slides not drawn`);
  }

  let coverImage: string | null = null;
  if (input.coverArt?.length) {
    try {
      // A seamless carousel lays the whole picture behind all its slides, so
      // it is kept whole; a cover is cut to the one slide it sits on.
      const fitted = await (
        isSeamless(input.design)
          ? sharp(input.coverArt).resize({ width: 1920, withoutEnlargement: true })
          : sharp(input.coverArt).resize(width, height, { fit: "cover" })
      )
        .jpeg({ quality: 88 })
        .toBuffer();
      coverImage = `data:image/jpeg;base64,${fitted.toString("base64")}`;
    } catch (error) {
      console.warn("[carousel] cover picture unreadable, drawing without it", error);
    }
  }

  const photos = await Promise.all(
    (input.photos ?? []).map((p) => (p ? slidePhotoData(p.bytes, p.frame) : null)),
  );

  const out: Buffer[] = [];
  for (let index = 0; index < input.slides.length; index++) {
    const image = new ImageResponse(
      <SlideArt
        slides={input.slides}
        index={index}
        design={input.design}
        theme={theme}
        width={width}
        height={height}
        brand={input.brand}
        site={input.site}
        coverImage={coverImage}
        photos={photos}
        structure={input.structure}
      />,
      { width, height, ...(fonts.length ? { fonts } : {}) },
    );
    const png = Buffer.from(await image.arrayBuffer());
    out.push(await sharp(png).jpeg({ quality: 92, mozjpeg: true }).toBuffer());
  }
  return out;
}
