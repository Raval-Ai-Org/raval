"use client";

// The phone app's top bar pieces (ADR-0054): plain icons on the page, the
// brand's name as a menu beside them, and one action on the right. Nothing
// floats or overlaps. Presentational, so the app and /home-lab draw the same.
import type { ButtonHTMLAttributes, ComponentType, Ref } from "react";
import { ChevronDown, Menu } from "@/components/icons";
import { cn } from "@/lib/utils";

const PRESS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** A flat 48px icon button: the menu on the left, one action on the right. */
export function PhoneBarButton({
  icon: Icon = Menu,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <button
      type="button"
      aria-label="Open menu"
      {...props}
      data-bar-button
      className={cn("grid size-12 shrink-0 place-items-center rounded-full", PRESS)}
    >
      <Icon className="size-6" />
    </button>
  );
}

export function PhoneBrandButton({
  name,
  ref,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  name: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      ref={ref}
      {...props}
      aria-label={`${name}, brand menu`}
      data-brand-button
      className={cn(
        "flex h-12 min-w-0 items-center gap-1 rounded-full px-2 text-[18px] font-medium tracking-[-0.01em]",
        PRESS,
      )}
    >
      <span className="truncate">{name}</span>
      <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
    </button>
  );
}
