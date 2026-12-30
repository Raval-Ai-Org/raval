"use client";

import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { useNavigate, Link } from "@/lib/navigation";
import { useServerFn } from "@/lib/use-server-fn";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { DeleteAccount } from "@/components/app/account/DeleteAccount";
import { useNativeApp } from "@/lib/mobile/native";
import { signOutAndRedirect } from "@/lib/auth";
import {
  ensureAuthWorkspace,
  getWorkspaceSiteShots,
  renameWorkspace,
} from "@/lib/workspaces.functions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useWorkspaces,
  useInvalidateWorkspaces,
  WORKSPACES_QUERY_KEY,
  type WorkspaceSummary,
} from "@/hooks/use-workspaces";
import {
  isBrandLimitError,
  useCreateWorkspace,
  type CreateWorkspaceOutcome,
} from "@/hooks/use-create-workspace";
import { BrandsFoot, BrandsHero, PlanPillView } from "@/components/projects/BrandsHome";
import { BrandsView } from "@/components/projects/BrandsView";
import { BrandLimitCard } from "@/components/app/billing/BrandLimitCard";
import { PLANS } from "@/lib/billing/catalog";
import { walletView } from "@/lib/billing/present";
import { useEntitlements } from "@/lib/billing/use-entitlements";
import { brandRoom } from "@/lib/workspace/brand-room";
import { DeleteWorkspaceDialog } from "@/components/workspace/DeleteWorkspaceDialog";
import { normalizeDomain, toWebsiteUrl } from "@/lib/workspace/domain";
import {
  ALL_WORKSPACES,
  onboardingPath,
  soleWorkspaceLanding,
  workspacePath,
} from "@/lib/workspace/paths";
import { readLastWorkspace } from "@/lib/workspace/last-opened";
import { Logo } from "@/components/brand/Logo";
import { AppFrame } from "@/components/app/shell/AppFrame";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowRight,
  Crown,
  Loader2,
  LogOut,
  Pencil,
  Trash2,
  LayoutDashboard,
  HelpCircle,
} from "@/components/ui/gemini-icons";
import { toast } from "@/lib/toast";
import { BillingPanel } from "@/components/app/BillingPanel";
import { FeatureGate } from "@/components/app/FeatureGate";
import { emitAppEvent } from "@/lib/app-events";
import { ServerFnError } from "@/lib/rpc-client";
import { usePersona } from "@/hooks/use-persona";

type Workspace = WorkspaceSummary;

export type ClientStatus = Workspace["clientStatus"];

/** The placeholder name a "No website" brand has until the kit names it. */
const BLANK_DRAFT_NAME = "New brand";

/** An unfinished brand: setup was started but never finished. */
export function isUnfinished(w: Pick<Workspace, "onboarded" | "duplicateOf">): boolean {
  return !w.onboarded && !w.duplicateOf;
}

/** The person's own untouched "No website" draft, if there is one. */
function blankDraft(existing: Workspace[]): Workspace | null {
  return (
    existing
      .filter((w) => w.isOwner && isUnfinished(w) && !w.websiteUrl && !w.domain)
      .filter((w) => w.name.trim() === BLANK_DRAFT_NAME)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

/** Where opening a workspace lands: its app, or setup if never onboarded. */
function openHref(w: Pick<Workspace, "id" | "onboarded">): string {
  return w.onboarded ? workspacePath(w.id) : onboardingPath(w.id);
}

function ProjectsPage() {
  const navigate = useNavigate();
  const ensureWorkspace = useServerFn(ensureAuthWorkspace);
  const { copy } = usePersona();
  const queryClient = useQueryClient();
  const invalidateWorkspaces = useInvalidateWorkspaces();
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const workspacesQuery = useWorkspaces({ enabled: sessionReady });
  const workspaces = useMemo(() => workspacesQuery.data ?? [], [workspacesQuery.data]);
  const workspaceListFailed = workspacesQuery.isError && !workspacesQuery.data;
  const loading = !sessionReady || workspacesQuery.isLoading;
  const [userEmail, setUserEmail] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [userAvatar, setUserAvatar] = useState<string>("");
  const [renameTarget, setRenameTarget] = useState<Workspace | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Workspace | null>(null);
  const [lastOpened, setLastOpened] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let user: NonNullable<
        Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]
      >["user"];
      try {
        const { data: sess, error } = await supabase.auth.getSession();
        if (cancelled) return;
        if (error) throw error;
        if (!sess.session) {
          navigate({ to: "/login" });
          return;
        }
        user = sess.session.user;
      } catch (cause) {
        if (!cancelled) {
          setSessionError(
            cause instanceof Error ? cause.message : "Could not check your sign-in session.",
          );
        }
        return;
      }
      setUserEmail(user.email ?? "");
      const meta = (user.user_metadata ?? {}) as Record<string, any>;
      setUserName(meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : ""));
      setUserAvatar(meta.avatar_url || meta.picture || "");
      setLastOpened(readLastWorkspace());
      void ensureWorkspace().catch(() => {}); // Profile setup must not block workspace loading.
      if (!cancelled) {
        setSessionReady(true);
        setSessionError(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ensureWorkspace, navigate, sessionAttempt]);

  // One brand goes straight in (soleWorkspaceLanding): the list is only for
  // choosing, and with one workspace there is nothing to choose. The search
  // is read once, before ?add= is cleared below.
  const [landingSearch] = useState(() =>
    typeof window === "undefined" ? "?all=1" : window.location.search,
  );
  const landing = workspacesQuery.data
    ? soleWorkspaceLanding(workspacesQuery.data, landingSearch)
    : null;
  useEffect(() => {
    if (landing) navigate({ to: landing, replace: true });
  }, [landing, navigate]);

  const openProject = (w: Workspace) => {
    navigate({ to: openHref(w) });
  };

  /**
   * A new brand always starts in onboarding (goal, products, first posts). A
   * create that returned an existing workspace (same brand domain) opens it instead.
   */
  const afterCreate = (result: CreateWorkspaceOutcome, opts?: { manual?: boolean }) => {
    if (result.resumed) toast.message("Picking up where you left off");
    if (!result.created) {
      toast.message(`You already have ${result.domain || result.name}`, {
        description: "Opening the existing workspace instead of creating a duplicate.",
      });
      const existing = workspaces.find((w) => w.id === result.id);
      navigate({ to: existing ? openHref(existing) : workspacePath(result.id) });
      return;
    }
    navigate({ to: onboardingPath(result.id, opts?.manual ? { start: "manual" } : undefined) });
  };

  const signOut = async () => {
    await signOutAndRedirect();
  };

  // /start sends a site here when the plan had no room for it (?add=<url>),
  // so the website bar opens with it and the upgrade card.
  const [pendingAddUrl, setPendingAddUrl] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const add = url.searchParams.get("add");
    if (!add) return;
    setPendingAddUrl(add);
    url.searchParams.delete("add");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, []);

  const showBrandList = () => {
    document.getElementById("your-brands")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // A brand is a finished setup; an unfinished one waits in its own row.
  const finished = useMemo(() => workspaces.filter((w) => !isUnfinished(w)), [workspaces]);
  const unfinished = useMemo(() => workspaces.filter((w) => isUnfinished(w)), [workspaces]);
  const reduce = useReducedMotionSafe();
  const handleRename = async (id: string, name: string) => {
    try {
      await renameWorkspace({ data: { workspaceId: id, name: name.trim() } });
    } catch (e) {
      toast.error("Couldn't rename", { description: e instanceof Error ? e.message : undefined });
      return;
    }
    toast.success(`${copy.Noun} renamed`);
    setRenameTarget(null);
    void invalidateWorkspaces();
  };

  const handleStatus = async (id: string, status: ClientStatus) => {
    const prev = queryClient.getQueryData<Workspace[]>(WORKSPACES_QUERY_KEY);
    queryClient.setQueryData<Workspace[]>(WORKSPACES_QUERY_KEY, (ws) =>
      (ws ?? []).map((w) => (w.id === id ? { ...w, clientStatus: status } : w)),
    );
    const { data, error } = await supabase
      .from("workspaces")
      .update({ client_status: status })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      queryClient.setQueryData(WORKSPACES_QUERY_KEY, prev);
      toast.error("Couldn't update status");
      return;
    }
    toast.success(status === "paused" ? "Paused" : "Resumed");
  };

  // Website pictures are measured on the server first: a site that refuses
  // robots is photographed as "Access denied", and its logo looks better.
  const shotsQuery = useQuery({
    queryKey: ["account", "workspace-site-shots", workspaces.length],
    queryFn: ({ signal }) => getWorkspaceSiteShots({ signal }),
    enabled: finished.length > 0,
    staleTime: 3_600_000,
    retry: 1,
    // New sites take the picture service a moment; stop asking after a few tries.
    refetchInterval: (q) =>
      q.state.data?.pending.length && q.state.dataUpdateCount < 4 ? 20_000 : false,
  });
  const shots = useMemo(() => new Set(shotsQuery.data?.ready ?? []), [shotsQuery.data]);

  if (sessionError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background p-6">
        <ErrorState
          title="Couldn't verify your sign-in"
          description="Please try again."
          detail={sessionError}
          onRetry={() => {
            setSessionError(null);
            setSessionReady(false);
            setSessionAttempt((current) => current + 1);
          }}
        />
      </div>
    );
  }

  const busy = loading || Boolean(landing);
  const firstName = userName ? userName.split(" ")[0] : undefined;
  const addBar = (
    <PasteLinkBar
      existing={workspaces}
      initialUrl={pendingAddUrl}
      onCreated={afterCreate}
      onManage={finished.length ? showBrandList : undefined}
    />
  );

  return (
    <ProjectsFrame
      top={
        <>
          {sessionReady && <PlanPill />}
          <AgencyHqPill
            waiting={workspaces.reduce(
              (n, w) => n + w.pendingApprovals + w.draftCount + w.failedCount,
              0,
            )}
          />
          <AccountMenu
            email={userEmail}
            name={userName}
            avatarUrl={userAvatar}
            onSignOut={signOut}
          />
        </>
      }
      hero={
        <BrandsHero
          still={reduce}
          title={
            busy
              ? `Loading your ${copy.nounPlural}…`
              : finished.length || workspaceListFailed
                ? copy.returningHeadline(firstName)
                : copy.firstHeadline(firstName)
          }
        >
          {!workspaceListFailed && addBar}
        </BrandsHero>
      }
    >
      {sessionReady && <BillingPanel />}

      {!busy && unfinished.length > 0 && (
        <UnfinishedSetups items={unfinished} onContinue={openProject} onDiscard={setDeleteTarget} />
      )}
      {busy ? (
        <BrandsLoading />
      ) : workspaceListFailed ? (
        <ErrorState
          title={`Couldn't load your ${copy.nounPlural}`}
          description="Try again before adding another one."
          detail={workspacesQuery.error instanceof Error ? workspacesQuery.error.message : null}
          onRetry={() => void workspacesQuery.refetch()}
        />
      ) : finished.length > 0 ? (
        <BrandsView
          brands={finished}
          lastOpened={lastOpened}
          shots={shots}
          nouns={copy.nounPlural}
          searchLabel={copy.searchPlaceholder}
          actionsFor={(w) => ({
            onOpen: () => openProject(w),
            onRename: () => setRenameTarget(w),
            onDelete: w.isOwner ? () => setDeleteTarget(w) : undefined,
            onStatusChange: (status) => void handleStatus(w.id, status),
          })}
        />
      ) : null}

      <RenameDialog
        workspace={renameTarget}
        onClose={() => setRenameTarget(null)}
        onSave={handleRename}
      />
      {/* Delete confirmation — typed CONFIRM, server-side, owner only */}
      <DeleteWorkspaceDialog
        workspace={deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onDeleted={(id) => {
          if (lastOpened === id) setLastOpened(null);
        }}
      />
    </ProjectsFrame>
  );
}

/** The page around the brands: Mox's landscape on top, then a plain white page. */
export function ProjectsFrame({
  top,
  hero,
  children,
}: {
  top?: React.ReactNode;
  hero: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AppFrame plain>
      <div
        className="group/projects relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden text-foreground"
        // The bar is clear over the sky and turns white once the page moves.
        onScroll={(e) =>
          e.currentTarget.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 8)
        }
      >
        <header className="sticky top-0 z-30 border-b border-transparent transition-colors duration-200 group-data-[scrolled]/projects:border-[var(--ds-card-border)] group-data-[scrolled]/projects:bg-[var(--ds-frame-bg)] dark:bg-[var(--ds-frame-bg)]">
          <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              to={ALL_WORKSPACES}
              aria-label="Mellox home"
              className="flex h-9 shrink-0 items-center"
            >
              <Logo height={30} />
            </Link>
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">{top}</div>
          </div>
        </header>
        {hero}
        <main className="relative mx-auto w-full max-w-[1280px] px-4 sm:px-6">{children}</main>
        <BrandsFoot />
      </div>
    </AppFrame>
  );
}

function BrandsLoading() {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-5 md:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="mx-skel aspect-[16/11] rounded-[20px]"
          style={{ ["--mx-skel-delay" as string]: `${i * 0.12}s` }}
        />
      ))}
    </div>
  );
}

/** The person's own plan, from the same read as the rest of billing. */
function PlanPill() {
  const { data } = useEntitlements();
  const native = useNativeApp(); // the phone app sells nothing (ADR-0054)
  if (!data) return null;
  const wallet = walletView(data);
  if (wallet.free) return null;
  const room = data.isOwner ? brandRoom(data) : null;
  return (
    <PlanPillView
      plan={PLANS[wallet.plan].label}
      brands={room}
      credits={wallet.shown}
      low={wallet.tone !== "ok"}
      onManage={() => emitAppEvent("open:usage")}
      onUpgrade={
        native || !(wallet.canUpgrade || room?.full)
          ? undefined
          : () =>
              room?.full ? openBrandUpgrade(room.used, room.max) : emitAppEvent("open:upgrade")
      }
    />
  );
}

/**
 * The way into Command Center: a quiet pill with a count of what is waiting
 * across every brand. The page's green button belongs to adding a brand.
 */
function AgencyHqPill({ waiting }: { waiting: number }) {
  // Command Center is an Agency plan feature: keep it visible, locked below it.
  return (
    <FeatureGate feature="command_center">
      <AgencyHqLink waiting={waiting} />
    </FeatureGate>
  );
}

export function AgencyHqLink({ waiting }: { waiting: number }) {
  return (
    <Link
      to="/agency"
      aria-label={`Open Command Center${waiting ? ` — ${waiting} waiting across your clients` : ""}`}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--ds-card-bg)] px-3 text-[13px] font-semibold ring-1 ring-inset ring-[var(--ds-card-border)] transition hover:bg-[var(--ds-well-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:px-4"
    >
      <LayoutDashboard className="size-4" strokeWidth={2} />
      <span className="hidden sm:inline">Command Center</span>
      {waiting > 0 && (
        <span className="hidden rounded-full bg-foreground px-1.5 py-0.5 text-[11px] sm:inline font-bold leading-none tabular-nums text-background">
          {waiting > 99 ? "99+" : waiting}
        </span>
      )}
    </Link>
  );
}

function Avatar({
  name,
  email,
  avatarUrl,
  size = 36,
}: {
  name?: string;
  email?: string;
  avatarUrl?: string;
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  const initial = (name || email || "U").trim().charAt(0).toUpperCase();
  const palette = ["#1a73e8", "#d93025", "#188038", "#e8710a", "#9334e6", "#1e8e8e"];
  const color = palette[(name || email || "U").charCodeAt(0) % palette.length];
  if (avatarUrl && !broken) {
    return (
      <img
        src={avatarUrl}
        alt={name || email || "Account"}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        style={{ width: size, height: size }}
        className="rounded-full object-cover ring-1 ring-border/60"
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
      className="grid place-items-center rounded-full font-semibold text-white ring-1 ring-border/60"
      aria-hidden
    >
      {initial}
    </div>
  );
}

function AccountMenu({
  email,
  name,
  avatarUrl,
  onSignOut,
}: {
  email: string;
  name: string;
  avatarUrl: string;
  onSignOut: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <DeleteAccount open={deleting} onOpenChange={setDeleting} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`Account — ${name || email}`}
            className="group relative grid h-9 w-9 place-items-center rounded-full outline-none transition hover:ring-2 hover:ring-brand-green/40 focus-visible:ring-2 focus-visible:ring-brand-green/60"
          >
            <Avatar name={name} email={email} avatarUrl={avatarUrl} size={32} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={10}
          className="w-[300px] rounded-2xl p-0 overflow-hidden"
        >
          <div className="flex flex-col items-center gap-2 px-4 pt-5 pb-4 text-center">
            <Avatar name={name} email={email} avatarUrl={avatarUrl} size={64} />
            <div className="mt-1 text-[14px] font-semibold leading-tight text-foreground">
              Hi, {(name || email.split("@")[0] || "there").split(" ")[0]}!
            </div>
            <div className="text-[12px] text-muted-foreground truncate max-w-full">{email}</div>
          </div>
          <DropdownMenuSeparator className="m-0" />
          <div className="p-1.5">
            <DropdownMenuItem
              className="gap-2.5 rounded-lg py-2 text-[13px]"
              onSelect={() => emitAppEvent("open:usage")}
            >
              Plan & billing
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2.5 rounded-lg py-2 text-[13px]"
              onSelect={() => {
                window.location.href = "mailto:support@mellox.ai?subject=Mellox%20AI%20support";
              }}
            >
              <HelpCircle className="h-4 w-4 text-muted-foreground" /> Help & support
            </DropdownMenuItem>
          </div>
          <DropdownMenuSeparator className="m-0" />
          <div className="p-1.5">
            <DropdownMenuItem
              className="gap-2.5 rounded-lg py-2 text-[13px] text-red-600 dark:text-red-400 focus:text-red-600"
              onSelect={onSignOut}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2.5 rounded-lg py-2 text-[13px] text-muted-foreground"
              // After the menu has closed: two layers closing at once fight over focus.
              onSelect={() => window.setTimeout(() => setDeleting(true), 0)}
            >
              Delete my account
            </DropdownMenuItem>
          </div>
          <div className="px-4 py-2.5 text-center text-[10.5px] text-muted-foreground/80 border-t border-border/50">
            <a href="/privacy" target="_blank" rel="noreferrer" className="hover:underline">
              Privacy
            </a>
            {" · "}
            <a href="/terms" target="_blank" rel="noreferrer" className="hover:underline">
              Terms
            </a>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

/** The owner's own brands, newest first, as the upgrade card names them. */
function ownedBrandNames(existing: Workspace[]): string[] {
  return existing
    .filter((w) => w.isOwner && !w.duplicateOf)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((w) => w.domain || w.name);
}

/**
 * Is the owner's plan full? From the plan as soon as it loads, or from the
 * server's answer to a create. Deleting a brand frees its place: the plan
 * refreshes and the card goes away.
 */
function useBrandsFull() {
  const { data } = useEntitlements();
  const room = brandRoom(data);
  const [refused, setRefused] = useState(false);
  const roomFull = room?.full;
  useEffect(() => {
    if (roomFull === false) setRefused(false);
  }, [roomFull]);
  return { full: Boolean(roomFull) || refused, refuse: () => setRefused(true) };
}

/** A failed create: a full plan (card), another plan block (toast with a button), or an error. */
function handleCreateError(error: unknown, onFull: () => void, fallback: string) {
  if (isBrandLimitError(error)) {
    emitAppEvent("billing:changed");
    onFull();
    return;
  }
  if (error instanceof ServerFnError && error.status === 402) {
    if (error.billing) emitAppEvent("billing:blocked", error.billing as never);
    return;
  }
  toast.error(error instanceof Error ? error.message : fallback);
}

function openBrandUpgrade(used?: number, max?: number) {
  emitAppEvent("open:upgrade", { code: "limit_reached", limit: "brands", used, max });
}

export function PasteLinkBar({
  existing,
  initialUrl,
  onCreated,
  onManage,
}: {
  existing: Workspace[];
  initialUrl?: string | null;
  onCreated: (result: CreateWorkspaceOutcome, opts?: { manual?: boolean }) => void;
  onManage?: () => void;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  useEffect(() => {
    if (initialUrl) setUrl(initialUrl);
  }, [initialUrl]);
  const { create, pending: saving } = useCreateWorkspace();
  const brands = useBrandsFull();

  const isValid = useMemo(() => {
    const v = url.trim();
    if (!v) return false;
    return /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/.*)?$/i.test(v);
  }, [url]);

  // Same brand already here? Say so before submitting.
  const already = useMemo(() => {
    const domain = normalizeDomain(url);
    return domain ? (existing.find((w) => w.domain === domain && !w.duplicateOf) ?? null) : null;
  }, [url, existing]);

  // A new site on a full plan: the button opens the upgrade instead of failing.
  // The same site as an existing brand still just opens it.
  const blocked = isValid && !already && brands.full;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || saving) return;
    if (blocked) {
      openBrandUpgrade();
      return;
    }
    const normalizedUrl = toWebsiteUrl(url);
    if (!normalizedUrl) return;
    const host = normalizeDomain(normalizedUrl) ?? "";
    const derivedName = host.split(".")[0]
      ? host
          .split(".")[0]
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : "New project";

    try {
      const result = await create({ name: derivedName, websiteUrl: normalizedUrl });
      if (result.created) toast.success("Project created — let's set it up");
      onCreated(result);
    } catch (error) {
      handleCreateError(error, brands.refuse, "Couldn't create project");
    }
  };

  // No website: create the brand without one and go straight to the brand kit,
  // so nothing is scanned. The kit's brand name replaces this placeholder.
  const startManual = async () => {
    if (saving) return;
    // An untouched "No website" draft is reopened, never doubled.
    const draft = blankDraft(existing);
    if (draft) {
      onCreated(
        { id: draft.id, created: true, resumed: true, domain: null, name: draft.name },
        { manual: true },
      );
      return;
    }
    if (brands.full) {
      openBrandUpgrade();
      return;
    }
    try {
      const result = await create({ name: "New brand", websiteUrl: null });
      onCreated(result, { manual: true });
    } catch (error) {
      handleCreateError(error, brands.refuse, "Couldn't create project");
    }
  };

  const inputRef = useRef<HTMLInputElement>(null);
  const label = already ? "Open" : blocked ? "Upgrade" : "Get started";

  return (
    <div className="relative">
      {/* Same bar as the public site's hero (HeroStart). */}
      <form
        data-no-rhythm
        onSubmit={(e) => {
          // The button stays green like the website's, so an empty press asks for the link.
          if (!isValid) inputRef.current?.focus();
          void submit(e);
        }}
        data-brand-form
        className="flex h-16 items-center gap-2 rounded-full bg-white p-[7px] shadow-[0_18px_44px_-18px_rgb(13_17_20/0.35)] transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_rgb(255_255_255/0.85),0_18px_44px_-18px_rgb(13_17_20/0.35)]"
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter your brand website"
          aria-label="Your website"
          className="!mt-0 h-full min-w-0 flex-1 text-ellipsis !border-0 !bg-transparent pl-4 text-[15px] text-[#0d1114] !shadow-none !outline-none placeholder:text-[rgb(13_17_20/0.45)]"
        />
        <button
          type="submit"
          disabled={saving}
          aria-label={already ? `Open ${already.domain}` : blocked ? "Upgrade now" : "Get started"}
          className="mx-cta mx-cta-compact !mt-0 shrink-0"
        >
          <span className="hidden sm:inline">{label}</span>
          <span className="mx-chip">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : blocked ? (
              <Crown className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <ArrowRight strokeWidth={2.4} />
            )}
          </span>
        </button>
      </form>
      {!url.trim() && (
        <button
          type="button"
          onClick={() => void startManual()}
          disabled={saving}
          data-testid="no-website"
          title="Set up your brand by hand, no scan"
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-medium text-[#16191b] transition hover:bg-white disabled:opacity-60"
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
          No website? Set up by hand
        </button>
      )}
      <AnimatePresence initial={false}>
        {blocked && (
          <motion.div
            key="brand-limit"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-3"
          >
            <BrandLimitCard
              usedBy={ownedBrandNames(existing)}
              wanted={normalizeDomain(url)}
              onManage={onManage}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {already && (
        <p className="mt-2 text-center text-[12px] text-muted-foreground" role="status">
          You already have a workspace for <span className="font-medium">{already.domain}</span>
          {" — continuing opens it."}
        </p>
      )}
    </div>
  );
}

function RenameDialog({
  workspace,
  onClose,
  onSave,
}: {
  workspace: Workspace | null;
  onClose: () => void;
  onSave: (id: string, name: string) => void;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    if (workspace) setName(workspace.name ?? "");
  }, [workspace]);

  return (
    <Dialog open={!!workspace} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename project</DialogTitle>
          <DialogDescription>Give this workspace a clearer name.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!workspace || !name.trim()) return;
            onSave(workspace.id, name);
          }}
          className="space-y-3 pt-1"
        >
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          <DialogFooter className="pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()} className="btn-aura">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Setups that were started but never finished. They are not brands yet, so
 * they sit in their own quiet row: carry on, or let it go (owner, typed
 * confirmation, same delete as a brand).
 */
export function UnfinishedSetups({
  items,
  onContinue,
  onDiscard,
}: {
  items: Workspace[];
  onContinue: (w: Workspace) => void;
  onDiscard: (w: Workspace) => void;
}) {
  return (
    <div role="region" aria-label="Unfinished setups" className="mb-9">
      <div data-unfinished className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[13px] text-muted-foreground">Not finished yet</span>
        {items.map((w) => {
          const label = w.name.trim() === BLANK_DRAFT_NAME ? "Brand without a website" : w.name;
          return (
            <div
              key={w.id}
              className="ds-enter flex h-10 items-center rounded-full bg-[var(--ds-well-bg)] px-1"
            >
              <button
                type="button"
                onClick={() => onContinue(w)}
                className="inline-flex h-8 min-w-0 items-center gap-2 rounded-full px-3 text-[13px] font-medium transition hover:bg-[var(--ds-well-bg-hover)]"
              >
                <span className="max-w-[180px] truncate">{label}</span>
                <span className="text-muted-foreground">Continue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {w.isOwner && (
                <button
                  type="button"
                  onClick={() => onDiscard(w)}
                  aria-label={`Discard ${label}`}
                  title="Discard"
                  className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ProjectsPage;
