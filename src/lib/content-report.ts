// "Report this" on anything Mellox's AI made (Google Play asks for it inside
// the app, ADR-0054). Pure and browser-safe.
export const REPORT_REASONS = {
  offensive: "Offensive or hateful",
  sexual: "Sexual or violent",
  misleading: "False or misleading",
  rights: "Uses someone's work or likeness",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;
export type ReportKind = "studio" | "chat";

export const REPORT_NOTE_MAX = 1000;
export const REPORT_EXCERPT_MAX = 2000;
