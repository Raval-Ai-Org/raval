"use client";

// The phone app's bottom sheet: rises over the screen, closes on a pull down, a
// tap outside or the phone's Back. Everything that would crowd a phone screen
// waits in one of these.
import { useRef, type ComponentType, type PointerEvent, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

const PULL_TO_CLOSE = 90;

export function PhoneSheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Read out by screen readers; the sheet's rows speak for themselves. */
  title: string;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const pull = (e: PointerEvent) =>
    from.current === null ? 0 : Math.max(0, e.clientY - from.current);
  const letGo = (e: PointerEvent) => {
    const far = pull(e) > PULL_TO_CLOSE;
    from.current = null;
    if (sheet.current) sheet.current.style.translate = "";
    if (far) onOpenChange(false);
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-phone-scrim data-scrim="" className="fixed inset-0 z-50" />
        <Dialog.Content
          ref={sheet}
          data-phone-sheet
          data-mellox-app
          aria-describedby={undefined}
          // The sheet itself takes focus, so no row opens wearing a ring.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            sheet.current?.focus({ preventScroll: true });
          }}
          // Handing focus back to the message box would pop the keyboard up.
          onCloseAutoFocus={(e) => e.preventDefault()}
          tabIndex={-1}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col outline-none"
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <div
            aria-hidden
            className="grid h-7 shrink-0 touch-none place-items-center"
            onPointerDown={(e) => {
              from.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (from.current !== null && sheet.current)
                sheet.current.style.translate = `0 ${pull(e)}px`;
            }}
            onPointerUp={letGo}
            onPointerCancel={letGo}
          >
            <span className="h-1 w-9 rounded-full bg-foreground/25" />
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type Icon = ComponentType<{ className?: string }>;

/** A big tile for the things people reach for first (Photos, Camera, Files). */
export function SheetTile({
  icon: Icon,
  label,
  onClick,
}: {
  icon: Icon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-sheet-tile
      onClick={onClick}
      className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-3xl bg-[var(--ds-well-bg)] px-2 py-4 text-[13px] font-medium leading-[18px]"
    >
      <Icon className="size-6 shrink-0" />
      {label}
    </button>
  );
}

/** One line of a sheet or of Home: an icon, a name and a few plain words. */
export function PhoneRow({
  icon: Icon,
  label,
  line,
  end,
  onClick,
  className,
  ...rest
}: {
  icon: Icon;
  label: string;
  line?: string;
  end?: ReactNode;
  onClick: () => void;
  className?: string;
  role?: string;
  "aria-checked"?: boolean;
}) {
  return (
    <button
      type="button"
      data-phone-row
      onClick={onClick}
      className={cn(
        "flex min-h-14 w-full items-center gap-4 rounded-2xl px-3 py-2 text-left",
        className,
      )}
      {...rest}
    >
      <Icon className="size-[22px] shrink-0 text-foreground/80" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium leading-5">{label}</span>
        {line ? (
          <span className="block truncate text-[13px] leading-[18px] text-muted-foreground">
            {line}
          </span>
        ) : null}
      </span>
      {end}
    </button>
  );
}
