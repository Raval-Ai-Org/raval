// What Inspo's presentational screen is given (ADR-0037). The panel fills it
// from the server; /inspo-lab fills it with sample data.

import type { BrandDna } from "@/hooks/use-brand-dna";
import type { BrandLookSpec } from "@/lib/brand-look/spec";
import type { VisualProfile, VisualSource } from "@/lib/brand-visuals/contracts";
import type { InspoCard, InspoChip } from "@/lib/inspo/board";
import type { InspoSection } from "@/lib/inspo/sections";
import type { MediaLifetime } from "@/lib/inspo/media-rotation";

export type InspoUpload = {
  id: string;
  name: string;
  previewUrl: string | null;
  chip: InspoChip;
  /** 0–1 while the file is being sent; absent while it is being saved. */
  progress?: number;
};

export type InspoTaste = {
  available: boolean;
  canEdit: boolean;
  sources: VisualSource[];
  /** The newest analysis waiting for a person, if any. */
  draft: { id: string; profile: VisualProfile } | null;
  /** The direction generators follow now. */
  active: { id: string; name: string } | null;
  /** The active direction was picked by Mellox from the site (ADR-0048) and waits to be kept. */
  auto: boolean;
  /** How closely pictures follow the active (or drafted) style. */
  adherence: "light" | "close" | "strict";
  running: { stage: string; pages: number } | null;
  lastError: string | null;
  /** Credits for the next analysis; 0 = included. */
  learnPrice: number;
};

export type InspoView = {
  dna: BrandDna;
  look: BrandLookSpec;
  cards: InspoCard[];
  taste: InspoTaste | null;
  uploads: InspoUpload[];
  busy: string | null;
  error: string | null;
  /** The card just removed, while Undo is still offered. */
  removed: InspoCard | null;
  /** The first read failed: say so and offer to try again. */
  loadFailed?: boolean;
};

export type InspoHandlers = {
  onSection: (section: InspoSection) => void;
  saveLook: (next: BrandLookSpec) => void;
  resetLook: () => void;
  /** `folder`: Inspo → Media folder the files go into. */
  upload: (files: File[], chip: InspoChip, folder?: string) => void;
  addLink: (url: string, chip: InspoChip) => void;
  setChip: (card: InspoCard, chip: InspoChip) => void;
  /** Own media: keep always, or only for a while. */
  setLifetime: (card: InspoCard, lifetime: MediaLifetime) => void;
  /** Own media: the person's label, folder, keep-for and what it shows, in one save. */
  setDetails: (
    card: InspoCard,
    patch: { label: string; folder: string | null; lifetime: MediaLifetime; chip: InspoChip },
  ) => void;
  remove: (card: InspoCard) => void;
  undo: () => void;
  learn: () => void;
  learnFromSite: () => void;
  pickDirection: (index: number) => void;
  useDirection: () => void;
  stopDirection: () => void;
  /** Light keeps Mellox's layout variety; Close and Strict follow the examples more. */
  setAdherence: (level: "light" | "close" | "strict") => void;
  useInPost: (card: InspoCard) => void;
  openBrand: (tab?: string) => void;
  dismissError: () => void;
  /** Read the board again after a failed load. */
  retry?: () => void;
};
