"use client";
// Small pieces the Inbox shares.
import type { ReactNode } from "react";
import { PlatformAppIcon } from "@/components/brand/PlatformAppIcon";
import { MessageCircle, Send } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { EngagePlatform } from "@/lib/engage/contracts";

/**
 * Where a message came from, said the same way everywhere (Home and Inbox):
 * a public comment under a post, or a private message (DM). The two look
 * different on purpose: a comment is a speech bubble on white, a DM a paper
 * plane on a soft blue tint.
 */
export function kindLabel(platform: EngagePlatform, kind: "comment" | "dm"): string {
  if (kind === "dm") return platform === "instagram" ? "Instagram DM" : "Messenger DM";
  return platform === "instagram" ? "Instagram comment" : "Facebook comment";
}

export function KindBadge({
  platform,
  kind,
  className,
}: {
  platform: EngagePlatform;
  kind: "comment" | "dm";
  className?: string;
}) {
  const Icon = kind === "dm" ? Send : MessageCircle;
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full pl-0.5 pr-2.5 text-[11px] font-semibold",
        kind === "dm"
          ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
          : "bg-foreground/[0.06] text-foreground/75",
        className,
      )}
    >
      <PlatformAppIcon platform={platform} size={20} />
      <Icon className="size-3" aria-hidden />
      {kindLabel(platform, kind)}
    </span>
  );
}

export const engageKeys = {
  home: (ws: string) => ["engage", ws, "home"] as const,
  posts: (ws: string) => ["engage", ws, "posts"] as const,
};

export function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function ago(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (mins < 60) return `${mins || 1} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
}

/** A small rounded label. */
export function Chip({
  children,
  tone = "default",
  className,
}: {
  children: ReactNode;
  tone?: "default" | "primary" | "success" | "warning" | "destructive";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        tone === "default" && "bg-foreground/[0.06] text-foreground/75",
        tone === "primary" && "bg-primary/15 text-primary-ink",
        tone === "success" && "bg-success/12 text-success",
        tone === "warning" && "bg-warning/12 text-warning",
        tone === "destructive" && "bg-destructive/10 text-destructive",
        className,
      )}
    >
      {children}
    </span>
  );
}
