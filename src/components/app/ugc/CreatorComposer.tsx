"use client";

// Creator video ads, Holo-style: one screen. Pick a creator on the left; the
// product (from the Brand DNA catalogue), what they say, the feeling and the
// platform on the right; Generate floats bottom right. Presentational: the
// data and every action come from UgcStudio (or /layout-lab).

import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ImagePlus,
  Plus,
  ShoppingBag,
  Search,
  Sparkles,
  Star,
  User,
  Video,
} from "@/components/icons";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  customCreatorProblem,
  filterCreators,
  type BrandCreatorRef,
  type CreatorFilter,
  type StockCreator,
} from "@/lib/ugc/creators";
import {
  CREATOR_VIBES,
  PLATFORMS,
  SETTINGS,
  TONES,
  labelOf,
  type PlatformId,
  type SettingId,
  type ToneId,
} from "@/lib/ugc/options";
import { leadRole } from "@/lib/ugc/formats/cast";
import { ugcFormat } from "@/lib/ugc/formats/formats";
import { HOOK_TEXT_MAX_WORDS, HOOK_TEXT_PRESETS, type HookTextPresetId } from "@/lib/ugc/hook-text";
import { dialogueWordBudget } from "@/lib/ugc/prompt";
import type { Product, ReferenceImageView } from "@/lib/ugc/schemas";
import { typedWordCount } from "@/lib/ugc/script-text";
import { cn } from "@/lib/utils";
import { formatCreditPrice } from "@/lib/billing/catalog";
import { CreatorFace } from "./CreatorPortrait";
import { FormatPicker } from "./FormatPicker";
import { HookTextSample } from "./HookTextSample";

export type CreatorChoice = { kind: "stock"; id: string } | { kind: "person"; assetId: string };

export type CreatorDraft = {
  creator: CreatorChoice | null;
  productKey: string | null;
  scriptText: string;
  tone: ToneId;
  setting: SettingId;
  platform: PlatformId;
  durationSec: number;
  /** "auto", a format id (src/lib/ugc/formats/), or null while the format grid shows. */
  format: string | null;
  /** A two-person format's second creator (a ready-made one); null: Mox picks. */
  partnerId: string | null;
  /** Hook text drawn on the video by code. */
  hookOn: boolean;
  /** null: the format's own preset. */
  hookPreset: HookTextPresetId | null;
  /** The words of the hook text (at most HOOK_TEXT_MAX_WORDS). */
  hookLine: string;
};

/** "THE HOST" → "Host". */
function roleName(title: string | undefined): string {
  const t = (title ?? "").replace(/^the\s+/i, "").toLowerCase();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
}

export type BrandPerson = {
  assetId: string;
  url: string | null;
  name: string;
  /** Found on the brand's own website (Inspo's site read): suggested first. */
  fromSite?: boolean;
};

export type NewCreator = {
  name: string;
  look: string;
  gender: "woman" | "man" | "person";
  age: string;
  setting: string;
};

export type ComposerProduct = {
  key: string;
  name: string;
  imageUrl: string | null;
  product: Product;
  references: ReferenceImageView[];
};

const PLATFORM_ICON: Record<PlatformId, "tiktok" | "instagram" | "youtube" | "facebook"> = {
  tiktok: "tiktok",
  reels: "instagram",
  shorts: "youtube",
  facebook: "facebook",
};

type Filter = CreatorFilter | "people";

export function sameChoice(a: CreatorChoice | null, b: BrandCreatorRef | null): boolean {
  if (!a || !b) return false;
  return a.kind === "stock" ? a.id === b.id : a.assetId === b.personAssetId;
}

export function CreatorComposer({
  draft,
  onDraft,
  creators,
  suggested,
  people,
  brandCreator,
  products,
  onRetryProducts,
  durations,
  conceptPrice,
  videosLeft,
  price,
  busy,
  onWrite,
  onGenerate,
  generateLabel = "Generate video",
  onToggleBrandCreator,
  onAddProducts,
  onAddPeople,
  creatorPrice,
  onCreateCreator,
  formatSuggested = [],
}: {
  draft: CreatorDraft;
  onDraft: (patch: Partial<CreatorDraft>) => void;
  creators: readonly StockCreator[];
  suggested: readonly string[];
  people: readonly BrandPerson[];
  brandCreator: BrandCreatorRef | null;
  /** null while loading. */
  products: readonly ComposerProduct[] | null;
  /** Set when the product list failed to load. */
  onRetryProducts?: () => void;
  durations: readonly number[];
  /** Ledger units (`creditsFor`); 0 is included in the plan. */
  conceptPrice: number;
  videosLeft: number | null;
  /** "About 24 credits" for the video, shown before Generate. */
  price?: string | null;
  busy: null | "write" | "generate";
  onWrite: () => void;
  onGenerate: () => void;
  /** "Plan the storyboard" for a long video, which is shown before it is made. */
  generateLabel?: string;
  onToggleBrandCreator: () => void;
  onAddProducts: () => void;
  onAddPeople: () => void;
  /** Ledger units for one "Create your own creator" photo. */
  creatorPrice: number;
  /** Makes the photo; resolves true once the new person is picked. */
  onCreateCreator: (input: NewCreator) => Promise<boolean>;
  /** Format ids that suit this brand, best first. */
  formatSuggested?: readonly string[];
}) {
  const format = ugcFormat(draft.format);
  const twoPeople = format?.roles.length === 2;
  const lead = format && twoPeople ? leadRole(format) : "A";
  const leadTitle = roleName(format?.roles.find((r) => r.key === lead)?.title) || "Creator";
  const partnerTitle =
    roleName(format?.roles.find((r) => r.key !== lead)?.title) || "Second person";
  const [slot, setSlot] = useState<"lead" | "partner">("lead");
  const pickingPartner = twoPeople && slot === "partner";
  const forBrand = suggested.length > 0 || people.length > 0;
  const [filter, setFilter] = useState<Filter>(forBrand ? "suggested" : "all");
  const [query, setQuery] = useState("");
  const [making, setMaking] = useState(false);

  const shown = useMemo(
    () => (filter === "people" ? [] : filterCreators(creators, filter, query, suggested)),
    [creators, filter, query, suggested],
  );
  const shownPeople = useMemo(() => {
    // The second person in a two-person format is always a ready-made creator.
    if (filter === "woman" || filter === "man" || pickingPartner) return [];
    const q = query.trim().toLowerCase();
    // The brand's own people lead, the ones found on its website first.
    return people
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .sort((a, b) => Number(!!b.fromSite) - Number(!!a.fromSite));
  }, [people, filter, query, pickingPartner]);

  const choice = draft.creator;
  const chosenStock =
    choice?.kind === "stock" ? creators.find((c) => c.id === choice.id) : undefined;
  const chosenPerson =
    choice?.kind === "person" ? people.find((p) => p.assetId === choice.assetId) : undefined;
  const isBrandCreator = sameChoice(draft.creator, brandCreator);
  const partner = draft.partnerId ? creators.find((c) => c.id === draft.partnerId) : undefined;
  const hookWords = draft.hookLine.trim().split(/\s+/).filter(Boolean).length;
  const hookPreset = draft.hookPreset ?? format?.hookText.preset ?? "classic";
  const product = products?.find((p) => p.key === draft.productKey) ?? null;

  const words = typedWordCount(draft.scriptText);
  const budget = dialogueWordBudget(draft.durationSec);
  const missing = !draft.creator
    ? "Pick a creator"
    : !product
      ? "Pick a product"
      : !draft.scriptText.trim()
        ? "Write what they say"
        : null;

  const filters: { id: Filter; label: string }[] = [
    ...(forBrand ? [{ id: "suggested" as const, label: "For your brand" }] : []),
    { id: "all", label: "All" },
    { id: "woman", label: "Women" },
    { id: "man", label: "Men" },
    { id: "people", label: `Your people${people.length ? ` · ${people.length}` : ""}` },
  ];

  // Step one: what kind of Reel it is.
  if (draft.format === null) {
    return (
      <div className="pb-6">
        <FormatPicker
          value={null}
          suggested={formatSuggested}
          onPick={(id) => onDraft({ format: id })}
        />
      </div>
    );
  }

  return (
    <div className="relative pb-24">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={() => onDraft({ format: null })}
          className="inline-flex h-9 items-center gap-1.5 rounded-full pointer-coarse:h-10 bg-[var(--ds-well-bg)] pl-2.5 pr-3.5 text-xs font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label="Change the format"
        >
          <ChevronLeft className="size-3.5" aria-hidden />
          <span className="text-muted-foreground">Format:</span>
          <span>{format?.label ?? "Auto"}</span>
          <span className="text-muted-foreground">· Change</span>
        </button>
        <span className="text-xs text-muted-foreground">
          {format
            ? format.hint
            : "Mox writes one script in a format that suits your brand. Edit any line."}
        </span>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ── Left: choose the creator ─────────────────────────────── */}
        <section aria-labelledby="creator-heading" className="min-w-0 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="creator-heading" className="text-base font-semibold tracking-tight">
              Choose creator
            </h3>
            <span className="text-xs text-muted-foreground tabular-nums">
              {creators.length + people.length} available
            </span>
          </div>
          {twoPeople ? (
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Who you are picking">
              {[
                {
                  id: "lead" as const,
                  title: leadTitle,
                  name: chosenStock?.name ?? chosenPerson?.name ?? "Pick one",
                },
                { id: "partner" as const, title: partnerTitle, name: partner?.name ?? "Mox picks" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={slot === s.id}
                  onClick={() => setSlot(s.id)}
                  className={cn(
                    "flex min-w-0 flex-col items-start rounded-2xl px-3.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    slot === s.id
                      ? "bg-foreground text-background"
                      : "bg-[var(--ds-well-bg)] text-foreground",
                  )}
                >
                  <span className="text-[10.5px] uppercase tracking-wide opacity-70">
                    {s.title}
                  </span>
                  <span className="max-w-full truncate text-sm font-semibold">{s.name}</span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search creators: skincare, gym, founder…"
              aria-label="Search creators"
              className="h-10 rounded-full pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Creator filter">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "h-8 rounded-full px-3.5 text-xs font-medium transition-colors pointer-coarse:h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                  filter === f.id
                    ? "bg-foreground text-background"
                    : "bg-[var(--ds-well-bg)] text-muted-foreground hover:text-foreground",
                )}
              >
                {f.id === "suggested" ? (
                  <Sparkles className="mr-1 inline size-3" aria-hidden />
                ) : null}
                {f.label}
              </button>
            ))}
          </div>

          <div className="rounded-[22px] border border-[var(--ds-tile-border)] bg-background/70 p-2.5">
            {making ? (
              <CreatorMaker
                price={creatorPrice}
                onCancel={() => setMaking(false)}
                onCreate={async (input) => {
                  const ok = await onCreateCreator(input);
                  if (ok) {
                    setMaking(false);
                    setFilter("suggested");
                  }
                  return ok;
                }}
              />
            ) : (
              <ul
                className="grid max-h-[min(62dvh,640px)] grid-cols-2 gap-2.5 overflow-y-auto overscroll-contain p-0.5 sm:grid-cols-3"
                aria-label="Creators"
              >
                <li>
                  <button
                    type="button"
                    onClick={() => setMaking(true)}
                    className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-[var(--ds-tile-border)] p-3 text-center text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <span className="grid size-11 place-items-center rounded-full bg-primary/15 text-primary-ink">
                      <Sparkles className="size-5" aria-hidden />
                    </span>
                    <span className="text-[13px] font-semibold text-foreground">
                      Create your own
                    </span>
                    <span className="text-[11px]">Describe them, Mox makes them</span>
                  </button>
                </li>
                {filter === "people" ? (
                  <li>
                    <button
                      type="button"
                      onClick={onAddPeople}
                      className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-[var(--ds-tile-border)] p-3 text-center text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <ImagePlus className="size-5" aria-hidden />
                      <span className="text-[13px] font-semibold text-foreground">
                        Add photos of your people
                      </span>
                      <span className="text-[11px]">Your team or ambassadors, in Inspo</span>
                    </button>
                  </li>
                ) : null}
                {shownPeople.map((p) => (
                  <li key={p.assetId}>
                    <CreatorCard
                      name={p.name}
                      meta={p.fromSite ? "From your website" : "Your people"}
                      selected={
                        draft.creator?.kind === "person" && draft.creator.assetId === p.assetId
                      }
                      brand={brandCreator?.personAssetId === p.assetId}
                      onSelect={() => onDraft({ creator: { kind: "person", assetId: p.assetId } })}
                    >
                      {p.url ? (
                        <img
                          src={p.url}
                          alt=""
                          className="size-full! object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <User className="size-8 text-muted-foreground" aria-hidden />
                      )}
                    </CreatorCard>
                  </li>
                ))}
                {shown.map((c) => (
                  <li key={c.id}>
                    <CreatorCard
                      name={c.name}
                      meta={`${c.age.replace("-", "–")} · ${labelOf(CREATOR_VIBES, c.vibe)}`}
                      selected={
                        pickingPartner
                          ? draft.partnerId === c.id
                          : draft.creator?.kind === "stock" && draft.creator.id === c.id
                      }
                      brand={!pickingPartner && brandCreator?.id === c.id}
                      suggested={filter !== "suggested" && suggested.includes(c.id)}
                      onSelect={() =>
                        pickingPartner
                          ? onDraft({ partnerId: draft.partnerId === c.id ? null : c.id })
                          : onDraft({ creator: { kind: "stock", id: c.id } })
                      }
                    >
                      <CreatorFace creator={c} />
                    </CreatorCard>
                  </li>
                ))}
                {query.trim() && !shown.length && !shownPeople.length ? (
                  <li className="col-span-full py-12 text-center text-sm text-muted-foreground">
                    No creator matches “{query}”.
                  </li>
                ) : null}
              </ul>
            )}
          </div>
        </section>

        {/* ── Right: product, script and feel ──────────────────────── */}
        <aside className="min-w-0 space-y-5" aria-label="Video details">
          <div className="space-y-2">
            <h3 className="text-base font-semibold tracking-tight">Product</h3>
            {products === null ? (
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-[92px] w-[84px] rounded-2xl" />
                ))}
              </div>
            ) : onRetryProducts && !products.length ? (
              <div className="flex items-center gap-3 rounded-2xl bg-[var(--ds-well-bg)] p-3.5">
                <p role="alert" className="min-w-0 flex-1 text-xs text-muted-foreground">
                  Couldn't load your products.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={onRetryProducts}
                >
                  Try again
                </Button>
              </div>
            ) : products.length ? (
              <ul className="-m-1 flex gap-2 overflow-x-auto p-1" aria-label="Your products">
                {products.map((p) => {
                  const on = p.key === draft.productKey;
                  return (
                    <li key={p.key} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onDraft({ productKey: p.key })}
                        className={cn(
                          "flex w-[84px] flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                          on
                            ? "bg-primary/10 ring-2 ring-primary"
                            : "ring-1 ring-[var(--ds-tile-border)] hover:bg-[var(--ds-well-bg)]",
                        )}
                      >
                        <span className="grid size-[60px] place-items-center overflow-hidden rounded-xl bg-[var(--ds-well-bg)]">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt=""
                              className="size-full! object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <ShoppingBag className="size-5 text-muted-foreground" aria-hidden />
                          )}
                        </span>
                        <span className="line-clamp-2 text-[11px] font-medium leading-tight">
                          {p.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
                <li className="shrink-0">
                  <button
                    type="button"
                    onClick={onAddProducts}
                    className="flex h-full min-h-[92px] w-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[var(--ds-tile-border)] text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    <Plus className="size-4" aria-hidden /> Add
                  </button>
                </li>
              </ul>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl bg-[var(--ds-well-bg)] p-3.5">
                <ShoppingBag className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                  Your products appear here from Brand DNA. Add the one to show.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={onAddProducts}
                >
                  Add product
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="creator-script" className="text-base font-semibold tracking-tight">
                Script
              </label>
              <span
                className={cn(
                  "rounded-full bg-[var(--ds-well-bg)] px-2.5 py-0.5 text-[11px] tabular-nums",
                  words > budget ? "text-warning" : "text-muted-foreground",
                )}
                title={`About ${budget} words fit in ${draft.durationSec} seconds`}
              >
                {words} / {budget} words
              </span>
            </div>
            <div className="rounded-[20px] border border-[var(--ds-tile-border)] bg-background focus-within:ring-2 focus-within:ring-ring/40">
              <Textarea
                id="creator-script"
                value={draft.scriptText}
                onChange={(e) => onDraft({ scriptText: e.target.value })}
                placeholder="Write what the creator says. Keep it natural and conversational, like talking to a friend…"
                className="min-h-[150px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                maxLength={2000}
              />
              <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  disabled={!product || busy !== null}
                  loading={busy === "write"}
                  onClick={onWrite}
                  title={product ? undefined : "Pick a product first"}
                >
                  {busy === "write" ? null : <Sparkles aria-hidden />}
                  {draft.scriptText.trim() ? "Write a new script" : "Write it for me"}
                  {conceptPrice > 0 ? (
                    <span className="text-muted-foreground tabular-nums">
                      · {formatCreditPrice(conceptPrice)}
                    </span>
                  ) : null}
                </Button>
              </div>
            </div>
            {words > budget ? (
              <p className="text-xs text-warning">
                That's more than fits in {draft.durationSec}s. Trim it or pick a longer video.
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Picker
              label="Emotion"
              value={draft.tone}
              options={TONES}
              onChange={(tone) => onDraft({ tone: tone as ToneId })}
            />
            {format ? (
              <div className="min-w-0 space-y-1.5">
                <span className="text-sm font-medium">Place</span>
                <p
                  className="flex h-10 items-center truncate rounded-full bg-[var(--ds-well-bg)] px-3.5 text-xs text-muted-foreground"
                  title={format.places.map((p) => p.label).join(", ")}
                >
                  New each time
                </p>
              </div>
            ) : (
              <Picker
                label="Place"
                value={draft.setting}
                options={SETTINGS}
                onChange={(setting) => onDraft({ setting: setting as SettingId })}
              />
            )}
          </div>

          {/* Hook text: Instagram-style words drawn on the video by code. */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="creator-hook" className="text-sm font-medium">
                Hook text
              </label>
              <Switch
                checked={draft.hookOn}
                onCheckedChange={(on) => onDraft({ hookOn: on })}
                aria-label="Show hook text on the video"
              />
            </div>
            {draft.hookOn ? (
              <>
                <Input
                  id="creator-hook"
                  value={draft.hookLine}
                  onChange={(e) => onDraft({ hookLine: e.target.value.slice(0, 80) })}
                  placeholder={format?.hookText.example ?? "The first words people read"}
                  className="h-10 rounded-full"
                />
                {hookWords > HOOK_TEXT_MAX_WORDS ? (
                  <p className="text-xs text-warning">
                    Keep it to {HOOK_TEXT_MAX_WORDS} words or fewer, so it reads in a second.
                  </p>
                ) : !draft.hookLine.trim() ? (
                  <p className="text-xs text-muted-foreground">
                    Leave it empty and Mox writes it with the script.
                  </p>
                ) : null}
                <ul
                  className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2 p-0.5"
                  aria-label="Hook text style"
                >
                  {HOOK_TEXT_PRESETS.map((p) => {
                    const on = hookPreset === p.id;
                    return (
                      <li key={p.id} className="min-w-0">
                        <button
                          type="button"
                          aria-pressed={on}
                          title={p.hint}
                          onClick={() => onDraft({ hookPreset: p.id })}
                          className={cn(
                            "flex w-full flex-col items-center gap-1 rounded-xl p-1 text-[10px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                            on ? "ring-2 ring-primary" : "ring-1 ring-[var(--ds-tile-border)]",
                          )}
                        >
                          <span className="flex h-[52px] w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b from-[#3d4652] to-[#7d8796] px-1">
                            <HookTextSample
                              preset={p.id}
                              text={
                                p.id === "split-label"
                                  ? "me / you"
                                  : p.id === "pov"
                                    ? "pov: you"
                                    : "the hook"
                              }
                              size="xs"
                            />
                          </span>
                          <span className="max-w-full text-center font-medium leading-tight">
                            {p.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : null}
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium">Where it goes</span>
            <div className="flex flex-wrap items-center gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={draft.platform === p.id}
                  aria-label={p.label}
                  title={p.label}
                  onClick={() => onDraft({ platform: p.id })}
                  className={cn(
                    "grid size-10 place-items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                    draft.platform === p.id
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                      : "opacity-60 hover:opacity-100",
                  )}
                >
                  <PlatformAppIcon platform={PLATFORM_ICON[p.id]} size={32} />
                </button>
              ))}
              <span className="mx-1 h-6 w-px bg-[var(--ds-tile-border)]" aria-hidden />
              <div className="flex gap-1" role="radiogroup" aria-label="Length">
                {durations.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={draft.durationSec === d}
                    onClick={() => onDraft({ durationSec: d })}
                    className={cn(
                      "h-8 min-w-11 rounded-full px-2.5 text-xs font-medium tabular-nums transition pointer-coarse:h-10",
                      draft.durationSec === d
                        ? "bg-foreground text-background"
                        : "bg-[var(--ds-well-bg)] text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* The chosen creator, like Holo's "Select an Influencer" card. */}
          <div className="rounded-[20px] bg-[var(--ds-well-bg)] p-3.5">
            {chosenStock || chosenPerson ? (
              <div className="flex items-center gap-3">
                <span className="size-14 shrink-0 overflow-hidden rounded-2xl bg-background">
                  {chosenStock ? (
                    <CreatorFace creator={chosenStock} />
                  ) : chosenPerson?.url ? (
                    <img
                      src={chosenPerson.url}
                      alt=""
                      className="size-full! object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {chosenStock?.name ?? chosenPerson?.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {chosenStock?.tagline ?? "One of your people"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={isBrandCreator ? "secondary" : "outline"}
                  className="shrink-0 rounded-full"
                  aria-pressed={isBrandCreator}
                  onClick={onToggleBrandCreator}
                  title="Use this creator for every video ad, so your brand has one face"
                >
                  <Star className={cn(isBrandCreator && "fill-current")} aria-hidden />
                  {isBrandCreator ? "Brand face" : "Use always"}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-background">
                  <User className="size-4 text-muted-foreground" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">Pick a creator</p>
                  <p className="text-xs text-muted-foreground">
                    {suggested.length
                      ? "The ones under “For your brand” match your audience."
                      : "Pick the person who will talk about your product."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Generate floats bottom right. */}
      <div className="pointer-events-none sticky bottom-3 z-10 mt-6 flex justify-end">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-1.5 rounded-[28px] bg-background/85 py-1.5 pl-4 pr-1.5 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.5)] ring-1 ring-[var(--ds-tile-border)] backdrop-blur">
          <span className="text-xs text-muted-foreground tabular-nums">
            {missing ??
              (videosLeft === 0
                ? "No videos left this month"
                : (price ?? `${draft.durationSec}s video`))}
          </span>
          <Button
            size="lg"
            className="studio-cta relative"
            disabled={!!missing || busy !== null}
            loading={busy === "generate"}
            onClick={onGenerate}
          >
            {busy === "generate" ? null : <Video aria-hidden />}
            {generateLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CreatorCard({
  name,
  meta,
  selected,
  brand,
  suggested,
  onSelect,
  children,
}: {
  name: string;
  meta: string;
  selected: boolean;
  brand?: boolean;
  suggested?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${name}, ${meta}`}
      onClick={onSelect}
      className={cn(
        "group relative block aspect-[4/5] w-full overflow-hidden rounded-[18px] bg-[var(--ds-well-bg)] text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        selected ? "ring-[3px] ring-primary" : "hover:-translate-y-0.5",
      )}
    >
      {/* One row the card's height, so a photo fills the card instead of
          growing to its own height and spilling past the card. */}
      <span className="absolute inset-0 grid grid-cols-[100%] grid-rows-[100%] place-items-center overflow-hidden">
        {children}
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2.5 pb-2 pt-8 text-white">
        <span className="block truncate text-[13px] font-semibold">{name}</span>
        <span className="block truncate text-[10.5px] text-white/75">{meta}</span>
      </span>
      {brand ? (
        <span className="absolute left-2 top-2 inline-flex h-6 items-center gap-1 rounded-full bg-black/55 px-2 text-[10.5px] font-medium text-white backdrop-blur">
          <Star className="size-3 fill-current" aria-hidden /> Brand face
        </span>
      ) : suggested ? (
        <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-black/45 text-white backdrop-blur">
          <Sparkles className="size-3" aria-hidden />
          <span className="sr-only">Suggested for your brand</span>
        </span>
      ) : null}
      {selected ? (
        <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3.5" aria-hidden />
        </span>
      ) : null}
    </button>
  );
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="h-10 w-full rounded-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const AGE_CHIPS = [
  { id: "18-24", label: "18–24" },
  { id: "25-34", label: "25–34" },
  { id: "35-44", label: "35–44" },
  { id: "45-60", label: "45–60" },
] as const;

/** "Create your own creator": a few words become one photo of an original person. */
function CreatorMaker({
  price,
  onCancel,
  onCreate,
}: {
  price: number;
  onCancel: () => void;
  onCreate: (input: NewCreator) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [look, setLook] = useState("");
  const [gender, setGender] = useState<NewCreator["gender"]>("woman");
  const [age, setAge] = useState("25-34");
  const [setting, setSetting] = useState<SettingId>("home");
  const [busy, setBusy] = useState(false);
  const problem = customCreatorProblem(name, look);

  const chip = (on: boolean) =>
    cn(
      "h-8 rounded-full px-3 text-xs font-medium transition-colors pointer-coarse:h-10",
      on
        ? "bg-foreground text-background"
        : "bg-[var(--ds-well-bg)] text-muted-foreground hover:text-foreground",
    );

  return (
    <form
      className="space-y-4 p-3 sm:p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (problem || busy) return;
        setBusy(true);
        try {
          await onCreate({ name: name.trim(), look: look.trim(), gender, age, setting });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <h4 className="text-sm font-semibold">Create your own creator</h4>
        <p className="text-xs text-muted-foreground">
          An original person made for your brand, photographed like a real Reel. Make them your
          brand face so every video has the same person.
        </p>
      </div>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium">Name</span>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="e.g. Sara"
          className="h-10 rounded-full"
        />
      </label>
      <div className="flex flex-wrap gap-1.5">
        {(["woman", "man", "person"] as const).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={gender === g}
            onClick={() => setGender(g)}
            className={chip(gender === g)}
          >
            {g === "woman" ? "Woman" : g === "man" ? "Man" : "Any"}
          </button>
        ))}
        <span className="mx-1 h-6 w-px self-center bg-[var(--ds-tile-border)]" aria-hidden />
        {AGE_CHIPS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={age === a.id}
            onClick={() => setAge(a.id)}
            className={chip(age === a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium">How they look</span>
        <Textarea
          value={look}
          onChange={(e) => setLook(e.target.value)}
          maxLength={400}
          placeholder="Curly dark hair, warm smile, freckles, oversized denim jacket, gold hoops…"
          className="min-h-[90px] resize-none rounded-[18px]"
        />
      </label>
      <Picker
        label="Where they film"
        value={setting}
        options={SETTINGS.filter((x) => x.id !== "auto")}
        onChange={(v) => setSetting(v as SettingId)}
      />
      {look.trim().length >= 12 && problem ? (
        <p className="text-xs text-warning">{problem}</p>
      ) : null}
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" className="rounded-full" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="studio-cta relative" disabled={!!problem} loading={busy}>
          {busy ? null : <Sparkles aria-hidden />}
          Create creator
          <span className="tabular-nums opacity-70">· {formatCreditPrice(price)}</span>
        </Button>
      </div>
    </form>
  );
}
