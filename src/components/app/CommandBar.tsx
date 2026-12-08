"use client";

import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { chatPath, workspacePath, WORKSPACES_HOME } from "@/lib/workspace/paths";
import { PLACES } from "@/lib/chat/places";
import { addAppEventListener, emitAppEvent, removeAppEventListener } from "@/lib/app-events";
import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@/lib/navigation";
import { Command } from "cmdk";
import {
  LayoutGrid,
  Search,
  FileText,
  Globe,
  Lightbulb,
  Sparkles,
  ArrowRight,
  MessageSquare,
  CheckSquare,
  Zap,
  CornerDownLeft,
  UserCircle2,
} from "@/components/brand/icons";
import { emit } from "@/lib/activity-bus";
import { STUDIO_FORMATS, STUDIO_TYPE_ORDER } from "@/lib/studio/formats";
import { UGC_ENTRY } from "@/lib/studio/ugc-entry";
import { TYPE_ICON } from "@/components/studio/studio-ui";

// Places come from the one list chat's "/" menu uses. Left out: video ads (it
// is under Create below), and places that are paused or behind a switch.
const HIDDEN_PLACES = new Set(["video-ads", "backlinks", "experiments"]);
const GO_PLACES = PLACES.filter((p) => !HIDDEN_PLACES.has(p.id)).map((p) =>
  p.id === "studio" ? { ...p, label: "Create" } : p,
);

const ANALYTICS_TABS = [
  { tab: "website", label: "Analytics · Website", icon: Globe },
  { tab: "search", label: "Analytics · Search", icon: Search },
  { tab: "content", label: "Analytics · Content", icon: FileText },
  { tab: "insights", label: "Analytics · Insights", icon: Lightbulb },
] as const;

const ITEM =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors data-[selected=true]:bg-secondary";

const QUICK_PROMPTS = [
  { label: "Audit my SEO + AEO + GEO visibility", icon: Search },
  { label: "Find Reddit threads I should reply to", icon: MessageSquare },
  { label: "Plan this week's content & social posts", icon: FileText },
] as const;

export function CommandBar() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const navigate = useNavigate();
  const workspaceId = useOptionalWorkspaceId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    addAppEventListener("open:command-bar", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      removeAppEventListener("open:command-bar", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) setValue("");
  }, [open]);

  const onHomeOrChat = useRouterState({
    select: (s) => /\/app(\/chat(\/[^/]+)?)?\/?$/.test(s.location.pathname),
  });

  // Like a sidebar press: whatever window is open steps aside first.
  const leave = () => {
    setOpen(false);
    emitAppEvent("shell:leave");
  };

  const askChat = (prompt: string) => {
    leave();
    if (workspaceId && !onHomeOrChat) navigate({ to: chatPath(workspaceId) });
    emitAppEvent("chat:prefill", prompt);
    emitAppEvent("chat:focus");
    emit({ kind: "nav", title: "Asked Mellox AI" });
  };

  const go = (to: string, label: string) => {
    leave();
    navigate({ to });
    emit({ kind: "nav", title: `Opened ${label}` });
  };

  const openPlace = (place: (typeof GO_PLACES)[number]) => {
    leave();
    emitAppEvent(place.event, place.detail as never);
    emit({ kind: "nav", title: `Opened ${place.label}` });
  };

  if (!open) return null;
  const trimmed = value.trim();

  return (
    <div
      className="ds-scrim fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12dvh]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        className="ds-pop w-full max-w-xl overflow-hidden border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Menu" className="flex flex-col" shouldFilter={true}>
          <div className="flex items-center gap-2 border-b border-border bg-gradient-to-b from-card to-popover px-3.5">
            <Sparkles className="h-4 w-4 text-aura" />
            <Command.Input
              autoFocus
              value={value}
              onValueChange={setValue}
              placeholder="Ask Mellox AI or find a place…"
              className="flex h-12 w-full min-w-0 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden sm:inline rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-[min(60dvh,32rem)] overflow-y-auto p-1.5 scrollbar-thin">
            {/* Always-on "Ask Mellox AI" — appears at top whenever user has typed */}
            {trimmed.length > 0 && (
              <Command.Item
                value={`ask ${trimmed}`}
                forceMount
                onSelect={() => askChat(trimmed)}
                className="mb-1 flex cursor-pointer items-center gap-2.5 rounded-lg border border-primary-border bg-primary/5 px-2.5 py-2.5 text-sm data-[selected=true]:bg-primary-surface"
              >
                <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-primary-foreground">
                  <Zap className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-primary-ink">
                    Ask Mellox AI
                  </span>
                  <span className="block truncate text-[13px] font-medium text-foreground">
                    {trimmed}
                  </span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <CornerDownLeft className="h-3 w-3" /> send to chat
                </span>
              </Command.Item>
            )}

            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
              No matches. Press{" "}
              <kbd className="rounded border border-border bg-background px-1 py-0.5 text-[10px]">
                ↵
              </kbd>{" "}
              to send "{trimmed}" to chat.
            </Command.Empty>

            {trimmed.length === 0 && (
              <Command.Group
                heading="Suggested prompts"
                className="px-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {QUICK_PROMPTS.map((p) => (
                  <Command.Item
                    key={p.label}
                    value={`ask ${p.label}`}
                    onSelect={() => askChat(p.label)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground data-[selected=true]:bg-secondary"
                  >
                    <p.icon className="h-4 w-4 text-aura" />
                    <span className="flex-1">{p.label}</span>
                    <span className="text-[10px] text-muted-foreground">chat</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading="Go to"
              className="px-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {[
                { label: "Home", icon: LayoutGrid, to: workspaceId && workspacePath(workspaceId) },
                { label: "Chat", icon: MessageSquare, to: workspaceId && chatPath(workspaceId) },
              ].map((r) => (
                <Command.Item
                  key={r.label}
                  value={`go ${r.label}`}
                  onSelect={() => go(r.to || WORKSPACES_HOME, r.label)}
                  className={ITEM}
                >
                  <r.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1">{r.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Command.Item>
              ))}
              {GO_PLACES.map((p) => (
                <Command.Item
                  key={p.id}
                  value={`go ${p.label}`}
                  keywords={[...p.keywords, p.hint]}
                  onSelect={() => openPlace(p)}
                  className={ITEM}
                >
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <span className="shrink-0">{p.label}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                    {p.hint}
                  </span>
                </Command.Item>
              ))}
              {ANALYTICS_TABS.map((t) => (
                <Command.Item
                  key={t.tab}
                  value={`go ${t.label}`}
                  onSelect={() => {
                    leave();
                    emitAppEvent("open:analytics", { tab: t.tab });
                    emit({ kind: "nav", title: `Opened ${t.label}` });
                  }}
                  className={ITEM}
                >
                  <t.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1">{t.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Command.Item>
              ))}
              <Command.Item
                value="go Tasks & alerts"
                onSelect={() => {
                  setOpen(false);
                  emitAppEvent("open:tasks");
                }}
                className={ITEM}
              >
                <CheckSquare className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">Tasks & alerts</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Studio · create"
              className="px-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {STUDIO_TYPE_ORDER.map((id) => {
                const t = STUDIO_FORMATS[id];
                const Icon = TYPE_ICON[id];
                return (
                  <Command.Item
                    key={id}
                    value={`create ${t.label} ${t.description}`}
                    onSelect={() => {
                      setOpen(false);
                      emitAppEvent("open:canvas", { type: id });
                      emit({ kind: "nav", title: `Opened Studio · ${t.label}` });
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm data-[selected=true]:bg-secondary"
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      Create {t.label.toLowerCase()}
                      <span className="ml-1.5 text-xs text-muted-foreground">{t.description}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Command.Item>
                );
              })}
              <Command.Item
                value={`create ugc ${UGC_ENTRY.label} ${UGC_ENTRY.description}`}
                onSelect={() => {
                  setOpen(false);
                  emitAppEvent("open:ugc-studio");
                  emit({ kind: "nav", title: "Opened Studio · Creator video ad" });
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm data-[selected=true]:bg-secondary"
              >
                <UserCircle2 className="h-4 w-4 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">
                  Create {UGC_ENTRY.noun.toLowerCase()}
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    {UGC_ENTRY.description}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Command.Item>
            </Command.Group>
          </Command.List>
          <div className="flex items-center justify-between border-t border-border bg-card/50 px-3 py-2 text-[11px] text-muted-foreground max-sm:hidden">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-aura" /> Mellox AI · Universal command
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-background px-1 py-0.5">↑↓</kbd> nav
              <kbd className="ml-1 rounded border border-border bg-background px-1 py-0.5">
                ↵
              </kbd>{" "}
              run
              <kbd className="ml-1 rounded border border-border bg-background px-1 py-0.5">
                {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"}
              </kbd>{" "}
              close
            </span>
          </div>
        </Command>
      </div>
    </div>
  );
}
