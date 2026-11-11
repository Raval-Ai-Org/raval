import "server-only";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { canRenderText, carouselFont } from "@/lib/studio/carousel/design";
import { typePlanIssues, type TypePlan } from "@/lib/studio/creative/type-layouts";
import { loadFonts } from "@/server/studio/carousel-render.server";

/**
 * Draws a type plan's exact words over the generated scene (ADR-0047). The
 * scene is cover-fitted into its box; the words are drawn by next/og, the same
 * engine as the carousel slides, so they are always spelt as written.
 * Throws when the words can't be drawn (a script the fonts don't cover, or a
 * plan with issues): the caller then keeps the plain scene.
 */
export async function composeTypeLayout(args: {
  art: Buffer;
  plan: TypePlan;
  fonts?: { heading?: string | null; body?: string | null } | null;
  weight?: number | null;
}): Promise<Buffer> {
  const { plan } = args;
  const issues = typePlanIssues(plan);
  if (!plan.fits || issues.length)
    throw new Error(`The type layout doesn't hold these words: ${issues.join("; ") || "too long"}`);
  const all = [plan.headline, plan.support, plan.cta, plan.badge, plan.brand]
    .filter(Boolean)
    .map((t) => t!.text)
    .join(" ");
  if (!canRenderText(all)) throw new Error("These words need a font the composer can't draw yet.");
  const heading = carouselFont(args.fonts?.heading, "Inter");
  const body = carouselFont(args.fonts?.body, "Inter");
  const fonts = await loadFonts([heading, body]);
  const fitted = await sharp(args.art)
    .resize(plan.art.w, plan.art.h, { fit: "cover", position: "attention" })
    .jpeg({ quality: 90 })
    .toBuffer();
  const source = `data:image/jpeg;base64,${fitted.toString("base64")}`;
  const c = plan.colours;
  const panel = plan.panel;
  const fade = panel && panel.gradient === "up" ? Math.round(panel.h * 0.45) : 0;
  const center = plan.align === "center";
  const abs = (b: { x: number; y: number; w: number; h: number }) => ({
    position: "absolute" as const,
    left: b.x,
    top: b.y,
    width: b.w,
    height: b.h,
  });
  const image = new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: plan.width,
        height: plan.height,
        background: c.panel,
        fontFamily: body,
      }}
    >
      <img src={source} alt="" style={{ ...abs(plan.art), objectFit: "cover" }} />
      {panel ? (
        <div
          style={{
            ...abs({ ...panel, y: panel.y - fade, h: panel.h + fade }),
            display: "flex",
            // Satori refuses style keys set to undefined: one or the other.
            ...(panel.gradient === "up"
              ? {
                  backgroundImage: `linear-gradient(to top, ${rgba(c.panel, panel.opacity)} ${Math.round(
                    (panel.h / (panel.h + fade)) * 100,
                  )}%, ${rgba(c.panel, 0)} 100%)`,
                }
              : { backgroundColor: rgba(c.panel, panel.opacity) }),
          }}
        />
      ) : null}
      {/* Brand name and headline as one block, held against the words below
          it: the planned line count is cautious, so real text may need less. */}
      <div
        style={{
          ...abs({
            x: plan.headline.box.x,
            y: plan.brand?.box.y ?? plan.headline.box.y,
            w: plan.headline.box.w,
            h:
              plan.headline.box.y +
              plan.headline.box.h -
              (plan.brand?.box.y ?? plan.headline.box.y),
          }),
          display: "flex",
          flexDirection: "column",
          justifyContent: center ? "center" : "flex-end",
          alignItems: center ? "center" : "flex-start",
          gap: Math.round(plan.width * 0.016),
        }}
      >
        {plan.brand ? (
          <div
            style={{
              display: "flex",
              fontSize: plan.brand.size,
              color: c.muted,
              letterSpacing: plan.brand.size * 0.08,
              textTransform: "uppercase",
            }}
          >
            {plan.brand.text}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            textAlign: center ? "center" : "left",
            fontFamily: heading,
            fontWeight: args.weight ?? 700,
            fontSize: plan.headline.size,
            lineHeight: 1.12,
            letterSpacing: -plan.headline.size * 0.02,
            color: c.ink,
          }}
        >
          {plan.headline.text}
        </div>
      </div>
      {plan.support ? (
        <div
          style={{
            ...abs(plan.support.box),
            display: "flex",
            justifyContent: center ? "center" : "flex-start",
            textAlign: center ? "center" : "left",
            fontSize: plan.support.size,
            lineHeight: 1.12,
            color: c.muted,
          }}
        >
          {plan.support.text}
        </div>
      ) : null}
      {plan.cta ? (
        <div
          style={{
            ...abs(plan.cta.box),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: plan.cta.box.h / 2,
            background: c.accent,
            color: c.accentInk,
            fontSize: plan.cta.size,
            fontWeight: 600,
          }}
        >
          {plan.cta.text}
        </div>
      ) : null}
      {plan.badge ? (
        <div
          style={{
            ...abs(plan.badge.box),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: plan.badge.diameter / 2,
            background: c.accent,
            color: c.accentInk,
            fontFamily: heading,
            fontWeight: 800,
            fontSize: plan.badge.size,
            textAlign: "center",
          }}
        >
          {plan.badge.text}
        </div>
      ) : null}
    </div>,
    { width: plan.width, height: plan.height, ...(fonts.length ? { fonts } : {}) },
  );
  return sharp(Buffer.from(await image.arrayBuffer()))
    .jpeg({ quality: 92 })
    .toBuffer();
}

function rgba(hex: string, alpha: number): string {
  const n = hex.replace("#", "");
  const f =
    n.length === 3
      ? n
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : n;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
