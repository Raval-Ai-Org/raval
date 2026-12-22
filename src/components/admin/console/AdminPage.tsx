"use client";

// AdminPage — the frame of one console page: a title, one plain line saying what
// the page answers, the page's own controls, then its content. Unlike the app's
// SurfacePage the line is visible: staff open these pages rarely, and a title
// alone ("Flags", "Jobs") doesn't say what the page is for.

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminPage({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full min-w-0 max-w-[1180px] px-4 pb-16 pt-6 sm:px-8", className)}>
      {(title || actions) && (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 max-w-full">
            {title && <h2 className="ds-page-title break-words">{title}</h2>}
            {subtitle && (
              <p className="mt-1 max-w-[68ch] text-[13.5px] leading-snug text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      {children}
    </div>
  );
}
