"use client";
// The composer's Direction tab (ADR-0047): the kind of creative (Auto or a
// category) and three directions to pick from, each a different light, set,
// camera and grade. Free and instant: the director is pure code, nothing is
// drawn before Generate, and no model is named. A pick is stored on the
// session's controls; the runner checks it again against the piece it makes.
import { useMemo } from "react";
import { Check } from "@/components/icons";
import { cn } from "@/lib/utils";
import { composerDirection, type ComposerDirection } from "@/lib/studio/creative/composer";
import { layoutLabel, type CreativeDirection } from "@/lib/studio/creative/director";
import { recipeById } from "@/lib/studio/creative/recipes";
import { updateSession, type StudioSession } from "@/lib/studio/session-store";
import { useStudioProducts, withProductPhotos } from "./ProductAndFormat";
import { ChipButton } from "./studio-ui";

export function useComposerDirection(session: StudioSession): ComposerDirection | null {
  const { data: products } = useStudioProducts(session.workspaceId);
  const product = products?.find((p) => p.id === session.controls.productId) ?? null;
  // The controls as the server runs them: a product with photos is a hero poster.
  const controls = withProductPhotos(session, product);
  // Like the server's `sellsPhysicalProduct`: a brand with products in its
  // catalogue sells something physical even when none is picked.
  const sellsPhysical = !!products?.some((p) => p.kind === "product");
  const { type, brief, id } = session;
  return useMemo(() => {
    try {
      return composerDirection({ type, controls, brief, product, sellsPhysical, seed: id });
    } catch {
      return null;
    }
  }, [type, controls, brief, product, sellsPhysical, id]);
}

/** Session-bound wrapper: reads the plan and writes the pick. */
export function DirectionPanel({
  session,
  disabled,
}: {
  session: StudioSession;
  disabled?: boolean;
}) {
  const direction = useComposerDirection(session);
  const set = (patch: { creativeCategory?: string; creativeDirection?: string }) =>
    updateSession(session.id, { controls: { ...session.controls, ...patch } });
  return (
    <DirectionView
      direction={direction}
      category={session.controls.creativeCategory ?? null}
      picked={session.controls.creativeDirection ?? null}
      disabled={disabled}
      onCategory={(id) => set({ creativeCategory: id ?? undefined, creativeDirection: undefined })}
      onDirection={(d) =>
        set(
          d
            ? { creativeCategory: d.category, creativeDirection: d.id }
            : { creativeDirection: undefined },
        )
      }
    />
  );
}

/** Presentational: rendered by the composer and by `/studio-lab`. */
export function DirectionView({
  direction,
  category: chosenCategory,
  picked: chosenDirection,
  disabled,
  onCategory,
  onDirection,
}: {
  direction: ComposerDirection | null;
  category: string | null;
  picked: string | null;
  disabled?: boolean;
  onCategory: (id: string | null) => void;
  onDirection: (d: CreativeDirection | null) => void;
}) {
  if (!direction) {
    return (
      <p className="rounded-2xl bg-[var(--ds-well-bg)] px-4 py-3 text-[13px] text-muted-foreground">
        This format keeps its own look, so there is no direction to choose.
      </p>
    );
  }
  const { plan, categories } = direction;
  // A stored pick that doesn't fit this piece (no product, another format) is
  // ignored by the server too, so it reads as Auto here.
  const category = categories.some((c) => c.id === chosenCategory) ? chosenCategory : null;
  const picked = plan.directions.some((d) => d.id === chosenDirection) ? chosenDirection : null;
  return (
    <div className="space-y-6" data-testid="studio-direction">
      <div>
        <p className="mb-2 text-xs font-medium text-foreground">Kind of creative</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kind of creative">
          <ChipButton selected={!category} onClick={() => onCategory(null)} disabled={disabled}>
            {!category ? <Check className="size-3 text-primary-ink" strokeWidth={3} /> : null}
            Auto
          </ChipButton>
          {categories.map((c) => (
            <ChipButton
              key={c.id}
              selected={category === c.id}
              onClick={() => onCategory(category === c.id ? null : c.id)}
              disabled={disabled}
            >
              {category === c.id ? (
                <Check className="size-3 text-primary-ink" strokeWidth={3} />
              ) : null}
              {c.label}
            </ChipButton>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {category
            ? categories.find((c) => c.id === category)?.tagline
            : "Mox picks the kind from your brief, your product and your recent pieces."}
        </p>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-foreground">Direction</p>
        <div className="space-y-2" role="radiogroup" aria-label="Direction">
          <DirectionCard
            title="Let Mox choose"
            lines={["A fresh direction each time, never the same as your last two"]}
            selected={!picked}
            disabled={disabled}
            onClick={() => onDirection(null)}
          />
          {plan.directions.map((d) => (
            <DirectionCard
              key={d.id}
              title={d.label || "Direction"}
              lines={cardLines(direction.surface, d)}
              selected={picked === d.id}
              disabled={disabled}
              onClick={() => onDirection(picked === d.id ? null : d)}
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Free to change. Nothing is made until you press Generate.
        </p>
      </div>
    </div>
  );
}

function cardLines(surface: ComposerDirection["surface"], d: CreativeDirection): string[] {
  const layout = layoutLabel(surface, d.layout);
  const camera = recipeById("camera", d.camera)?.label;
  const grade = recipeById("grade", d.grade)?.label;
  const move = d.move ? recipeById("move", d.move)?.label : null;
  return [
    layout ? `${surface === "video" ? "Video" : "Layout"}: ${layout}` : "",
    [camera, move, grade].filter(Boolean).join(" · "),
  ].filter(Boolean);
}

function DirectionCard({
  title,
  lines,
  selected,
  disabled,
  onClick,
}: {
  title: string;
  lines: string[];
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55 disabled:opacity-60",
        selected
          ? "border-primary bg-primary/10"
          : "border-[var(--ds-card-border)] bg-[var(--ds-card-bg)] hover:border-primary-border",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
          selected ? "border-transparent [background:var(--mox-gradient)]" : "border-border",
        )}
      >
        {selected ? <Check className="size-2.5 text-primary-ink" strokeWidth={3} /> : null}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-foreground">{title}</span>
        {lines.map((line) => (
          <span key={line} className="mt-0.5 block text-xs text-muted-foreground">
            {line}
          </span>
        ))}
      </span>
    </button>
  );
}
