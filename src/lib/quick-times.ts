// quick-times.ts — the one-press times offered when scheduling. Pure, so the
// label a person presses and the moment it sets can't drift apart.

export const QUICK_TIMES = [
  { label: "In 1h", id: "hour" },
  { label: "Tomorrow 9am", id: "tomorrow" },
  { label: "Next Mon 9am", id: "monday" },
] as const;

export type QuickTimeId = (typeof QUICK_TIMES)[number]["id"];

/** The local moment a quick time means, counted from `now`. */
export function quickTime(id: QuickTimeId, now: Date = new Date()): Date {
  if (id === "hour") return new Date(now.getTime() + 60 * 60_000);
  const d = new Date(now);
  // Monday is 1; on a Monday "next" is a week away, never today.
  const days = id === "tomorrow" ? 1 : (1 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  return d;
}
