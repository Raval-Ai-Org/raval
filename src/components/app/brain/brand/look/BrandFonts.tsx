"use client";
// The brand's fonts (Round 10), shared by Inspo → Post look, Brand DNA →
// Typography and onboarding's language step: a Latin pair, a second pair when
// the content language is written in another script (Arabic, CJK,
// Devanagari…), and the brand's own uploaded files (licence tick, 2 MB).
import * as React from "react";
import { Upload, X } from "@/components/icons";
import { cn } from "@/lib/utils";
import { authedFetch } from "@/lib/authed-fetch";
import { toast } from "@/lib/toast";
import { dsFocus, dsGhostBtn } from "@/components/app/surface/buttons";
import {
  SCRIPT_LABELS,
  loadFontFile,
  needsScriptPair,
  scriptForLanguage,
  scriptPairFor,
} from "@/lib/brand-look/fonts";
import {
  FONT_UPLOAD_ACCEPT,
  FONT_UPLOAD_MAX_BYTES,
  MAX_FONT_UPLOADS,
  type UploadedFont,
} from "@/lib/brand-look/font-uploads";
import type { StyleTypography } from "@/lib/brand-look/spec";
import { FontPicker } from "./controls";

type Stored = UploadedFont & { url?: string | null };

/** The brand's uploads with signed links, loaded once per workspace for previews. */
export function useBrandFontUploads(workspaceId: string | null | undefined) {
  const [fonts, setFonts] = React.useState<Stored[]>([]);
  React.useEffect(() => {
    if (!workspaceId) return;
    let live = true;
    void authedFetch(`/api/brand-fonts?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then((r) => (r.ok ? r.json() : { fonts: [] }))
      .then((data: { fonts?: Stored[] }) => {
        if (!live) return;
        const list = data.fonts ?? [];
        setFonts(list);
        for (const f of list) if (f.url) void loadFontFile(f.family, f.url);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [workspaceId]);
  const add = React.useCallback((font: Stored) => {
    setFonts((list) => [...list.filter((f) => f.id !== font.id), font]);
    if (font.url) void loadFontFile(font.family, font.url);
  }, []);
  return { fonts, add };
}

export function BrandFontFields({
  workspaceId,
  value,
  language,
  onChange,
  sampleText,
  canEdit = true,
  className,
}: {
  workspaceId: string | null | undefined;
  /** The look's typography (heading/body fall back to Brand DNA fonts where the caller passes them). */
  value: StyleTypography;
  /** The content language (`dna.look.writing.language`). */
  language?: string | null;
  onChange: (next: StyleTypography) => void;
  sampleText?: string;
  canEdit?: boolean;
  className?: string;
}) {
  const { fonts: signed, add } = useBrandFontUploads(workspaceId);
  // The look's list is the record; signed links only add previews.
  const uploads: Stored[] = (value.uploads ?? []).map((u) => ({
    ...u,
    url: signed.find((s) => s.id === u.id)?.url ?? null,
  }));
  const picker = uploads.map((u) => ({ id: u.id, family: u.family }));
  const script = scriptForLanguage(language);
  const pair = scriptPairFor(language);
  const showScript = !!pair && (needsScriptPair(language, value.heading) || !!value.scriptHeading);

  const set = (patch: Partial<StyleTypography>) => onChange({ ...value, ...patch });

  return (
    <div className={cn("space-y-4", className)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled label="Headlines">
          <FontPicker
            value={value.heading}
            uploaded={picker}
            disabled={!canEdit}
            sampleText={sampleText || "Your headline"}
            onChange={(heading) => set({ heading })}
          />
        </Labelled>
        <Labelled label="Text">
          <FontPicker
            value={value.body}
            uploaded={picker}
            disabled={!canEdit}
            onChange={(body) => set({ body })}
          />
        </Labelled>
      </div>

      {showScript && pair && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Labelled label={`${SCRIPT_LABELS[script]} headlines`}>
            <FontPicker
              script={script}
              value={value.scriptHeading ?? pair.heading}
              disabled={!canEdit}
              sampleText={language ?? undefined}
              onChange={(scriptHeading) => set({ script, scriptHeading })}
            />
          </Labelled>
          <Labelled label={`${SCRIPT_LABELS[script]} text`}>
            <FontPicker
              script={script}
              value={value.scriptBody ?? pair.body}
              disabled={!canEdit}
              onChange={(scriptBody) => set({ script, scriptBody })}
            />
          </Labelled>
        </div>
      )}

      {canEdit && workspaceId && (
        <FontUpload
          workspaceId={workspaceId}
          uploads={uploads}
          onUploaded={(font) => {
            add(font);
            const { url: _url, ...entry } = font;
            set({
              uploads: [...(value.uploads ?? []).filter((u) => u.id !== font.id), entry].slice(
                -MAX_FONT_UPLOADS,
              ),
              heading: value.heading || font.family,
            });
          }}
          onRemove={(id) => {
            const gone = uploads.find((u) => u.id === id);
            set({
              uploads: (value.uploads ?? []).filter((u) => u.id !== id),
              ...(gone && value.heading === gone.family ? { heading: undefined } : {}),
              ...(gone && value.body === gone.family ? { body: undefined } : {}),
            });
          }}
        />
      )}
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-[12px] font-semibold text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

/** Upload the brand's own font file: a name, the licence tick, one file. */
export function FontUpload({
  workspaceId,
  uploads,
  onUploaded,
  onRemove,
}: {
  workspaceId: string;
  uploads: Stored[];
  onUploaded: (font: Stored) => void;
  onRemove: (id: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [licensed, setLicensed] = React.useState(false);
  const [family, setFamily] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const full = uploads.length >= MAX_FONT_UPLOADS;

  const send = async (file: File) => {
    if (file.size > FONT_UPLOAD_MAX_BYTES) {
      toast.error("Font files must be 2 MB or smaller.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("family", family);
      form.set("licensed", licensed ? "yes" : "no");
      const res = await authedFetch(
        `/api/brand-fonts?workspaceId=${encodeURIComponent(workspaceId)}`,
        { method: "POST", body: form },
      );
      const data = (await res.json().catch(() => ({}))) as { font?: Stored; error?: string };
      if (!res.ok || !data.font) throw new Error(data.error || "That font couldn't be uploaded.");
      onUploaded(data.font);
      toast.success(`${data.font.family} added to your fonts`);
      if (data.font.format === "woff2")
        toast.info(
          "Posts Mox draws itself use a TTF or OTF copy. Upload one to use this font there too.",
        );
      setOpen(false);
      setFamily("");
      setLicensed(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That font couldn't be uploaded.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      {uploads.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Your uploaded fonts">
          {uploads.map((u) => (
            <li
              key={u.id}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--ds-well-bg)] pl-3 pr-1 text-[12.5px]"
              style={{ fontFamily: `'${u.family.replace(/'/g, "")}', ui-sans-serif` }}
            >
              {u.family}
              <span className="text-[10.5px] uppercase text-muted-foreground">{u.format}</span>
              <button
                type="button"
                aria-label={`Remove ${u.family}`}
                onClick={() => onRemove(u.id)}
                className={cn(
                  "grid size-6 place-items-center rounded-full hover:bg-black/5",
                  dsFocus,
                )}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!open ? (
        <button
          type="button"
          disabled={full}
          onClick={() => setOpen(true)}
          className={cn(dsGhostBtn, "h-9 px-3.5 text-[12.5px] disabled:opacity-50")}
        >
          <Upload className="size-4" aria-hidden /> Upload your font
        </button>
      ) : (
        <div className="space-y-3 rounded-[18px] bg-[var(--ds-well-bg)] p-3">
          <input
            value={family}
            onChange={(e) => setFamily(e.target.value.slice(0, 60))}
            placeholder="Font name (from the file if empty)"
            aria-label="Font name"
            className="h-9 w-full rounded-full bg-[var(--ds-tile-bg)] px-3.5 text-[13px] outline-none ring-1 ring-[var(--ds-tile-border)] focus:ring-primary/50"
          />
          <label className="flex items-start gap-2 text-[12.5px] text-muted-foreground">
            <input
              type="checkbox"
              checked={licensed}
              onChange={(e) => setLicensed(e.target.checked)}
              className="mt-0.5"
            />
            My brand owns or has a licence to use this font in its posts.
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!licensed || busy}
              onClick={() => input.current?.click()}
              className={cn(dsGhostBtn, "h-9 px-3.5 text-[12.5px] disabled:opacity-50")}
            >
              <Upload className="size-4" aria-hidden />
              {busy ? "Uploading…" : "Choose file"}
            </button>
            <span className="text-[11.5px] text-muted-foreground">
              WOFF2, WOFF, TTF or OTF, 2 MB at most
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="ml-auto text-[12px] text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
          <input
            ref={input}
            type="file"
            accept={FONT_UPLOAD_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void send(file);
            }}
          />
        </div>
      )}
    </div>
  );
}
