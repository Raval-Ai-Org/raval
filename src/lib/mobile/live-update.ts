// The phone app shows the live website, so a deploy is its update. An app left
// open for days would keep the old one: this notices a new build and refreshes.
// It never throws away something a person is in the middle of.

/** Fixed when the site is built (next.config.ts); empty in development. */
export const BUILD_ID = process.env.MELLOX_BUILD_ID ?? "";

/** Shorter trips are a photo picker or a sign-in window: never refresh after those. */
export const AWAY_MS = 5 * 60_000;
const CHECK_EVERY_MS = 10 * 60_000;

export type UpdateStep = "none" | "refresh" | "offer";

export function updateStep(args: {
  current: string;
  live: string | null;
  awayMs: number;
  busy: boolean;
}): UpdateStep {
  if (!args.current || !args.live || args.live === args.current) return "none";
  return args.awayMs >= AWAY_MS && !args.busy ? "refresh" : "offer";
}

const OPEN =
  '[role="dialog"]:not([data-state="closed"]),[role="alertdialog"]:not([data-state="closed"])';
const FIELDS =
  'textarea,[contenteditable="true"],input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="url"],input[type="number"],input[type="password"]';

/** A window is open, or something is typed that a refresh would lose. */
export function isBusy(doc: Document = document): boolean {
  if (doc.querySelector(OPEN)) return true;
  return [...doc.querySelectorAll<HTMLElement>(FIELDS)].some((field) =>
    ("value" in field ? String(field.value) : (field.textContent ?? "")).trim(),
  );
}

async function liveBuild(): Promise<string | null> {
  try {
    const response = await fetch("/api/mobile/version", { cache: "no-store" });
    if (!response.ok) return null;
    const { build } = (await response.json()) as { build?: unknown };
    return typeof build === "string" ? build : null;
  } catch {
    return null; // Offline: ask again later.
  }
}

/** Checks on every return to the app and every ten minutes; returns the stop. */
export function watchForUpdate(
  on: { refresh: () => void; offer: () => void },
  current = BUILD_ID,
): () => void {
  if (!current) return () => undefined;
  let hiddenAt: number | null = null;
  let offered: string | null = null;
  let stopped = false;
  const check = async (awayMs: number) => {
    const live = await liveBuild();
    if (stopped || document.hidden) return;
    const step = updateStep({ current, live, awayMs, busy: isBusy() });
    if (step === "refresh") on.refresh();
    else if (step === "offer" && offered !== live) {
      offered = live;
      on.offer();
    }
  };
  const onVisible = () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    const awayMs = hiddenAt === null ? 0 : Date.now() - hiddenAt;
    hiddenAt = null;
    void check(awayMs);
  };
  document.addEventListener("visibilitychange", onVisible);
  const timer = setInterval(() => {
    if (!document.hidden) void check(0);
  }, CHECK_EVERY_MS);
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", onVisible);
    clearInterval(timer);
  };
}
