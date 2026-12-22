"use client";

// Building blocks shared by the Creator video screens. Token-only styling: ds tiles,
// neutral wells, and the Ultra Moss primary for selection and progress. Visual
// first: phone frames, icon tiles and animated progress instead of paragraphs.
import type * as React from "react";
import { motion } from "framer-motion";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import type { LucideIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { duration, ease } from "@/lib/motion";
import type { RenderStatus } from "@/lib/ugc/schemas";

export function Panel({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("ds-tile p-4 sm:p-5", className)} {...rest}>
      {children}
    </div>
  );
}

/** Small uppercase label above a group, with an optional icon and trailing slot. */
export function SectionLabel({
  icon: Icon,
  children,
  trailing,
  className,
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <span className="ds-label flex items-center gap-1.5 text-[11px]">
        {Icon ? <Icon className="size-3.5 text-primary-ink" aria-hidden /> : null}
        {children}
      </span>
      {trailing}
    </div>
  );
}

function phoneAspect(ratio: string) {
  switch (ratio) {
    case "16:9":
      return "aspect-video";
    case "1:1":
      return "aspect-square";
    case "3:4":
      return "aspect-[3/4]";
    case "4:3":
      return "aspect-[4/3]";
    default:
      return "aspect-[9/16]";
  }
}

/** A phone-style frame that previews the ad at its real shape. */
export function PhoneFrame({
  ratio = "9:16",
  children,
  className,
  screenClassName,
}: {
  ratio?: string;
  children?: React.ReactNode;
  className?: string;
  screenClassName?: string;
}) {
  const reduce = useReducedMotionSafe();
  return (
    <motion.div
      layout={!reduce}
      transition={{ duration: duration.slow, ease: ease.emphasized }}
      className={cn(
        "relative mx-auto w-full overflow-hidden rounded-[var(--ds-radius-tile)] bg-neutral-950 p-[5px] shadow-[0_24px_60px_-28px_hsl(var(--primary)/0.55),0_0_0_1px_hsl(var(--foreground)/0.08)]",
        className,
      )}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-[14px] bg-neutral-900 text-white",
          phoneAspect(ratio),
          screenClassName,
        )}
      >
        {children}
        {ratio === "9:16" || ratio === "3:4" ? (
          <span
            aria-hidden
            className="absolute left-1/2 top-1.5 z-20 h-1.5 w-12 -translate-x-1/2 rounded-full bg-black/70"
          />
        ) : null}
      </div>
    </motion.div>
  );
}

/** An abstract creator silhouette for phone previews before a video exists. */
export function CreatorSilhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 160" aria-hidden className={cn("h-full w-full", className)}>
      <defs>
        <linearGradient id="ugc-sil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0.55" />
          <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <circle cx="45" cy="62" r="17" fill="url(#ugc-sil)" />
      <path d="M12 160c0-30 15-52 33-52s33 22 33 52z" fill="url(#ugc-sil)" />
    </svg>
  );
}

/** Motion presets for the studio (token durations and curves). */
export const motionPreset = {
  base: { duration: duration.base, ease: ease.standard },
  medium: { duration: duration.medium, ease: ease.standard },
  slow: { duration: duration.slow, ease: ease.emphasized },
} as const;

export const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
} as const;

export const itemVariants = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: duration.slow, ease: ease.emphasized },
  },
} as const;

const STATUS_LABEL: Record<RenderStatus, string> = {
  queued: "Queued",
  submitting: "Starting",
  processing: "Rendering",
  persisting: "Saving",
  succeeded: "Ready",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function RenderStatusChip({
  status,
  className,
}: {
  status: RenderStatus;
  className?: string;
}) {
  const live =
    status === "queued" ||
    status === "submitting" ||
    status === "processing" ||
    status === "persisting";
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-[11px] font-medium",
        status === "succeeded" && "bg-success/12 text-success",
        (status === "failed" || status === "cancelled") && "bg-danger-surface text-danger",
        live && "bg-black/60 text-white backdrop-blur",
        className,
      )}
    >
      {live ? (
        <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden />
      ) : null}
      {STATUS_LABEL[status]}
    </span>
  );
}
