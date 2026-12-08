// Where a person was in onboarding, kept in this browser so a refresh puts
// them back with what they picked. The answers, the manual brand kit and the
// finished scan have their own keys; this holds the rest. Pure and
// browser-safe; anything unreadable is simply left out.

import { TypographySchema, type StyleTypography } from "@/lib/brand-look/spec";
import type { FlowMode, OnboardingStep } from "./flow";
import { MANUAL_PARTS, type ManualPart } from "./manual-brand";

export type Progress = {
  mode: FlowMode;
  step: OnboardingStep;
  manualPart: ManualPart;
  language?: string;
  edits: Record<string, string>;
  audience: string[] | null;
  fonts: StyleTypography | null;
};

/** Steps a refresh can come back to; after these the workspace is set up. */
const RESUMABLE: OnboardingStep[] = [
  "website",
  "manual",
  "ask",
  "scan",
  "review",
  "audience",
  "products",
  "language",
];

export const isResumable = (step: OnboardingStep) => RESUMABLE.includes(step);

function strings(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

export function readProgress(raw: unknown): Progress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.mode !== "site" && r.mode !== "manual") return null;
  if (!RESUMABLE.includes(r.step as OnboardingStep)) return null;
  const fonts = r.fonts ? TypographySchema.safeParse(r.fonts) : null;
  return {
    mode: r.mode,
    step: r.step as OnboardingStep,
    manualPart: MANUAL_PARTS.includes(r.manualPart as ManualPart)
      ? (r.manualPart as ManualPart)
      : "basics",
    ...(typeof r.language === "string" && r.language ? { language: r.language } : {}),
    edits: strings(r.edits),
    audience: Array.isArray(r.audience)
      ? r.audience.filter((a): a is string => typeof a === "string")
      : null,
    fonts: fonts?.success ? fonts.data : null,
  };
}

/**
 * The step to reopen. Without a website to read (manual) only the manual
 * path's steps exist; with one, a step that shows the scan's result waits on
 * the scan screen when this browser kept no finished scan.
 */
export function resumeStep(p: Progress, hasScan: boolean): OnboardingStep {
  if (p.mode === "manual")
    return p.step === "ask" || p.step === "products" || p.step === "language" ? p.step : "manual";
  if (p.step === "website" || p.step === "ask") return p.step;
  if (p.step === "manual") return "ask";
  if (!hasScan) return "scan";
  return p.step === "scan" ? "review" : p.step;
}
