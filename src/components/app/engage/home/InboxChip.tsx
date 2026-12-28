"use client";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { dsFocus } from "@/components/app/surface/buttons";
import { cn } from "@/lib/utils";

export type InboxHomeState =
  | { kind: "loading" }
  | { kind: "connect" }
  | {
      kind: "live";
      waiting: number;
      /** Something needs fixing (a red chip in the Inbox). */
      broken: boolean;
      /** The one thing to fix, said short ("Link Instagram"), or null. */
      fix: string | null;
    };

/**
 * The Inbox in Home's Right now strip: only when something needs a person or
 * a fix. Presentational; HomeInbox reads the data.
 */
export function InboxChip({ state, onOpen }: { state: InboxHomeState; onOpen: () => void }) {
  if (state.kind !== "live") return null;
  const label = state.broken
    ? (state.fix ?? "Inbox needs a fix")
    : state.waiting > 0
      ? `${state.waiting > 99 ? "99+" : state.waiting} ${state.waiting === 1 ? "message needs" : "messages need"} you`
      : null;
  if (!label) return null;
  return (
    <button
      type="button"
      role="listitem"
      onClick={onOpen}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold shadow-[var(--ds-card-shadow)] transition-transform duration-200 hover:opacity-90 active:scale-95",
        state.broken
          ? "border-destructive/25 bg-destructive/10 text-destructive"
          : "border-[var(--ds-card-border)] bg-[var(--ds-card-bg)]",
        dsFocus,
      )}
    >
      <span className="flex gap-1">
        <PlatformAppIcon platform="facebook" size={16} />
        <PlatformAppIcon platform="instagram" size={16} />
      </span>
      {label}
    </button>
  );
}
