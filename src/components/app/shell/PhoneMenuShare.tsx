"use client";

// Share lives in the top bar on a computer. The phone app has no room for it
// there, so its three places are rows at the end of the menu.
import { Rocket, UserPlus, Users } from "@/components/icons";
import { emitAppEvent } from "@/lib/app-events";

const ROWS = [
  { label: "Invite teammates", icon: UserPlus, event: "open:share" },
  { label: "Client portal", icon: Users, event: "open:client-portal" },
  { label: "Publish", icon: Rocket, event: "open:publish" },
] as const;

export function PhoneMenuShare({ onPick }: { onPick: () => void }) {
  return (
    <div role="group" aria-label="Share" data-menu-rows>
      <p aria-hidden className="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
        Share
      </p>
      {ROWS.map(({ label, icon: Icon, event }) => (
        <button
          key={event}
          type="button"
          onClick={() => {
            onPick();
            emitAppEvent(event);
          }}
          className="flex w-full items-center gap-2.5 rounded-full px-2.5 text-left font-medium text-foreground/70"
        >
          <Icon className="shrink-0" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
