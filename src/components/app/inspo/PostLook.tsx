"use client";

// Inspo → Post look: picture style first, then colours, fonts, logo and a
// small vibe row, with a live
// post beside it. Writes the one look (`dna.look.visual`).
import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play, Plus, RotateCcw } from "@/components/icons";
import { Switch } from "@/components/ui/switch";
import { dsFocus, dsGhostBtn, dsInkBtn } from "@/components/app/surface/buttons";
import { ColorPicker } from "@/components/app/brain/brand/look/ColorPicker";
import { ChipsInput, Segmented } from "@/components/app/brain/brand/look/controls";
import { BrandFontFields } from "@/components/app/brain/brand/look/BrandFonts";
import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { MoodChips } from "@/components/app/brain/brand/look/look";
import { LOOK_PRESETS } from "@/components/app/brain/brand/look/presets";
import type { BrandLook } from "@/lib/brand-look/resolve";
import { paletteFromDnaColors } from "@/lib/brand-look/resolve";
import type { BrandLookSpec, VisualStyle } from "@/lib/brand-look/spec";
import { cn } from "@/lib/utils";
import { PictureStylePicker } from "@/components/brand/PictureStylePicker";
import {
  autoPictureStyles,
  cleanStyleIds,
  effectiveStyles,
  mediumForStyles,
  type PictureStyleId,
} from "@/lib/brand-look/picture-styles";
import { Block, EASE, PickChip } from "./parts";
import { PostLookPreview } from "./PostLookPreview";
import { StyleGame } from "./StyleGame";
import type { InspoHandlers, InspoView } from "./types";

const ROLES = [
  ["primary", "Main"],
  ["secondary", "Second"],
  ["accent", "Accent"],
  ["background", "Background"],
  ["text", "Text"],
] as const;

/** A short closed drawer for the rarely needed settings. */
export function FineTune({ step, children }: { step?: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      data-style-step={step}
      className="rounded-[var(--ds-radius-tile)] ring-1 ring-[var(--ds-tile-border)]"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center justify-between rounded-[var(--ds-radius-tile)] px-5 py-3.5 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
          dsFocus,
        )}
      >
        Fine-tune
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          <Plus className="h-4 w-4" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="space-y-5 px-5 pb-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-[12px] font-semibold text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

/** The live preview: fades on every change so a person sees it follow. */
export function LivePreview({ stamp, children }: { stamp: string; children: React.ReactNode }) {
  return (
    <aside aria-label="Preview" className="lg:sticky lg:top-2 lg:self-start">
      <motion.div
        key={stamp}
        initial={{ opacity: 0.55, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="space-y-3 rounded-[var(--ds-radius-tile)] bg-[var(--ds-well-bg)] p-3"
      >
        {children}
      </motion.div>
    </aside>
  );
}

export function PostLook({
  view,
  spec,
  resolved,
  handlers,
}: {
  view: InspoView;
  spec: BrandLookSpec;
  resolved: BrandLook;
  handlers: InspoHandlers;
}) {
  const v = spec.visual ?? {};
  const workspaceId = useOptionalWorkspaceId();
  const set = (patch: Partial<VisualStyle>) =>
    handlers.saveLook({ ...spec, visual: { ...spec.visual, ...patch } });
  const dna = view.dna;
  const fallback = paletteFromDnaColors(dna.colors);
  const groups = [{ label: "Brand", colors: dna.colors.map((c) => c.hex) }];
  const activePreset = LOOK_PRESETS.find(
    (p) => p.visual.mood === v.mood && p.visual.medium === v.medium,
  )?.id;
  const palette = v.palette ?? {};
  const extra = palette.extra ?? [];
  const styleFacts = {
    industry: dna.industry,
    products: dna.products,
    brandName: dna.brandName,
  };
  const ownDesign = !!view.taste?.active;
  // What the pointer or the game is on: the preview shows it straight away.
  const [trying, setTrying] = React.useState<PictureStyleId | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const suited = effectiveStyles(null, styleFacts, { ownDesign }).ids;
  const siteShot =
    view.cards.find((c) => c.capture && !/mobile/i.test(c.label))?.thumbUrl ??
    view.cards.find((c) => c.fromSite)?.thumbUrl ??
    null;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_264px]">
      <div className="min-w-0 space-y-4">
        <Block
          label="Picture style"
          step="vibe"
          aside={
            playing ? null : (
              <button
                type="button"
                aria-label="Play this or that"
                className={cn(dsInkBtn, "h-9 px-4 text-[13px]")}
                onClick={() => setPlaying(true)}
              >
                <Play className="h-3.5 w-3.5" /> Play
                <span className="max-[419px]:hidden">this or that</span>
              </button>
            )
          }
        >
          {playing ? (
            <StyleGame
              suited={autoPictureStyles(styleFacts)}
              onTry={setTrying}
              onClose={() => setPlaying(false)}
              onUse={(ids) => {
                set({ styles: ids, stylesAuto: false, medium: mediumForStyles(ids) });
                setPlaying(false);
              }}
            />
          ) : (
            <PictureStylePicker
              onTry={setTrying}
              value={{
                auto: v.stylesAuto === true || !cleanStyleIds(v.styles).length,
                ids: cleanStyleIds(v.styles),
              }}
              autoIds={suited}
              customReady={ownDesign}
              customPreview={siteShot}
              onChange={(next) =>
                set(
                  next.auto
                    ? { styles: undefined, stylesAuto: true, medium: undefined }
                    : { styles: next.ids, stylesAuto: false, medium: mediumForStyles(next.ids) },
                )
              }
            />
          )}
        </Block>

        <Block
          label="Colours"
          step="colours"
          aside={
            v.palette ? (
              <button
                type="button"
                className={cn(dsGhostBtn, "h-8 px-3 text-[12px]")}
                onClick={() => set({ palette: undefined })}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Brand colours
              </button>
            ) : null
          }
        >
          <div className="flex flex-wrap items-center gap-3">
            {ROLES.map(([role, label], i) => {
              const own = palette[role];
              const shown = own ?? fallback[role];
              return (
                <ColorPicker
                  key={role}
                  label={label}
                  value={shown}
                  groups={groups}
                  onChange={(hex) => set({ palette: { ...palette, [role]: hex } })}
                  onClear={
                    own ? () => set({ palette: { ...palette, [role]: undefined } }) : undefined
                  }
                >
                  <motion.button
                    type="button"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 22, delay: i * 0.04 }}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.94 }}
                    className={cn("flex flex-col items-center gap-1.5", dsFocus, "rounded-full")}
                    aria-label={`${label} colour${shown ? `, ${shown}` : ", not set"}`}
                  >
                    <span
                      className={cn(
                        "grid h-12 w-12 place-items-center rounded-full ring-1 ring-[var(--ds-tile-border)]",
                        !shown && "border-2 border-dashed border-[var(--ds-tile-border)] ring-0",
                      )}
                      style={shown ? { background: shown } : undefined}
                    >
                      {!shown && <Plus className="h-4 w-4 text-muted-foreground" />}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
                  </motion.button>
                </ColorPicker>
              );
            })}
            {extra.map((c, i) => (
              <ColorPicker
                key={`x${i}`}
                label={`Extra colour ${i + 1}`}
                value={c}
                groups={groups}
                onChange={(hex) =>
                  set({ palette: { ...palette, extra: extra.map((x, j) => (j === i ? hex : x)) } })
                }
                onClear={() =>
                  set({
                    palette: {
                      ...palette,
                      extra: extra.filter((_, j) => j !== i).length
                        ? extra.filter((_, j) => j !== i)
                        : undefined,
                    },
                  })
                }
              >
                <button
                  type="button"
                  aria-label={`Extra colour ${c}`}
                  className={cn(
                    "mb-5 h-9 w-9 rounded-full ring-1 ring-[var(--ds-tile-border)] transition-transform hover:scale-110",
                    dsFocus,
                  )}
                  style={{ background: c }}
                />
              </ColorPicker>
            ))}
            {extra.length < 6 && (
              <button
                type="button"
                aria-label="Add a colour"
                onClick={() =>
                  set({
                    palette: {
                      ...palette,
                      extra: [...extra, palette.accent ?? fallback.accent ?? "#8a8f98"],
                    },
                  })
                }
                className={cn(
                  "mb-5 grid h-9 w-9 place-items-center rounded-full border border-dashed border-[var(--ds-tile-border)] text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground",
                  dsFocus,
                )}
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </Block>

        <Block label="Fonts">
          {/* Round 10: the Latin pair, the script pair for the content
              language and the brand's own uploaded files. */}
          <BrandFontFields
            workspaceId={workspaceId}
            language={spec.writing?.language}
            sampleText={dna.brandName || "Your headline"}
            value={{
              ...v.typography,
              heading: v.typography?.heading ?? resolved.visual.typography?.heading,
              body: v.typography?.body ?? resolved.visual.typography?.body,
            }}
            onChange={(typography) => set({ typography: { ...v.typography, ...typography } })}
          />
        </Block>

        <Block
          label="Logo"
          step="logo"
          aside={
            <Switch
              checked={v.logo?.use === true}
              onCheckedChange={(use) => set({ logo: { ...v.logo, use } })}
              aria-label="Put the logo on pictures"
            />
          }
        >
          <p className="mb-3 text-[12px] text-muted-foreground">
            {v.logo?.use === true
              ? "Your logo goes on pictures, placed by Mox where it covers no words."
              : "Off: pictures carry no logo. Switch it on, or ask for the logo in a brief."}
          </p>
          <AnimatePresence initial={false}>
            {v.logo?.use === true && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex flex-wrap items-center gap-4 overflow-hidden"
              >
                <div className="relative grid h-20 w-20 grid-cols-2 gap-1.5 rounded-[14px] bg-[var(--ds-well-bg)] p-2">
                  {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map(
                    (corner) => {
                      const on = (v.logo?.corner ?? "bottom-right") === corner;
                      return (
                        <button
                          key={corner}
                          type="button"
                          aria-label={`Logo ${corner.replace("-", " ")}`}
                          aria-pressed={on}
                          disabled={v.logo?.use !== true}
                          onClick={() => set({ logo: { ...v.logo, corner } })}
                          className={cn(
                            "relative rounded-[10px] bg-[var(--ds-tile-bg)] transition-colors hover:bg-primary/20 disabled:opacity-40",
                            dsFocus,
                          )}
                        >
                          {on && (
                            <motion.span
                              layoutId="inspo-logo-corner"
                              className="absolute inset-0 rounded-[10px] bg-primary"
                              transition={{ type: "spring", stiffness: 420, damping: 30 }}
                            />
                          )}
                        </button>
                      );
                    },
                  )}
                </div>
                <Segmented
                  value={v.logo?.size}
                  disabled={v.logo?.use !== true}
                  onChange={(size) => set({ logo: { ...v.logo, size } })}
                  options={[
                    { value: "small", label: "S" },
                    { value: "medium", label: "M" },
                    { value: "large", label: "L" },
                  ]}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </Block>

        <Block label="Vibe">
          <p className="-mt-2 mb-3 text-[12px] text-muted-foreground">
            A quick starting feel. Your colours and fonts stay as they are.
          </p>
          <div className="flex flex-wrap gap-2">
            {LOOK_PRESETS.map((preset, i) => (
              <PickChip
                key={preset.id}
                index={i}
                on={activePreset === preset.id}
                label={preset.label}
                art={preset.art}
                onClick={() =>
                  // A vibe sets the feel; colours and fonts already chosen stay.
                  handlers.saveLook({
                    ...spec,
                    writing: { ...spec.writing, ...preset.writing },
                    visual: { ...spec.visual, ...preset.visual },
                    video: { ...spec.video, ...preset.video },
                  })
                }
              />
            ))}
          </div>
        </Block>

        <FineTune>
          <Row label="Mood">
            <MoodChips value={v.mood} onChange={(mood) => set({ mood })} />
          </Row>
          <div className="grid gap-4 sm:grid-cols-2">
            <Row label="Space">
              <Segmented
                value={v.whitespace}
                onChange={(whitespace) => set({ whitespace })}
                options={[
                  { value: "minimal", label: "Full" },
                  { value: "balanced", label: "Balanced" },
                  { value: "generous", label: "Airy" },
                ]}
              />
            </Row>
            <Row label="Words on pictures">
              <Segmented
                value={
                  v.textPlacement === "none"
                    ? "none"
                    : v.textOnImage?.maxWords != null
                      ? "few"
                      : undefined
                }
                onChange={(value) =>
                  set(
                    value === "none"
                      ? { textPlacement: "none", textOnImage: undefined }
                      : value === "few"
                        ? {
                            textPlacement: undefined,
                            textOnImage: { ...v.textOnImage, maxWords: 6 },
                          }
                        : { textPlacement: undefined, textOnImage: undefined },
                  )
                }
                options={[
                  { value: "none", label: "None" },
                  { value: "few", label: "A few" },
                ]}
              />
            </Row>
            <Row label="Headline letters">
              <Segmented
                value={v.typography?.casing}
                onChange={(casing) => set({ typography: { ...v.typography, casing } })}
                options={[
                  { value: "as-written", label: "Aa" },
                  { value: "upper", label: "AA" },
                  { value: "lower", label: "aa" },
                ]}
              />
            </Row>
          </div>
          <Row label="Never show">
            <ChipsInput
              values={v.avoid ?? []}
              onChange={(avoid) => set({ avoid })}
              placeholder="e.g. stock handshakes"
              max={12}
            />
          </Row>
          {resolved.customized && (
            <button
              type="button"
              className={cn(dsGhostBtn, "h-9 px-4 text-[13px]")}
              onClick={handlers.resetLook}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start over
            </button>
          )}
        </FineTune>
      </div>

      <PostLookPreview
        dna={dna}
        resolved={resolved}
        styleIds={effectiveStyles(v, styleFacts, { ownDesign }).ids}
        customPreview={siteShot}
        trying={trying}
      />
    </div>
  );
}
