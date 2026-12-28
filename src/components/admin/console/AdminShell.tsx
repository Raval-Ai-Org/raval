"use client";

// AdminShell — the frame of the Mellox admin console, in the app's own shape:
// a plain top bar and rail, and the page on the rounded canvas. The rail holds
// seven sections and never folds; the pages inside a section are pills on top
// of the canvas. Ctrl K finds a person, workspace or page. The map itself is
// data (src/lib/admin/nav.ts) and only lists what this admin may open; the
// server checks the same permission again on every request.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Cpu,
  Home,
  Layers,
  LineChart,
  Search,
  Shield,
  Users,
  Wallet,
} from "@/components/icons";
import { locate, visibleSections, type AdminSection, type AdminSectionId } from "@/lib/admin/nav";
import { hasPermission } from "@/lib/admin/permissions";
import type { AdminPulse } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { AdminSearch } from "./AdminSearch";
import { AdminApiError, adminApi, adminKeys, useAdminMe } from "./api";
import { MfaPanel } from "./MfaPanel";
import { pulseKey } from "./pulse-ui";
import { answerStepUp, onSessionEnded, registerStepUpHost, useStepUp } from "./step-up";

const ICONS: Record<AdminSectionId, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  home: Home,
  customers: Users,
  analytics: LineChart,
  money: Wallet,
  product: Layers,
  system: Cpu,
  team: Shield,
};

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="rounded-full bg-destructive px-1.5 py-px text-[10.5px] font-semibold text-white tabular-nums">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> errors in the last day</span>
    </span>
  );
}

function Rail({
  sections,
  active,
  roleLabel,
  errors,
}: {
  sections: AdminSection[];
  active: AdminSectionId;
  roleLabel: string;
  errors: number;
}) {
  return (
    <nav
      aria-label="Admin sections"
      className="flex h-full flex-col overflow-y-auto px-3 pb-4 pt-2"
    >
      <ul className="space-y-1">
        {sections.map((section) => {
          const Icon = ICONS[section.id];
          const current = section.id === active;
          return (
            <li key={section.id}>
              <Link
                href={section.tabs[0].href}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-full px-3.5 text-[13.5px] font-medium transition-colors",
                  current
                    ? "bg-foreground text-background"
                    : "text-foreground/75 hover:bg-foreground/[0.05] hover:text-foreground",
                )}
              >
                <Icon className="size-[17px] shrink-0" strokeWidth={2} />
                <span className="min-w-0 flex-1 truncate">{section.label}</span>
                {section.id === "system" && <CountBadge count={errors} />}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto px-3.5 pt-6">
        <p className="text-[12.5px] font-medium leading-snug text-foreground/80">{roleLabel}</p>
        <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
          You only see what your role can open.
        </p>
      </div>
    </nav>
  );
}

/** A scrolling row that keeps the open item in view (phones, narrow windows). */
function PillRow({
  label,
  activeKey,
  children,
  className,
}: {
  label: string;
  activeKey: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = ref.current;
    const item = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && item) {
      row.scrollLeft = item.offsetLeft - row.clientWidth / 2 + item.offsetWidth / 2;
    }
  }, [activeKey]);
  return (
    <nav
      ref={ref}
      aria-label={label}
      className={cn("relative flex shrink-0 gap-1.5 overflow-x-auto", className)}
    >
      {children}
    </nav>
  );
}

const isMac = () =>
  typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform ?? "");

export function AdminShell({
  children,
  path,
}: {
  children: ReactNode;
  /** Which page to mark as open. Only /admin-lab sets it; the address decides elsewhere. */
  path?: string;
}) {
  const me = useAdminMe();
  const address = usePathname();
  const pathname = path ?? address;
  const queryClient = useQueryClient();
  const stepUp = useStepUp();
  const [searching, setSearching] = useState(false);
  const [keys, setKeys] = useState("Ctrl K");

  const sections = useMemo(() => (me.data ? visibleSections(me.data.permissions) : []), [me.data]);
  const here = locate(pathname);
  const section = sections.find((item) => item.id === here.section);
  const can = (permission: Parameters<typeof hasPermission>[1]) =>
    me.data ? hasPermission(me.data.permissions, permission) : false;

  // The same query the pulse pages use, so the badge costs nothing extra there.
  const pulse = useQuery({
    queryKey: pulseKey,
    queryFn: () => adminApi<AdminPulse>("/api/admin/pulse"),
    enabled: can("overview.read"),
    refetchInterval: 120_000,
    staleTime: 60_000,
  });
  const errors = pulse.data?.totals.errors24h ?? 0;
  const error = me.error instanceof AdminApiError ? me.error : null;
  const locked = error?.code === "mfa_required";
  const ready = Boolean(me.data) && !me.error && sections.length > 0;

  useEffect(() => registerStepUpHost(), []);
  useEffect(
    () => onSessionEnded(() => void queryClient.invalidateQueries({ queryKey: adminKeys.me })),
    [queryClient],
  );
  useEffect(() => {
    if (isMac()) setKeys("⌘ K");
  }, []);
  useEffect(() => {
    if (!ready) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready]);
  const verified = useCallback(() => answerStepUp(true), []);

  let blocked: ReactNode = null;
  if (locked) {
    blocked = (
      <MfaPanel
        mode="gate"
        onVerified={() => void queryClient.invalidateQueries({ queryKey: adminKeys.all })}
      />
    );
  } else if (me.isLoading) {
    blocked = (
      <div className="w-full max-w-3xl space-y-3 self-start">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  } else if (error?.status === 404 || error?.status === 401) {
    blocked = (
      <EmptyState
        icon={Shield}
        title="Admins only"
        description="Your account isn't on the Mellox admin team."
      />
    );
  } else if (me.error || !me.data) {
    blocked = (
      <ErrorState
        title="Admin console isn't available"
        description={me.error?.message ?? "Try again in a moment."}
        onRetry={() => void me.refetch()}
      />
    );
  } else if (sections.length === 0) {
    blocked = (
      <EmptyState
        icon={Shield}
        title="No sections yet"
        description="Your role doesn't include any admin sections. Ask a super admin."
      />
    );
  }

  return (
    <div data-mellox-app data-admin-shell className="flex h-dvh flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center gap-3 px-4 sm:px-5">
        <Link href="/admin" className="flex shrink-0 items-center gap-2.5 lg:w-[212px]">
          <MoxFace size={30} />
          <h1 className="text-[15px] font-semibold tracking-tight">Mellox admin</h1>
        </Link>
        {ready && (
          <button
            type="button"
            onClick={() => setSearching(true)}
            className="ml-auto flex h-9 min-w-0 items-center gap-2.5 rounded-full bg-foreground/[0.05] px-3 text-[13px] text-muted-foreground transition-colors hover:bg-foreground/[0.08] sm:w-[340px] lg:ml-0 lg:mr-auto"
          >
            <Search className="size-4 shrink-0" />
            <span className="hidden min-w-0 flex-1 truncate text-left sm:block">
              {can("lookup.read") ? "Find a person, workspace or page" : "Find a page"}
            </span>
            <kbd className="hidden shrink-0 rounded-md bg-background px-1.5 py-0.5 font-sans text-[11px] text-foreground/70 sm:block">
              {keys}
            </kbd>
            <span className="sr-only sm:hidden">Search</span>
          </button>
        )}
        <Link
          href="/projects"
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Back to app</span>
          <span className="sr-only sm:hidden">Back to app</span>
        </Link>
      </header>

      {blocked ? (
        <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-6">{blocked}</div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <PillRow
            label="Admin sections"
            activeKey={here.section}
            className="px-4 pb-3 pt-1 lg:hidden"
          >
            {sections.map((item) => (
              <Link
                key={item.id}
                href={item.tabs[0].href}
                aria-current={item.id === here.section ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium",
                  item.id === here.section
                    ? "bg-foreground text-background"
                    : "text-foreground/75 hover:bg-foreground/[0.05]",
                )}
              >
                {item.label}
                {item.id === "system" && <CountBadge count={errors} />}
              </Link>
            ))}
          </PillRow>
          <aside className="hidden w-[232px] shrink-0 lg:block">
            <Rail
              sections={sections}
              active={here.section}
              roleLabel={me.data?.roleLabel ?? ""}
              errors={errors}
            />
          </aside>
          <main className="ds-canvas relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:rounded-tl-[var(--ds-canvas-radius)]">
            {section && section.tabs.length > 1 && (
              <PillRow
                label={section.label}
                activeKey={here.tab}
                className="border-b border-border/50 px-4 py-2.5 sm:px-8"
              >
                {section.tabs.map((tab) => (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    aria-current={tab.id === here.tab ? "page" : undefined}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                      tab.id === here.tab
                        ? "bg-[var(--ds-tile-bg)] text-foreground shadow-[0_1px_2px_hsl(220_30%_20%/0.16)]"
                        : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
                    )}
                  >
                    {tab.label}
                    {tab.id === "errors" && <CountBadge count={errors} />}
                  </Link>
                ))}
              </PillRow>
            )}
            <div key={pathname} className="mt-0! min-h-0 flex-1 overflow-y-auto">
              {children}
            </div>
          </main>
        </div>
      )}

      {ready && (
        <AdminSearch
          open={searching}
          onOpenChange={setSearching}
          sections={sections}
          canLookup={can("lookup.read")}
        />
      )}
      <Dialog open={stepUp.asking} onOpenChange={(open) => !open && answerStepUp(false)}>
        <DialogContent className="max-w-sm p-2 sm:p-2">
          <DialogTitle className="sr-only">Confirm it&apos;s you</DialogTitle>
          <DialogDescription className="sr-only">
            This change needs a fresh code from your authenticator app.
          </DialogDescription>
          <MfaPanel mode="reauth" onVerified={verified} className="border-0 shadow-none" />
        </DialogContent>
      </Dialog>
    </div>
  );
}
