"use client";

// /inspo-lab: Inspo's real screen with sample data, for visual checks in
// development (tests/integration/inspo-lab.spec.ts). Nothing here reaches a
// server; every handler writes its call into `lab-last`.
import { useEffect, useMemo, useState } from "react";
import { emptyDna, type BrandDna } from "@/hooks/use-brand-dna";
import type { BrandLookSpec } from "@/lib/brand-look/spec";
import {
  DirectionSchema,
  type VisualProfile,
  type VisualSource,
} from "@/lib/brand-visuals/contracts";
import { inspoCards, purposeOf } from "@/lib/inspo/board";
import { tidyLook } from "@/lib/inspo/look";
import { parseInspoSection, type InspoSection } from "@/lib/inspo/sections";
import { dsGhostBtn } from "@/components/app/surface/buttons";
import { cn } from "@/lib/utils";
import { InspoScreen } from "./InspoScreen";
import type { InspoHandlers, InspoTaste, InspoView } from "./types";

const WS = "00000000-0000-4000-8000-000000000099";

/** Real pictures Mellox already ships, so the lab looks like a real brand's board. */
const SAMPLES: Array<[VisualSource["purpose"], string, string]> = [
  ["style", "/Home/wall/burger-1.webp", "Made for you"],
  ["inspiration", "/Home/wall/wagashi-sweet-1.webp", "Seasonal sweet"],
  ["style", "/Home/wall/burger-4.webp", "On the move"],
  ["avoid", "/Home/wall/build-3.webp", "Too dark"],
  ["style", "/Home/wall/burger-5.webp", "Street parade"],
  ["product", "/Home/wall/sunscreen-3.webp", "Sunscreen 50+"],
  ["person", "/creators/maya.jpg", "Maya"],
  ["product", "/ugc-formats/pack-order.jpg", "Opening"],
  ["product", "/Home/wall/wagashi-box-1.webp", "Ribbon"],
  ["style", "/Home/wall/build-2.webp", "Homepage"],
];

/** Lab extras: a Media folder with labels, and a full-page capture of the site. */
const EXTRAS: Record<number, Partial<VisualSource>> = {
  7: {
    notes: "Doors open at the Lahore store launch",
    region: { folder: "Launch event", lifetime: "temporary" },
  },
  8: {
    notes: "Ribbon cutting with the team",
    region: { folder: "Launch event", lifetime: "temporary" },
  },
  6: { notes: "Maya, our head roaster", region: { folder: "Team" } },
  9: { kind: "website", region: { type: "full" } },
};

function sampleSources(): VisualSource[] {
  return SAMPLES.map(([purpose, url, word], i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    workspace_id: WS,
    asset_id: `00000000-0000-4000-8000-${String(i + 101).padStart(12, "0")}`,
    kind: "upload",
    purpose,
    status: "approved",
    label: word,
    notes: "",
    formats: [],
    campaign: null,
    source_url: null,
    capture_job_id: null,
    region: {},
    created_at: new Date(Date.UTC(2026, 9, 20 - i)).toISOString(),
    asset: { storage_path: "lab", mime_type: "image/webp", url },
    ...EXTRAS[i],
  }));
}

const direction = DirectionSchema.parse({
  name: "Quiet editorial",
  summary: "Warm textures, spacious layouts, serif headings.",
  visual: {
    medium: "photo",
    mood: "warm and calm",
    palette: { primary: "#1f3d2b", background: "#f6f1e7", text: "#1b1b1b", accent: "#e9a23b" },
    typography: { heading: "Fraunces", body: "Inter" },
  },
  sourceIds: ["00000000-0000-4000-8000-000000000001"],
  bible: {
    world: {
      medium: "Hand-painted watercolour illustration with soft anime-style linework",
      rendering: "visible brush texture, gentle grain, warm paper",
      setting: "mountain lakes and cosy wooden interiors",
      lighting: "golden morning light",
      paletteMood: "warm cream, moss and honey",
    },
    type: {
      headline: "High-contrast editorial serif, sentence case",
      emphasis: "italic-accent",
      casing: "sentence case",
      placement: "centred in the top third",
    },
    composition: {
      logo: "top-centre",
      headlineZone: "top third, centred, two lines",
      subjectZone: "lower two-thirds, the scene bleeds to the edges",
      density: "balanced",
    },
    register: "illustrated",
    text: "headline",
    logo: "often",
    frame: "",
    components: [],
    signatures: [
      {
        kind: "subject",
        description: "A cheerful figure in a mustard rain jacket",
        sourceIds: ["00000000-0000-4000-8000-000000000001"],
      },
      {
        kind: "card",
        description: "Product cards floating inside the scene",
        sourceIds: ["00000000-0000-4000-8000-000000000001"],
      },
    ],
    recurringSubject: {
      description: "A cheerful figure in a mustard rain jacket with a canvas backpack",
      sourceIds: ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"],
    },
    avoid: ["glossy 3D renders"],
    anchors: ["00000000-0000-4000-8000-000000000001"],
  },
});
const draftProfile: VisualProfile = {
  v: 2,
  auto: false,
  roles: [],
  selected: 0,
  coverage: [],
  warnings: [],
  observations: [],
  directions: [
    direction,
    { ...direction, name: "Product first", layout: "frame" },
    { ...direction, name: "Bold detail", layout: "bold", colorway: "dark" },
  ],
};

const sampleDna: BrandDna = {
  ...emptyDna,
  brandName: "Northside Roasters",
  websiteUrl: "https://example.com",
  colors: [
    { name: "Primary", hex: "#1f3d2b" },
    { name: "Accent", hex: "#e9a23b" },
    { name: "Background", hex: "#f6f1e7" },
    { name: "Text", hex: "#1b1b1b" },
  ],
  fonts: ["Fraunces", "Inter"],
};

const SCENES = [
  "board",
  "board-empty",
  "directions",
  "picked",
  "learning",
  "post",
  "video",
  "voice",
  "media",
] as const;
type Scene = (typeof SCENES)[number];

export function InspoLab() {
  const [scene, setScene] = useState<Scene>("board");
  const [section, setSection] = useState<InspoSection>("board");
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [last, setLast] = useState("");
  const [sources, setSources] = useState<VisualSource[]>(sampleSources);
  const [look, setLook] = useState<BrandLookSpec>({});
  const [draft, setDraft] = useState<VisualProfile | null>(null);
  const [adherence, setAdherence] = useState<"light" | "close" | "strict">("light");
  const [removedId, setRemovedId] = useState<string | null>(null);

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("scene");
    const next = (SCENES as readonly string[]).includes(s ?? "") ? (s as Scene) : "board";
    pick(next);
    setReady(true);
  }, []);

  function pick(next: Scene) {
    setScene(next);
    setSection(parseInspoSection(next));
    setSources(next === "board-empty" ? [] : sampleSources());
    setDraft(next === "directions" || next === "picked" ? draftProfile : null);
    setRemovedId(null);
  }

  const log = (s: string) => setLast(s);
  const cards = useMemo(() => inspoCards(sources), [sources]);
  const taste: InspoTaste = {
    available: true,
    canEdit: true,
    sources,
    draft: draft ? { id: "lab-draft", profile: draft } : null,
    active: scene === "board" ? { id: "lab-active", name: "Quiet editorial" } : null,
    running: scene === "learning" ? { stage: "analysing", pages: 0 } : null,
    lastError: null,
    auto: scene === "picked",
    adherence,
    learnPrice: scene === "board" ? 125 : 0,
  };
  const dna: BrandDna = { ...sampleDna, look };
  const view: InspoView = {
    dna,
    look,
    cards,
    taste,
    uploads: [],
    busy: null,
    error: null,
    removed: removedId
      ? (inspoCards(sampleSources()).find((c) => c.id === removedId) ?? null)
      : null,
  };

  const handlers: InspoHandlers = {
    setAdherence: (level) => {
      setAdherence(level);
      log(`adherence:${level}`);
    },
    onSection: (s) => {
      setSection(s);
      log(`section:${s}`);
    },
    saveLook: (next) => {
      setLook(tidyLook(next));
      log("look");
    },
    resetLook: () => {
      setLook({});
      log("reset");
    },
    upload: (files, chip, folder) =>
      log(`upload:${files.length}:${chip}${folder ? `:${folder}` : ""}`),
    setDetails: (card, patch) => {
      setSources((list) =>
        list.map((s) =>
          s.id === card.id
            ? {
                ...s,
                notes: patch.label,
                purpose: card.capture ? s.purpose : purposeOf(patch.chip, s.purpose),
                region: {
                  ...s.region,
                  lifetime: patch.lifetime,
                  ...(patch.folder ? { folder: patch.folder } : { folder: undefined }),
                },
              }
            : s,
        ),
      );
      log(`details:${card.label}:${patch.folder ?? "-"}:${patch.lifetime}`);
    },
    addLink: (url, chip) => log(`link:${chip}:${url}`),
    setChip: (card, chip) => {
      setSources((list) =>
        list.map((s) => (s.id === card.id ? { ...s, purpose: purposeOf(chip, s.purpose) } : s)),
      );
      log(`chip:${card.label}:${chip}`);
    },
    setLifetime: (card, lifetime) => {
      setSources((list) =>
        list.map((s) => (s.id === card.id ? { ...s, region: { ...s.region, lifetime } } : s)),
      );
      log(`lifetime:${card.label}:${lifetime}`);
    },
    remove: (card) => {
      setSources((list) => list.filter((s) => s.id !== card.id));
      setRemovedId(card.id);
      log(`remove:${card.label}`);
    },
    undo: () => {
      setSources(sampleSources());
      setRemovedId(null);
      log("undo");
    },
    learn: () => log("learn"),
    learnFromSite: () => log("learn-site"),
    pickDirection: (i) => {
      setDraft((d) => (d ? { ...d, selected: i } : d));
      log(`pick:${i}`);
    },
    useDirection: () => {
      setDraft(null);
      log("use-direction");
    },
    stopDirection: () => log("stop-direction"),
    useInPost: (card) => log(`use:${card.label}`),
    openBrand: (tab) => log(`brand:${tab ?? ""}`),
    dismissError: () => log("dismiss"),
  };

  return (
    <div
      data-mellox-app
      className={cn("min-h-screen bg-background text-foreground", dark && "dark")}
    >
      <div className="mx-auto max-w-[1280px] space-y-4 p-3 sm:p-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => pick(s)}
              aria-pressed={scene === s}
              className={cn(dsGhostBtn, "h-8 px-3 text-[12px]", scene === s && "border-primary/60")}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            className={cn(dsGhostBtn, "h-8 px-3 text-[12px]")}
            onClick={() => setDark((d) => !d)}
          >
            {dark ? "Light" : "Dark"}
          </button>
          <span
            className="ml-auto font-mono text-[11px] text-muted-foreground"
            data-testid="lab-last"
          >
            {last}
          </span>
        </div>
        <div
          className="ds-window h-[min(860px,calc(100vh-120px))] overflow-hidden"
          data-testid="inspo-lab-frame"
        >
          {ready && <InspoScreen view={view} section={section} handlers={handlers} />}
        </div>
      </div>
    </div>
  );
}
