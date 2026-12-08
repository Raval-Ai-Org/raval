"use client";

import { addAppEventListener, removeAppEventListener, type AppEvent } from "@/lib/app-events";
import { useEffect, useState } from "react";
import { AppModalShell } from "@/components/app/AppModalShell";
import { toast } from "@/lib/toast";
import { Settings2 } from "@/components/ui/gemini-icons";
import {
  Bot,
  Brain,
  Globe,
  Monitor,
  Moon,
  Plug,
  SlidersHorizontal,
  Sun,
  Users,
  Wand,
} from "@/components/icons";
import { AgentsPanel } from "@/components/app/agents/AgentsPanel";
import { MemoryPanel } from "@/components/app/memory/MemoryPanel";
import { useMemoryAvailable } from "@/components/app/memory/use-memory";
import { useTheme } from "@/hooks/use-theme";
import { useBrandDna } from "@/hooks/use-brand-dna";
import { LanguageGrid } from "@/components/onboarding/LanguageStep";
import { contentLanguageOf, withLanguage } from "@/lib/brand-look/languages";
import { tidyLook } from "@/lib/inspo/look";
import { MainMarket } from "@/components/app/MainMarket";
import { cn } from "@/lib/utils";
import {
  GroupLabel,
  SurfaceLayout,
  SurfacePage,
  type SurfaceNavItem,
} from "@/components/app/surface/SurfaceLayout";
import { SocialAccountsSection } from "@/components/app/SocialAccountsSection";
import { ConnectorsGallery } from "@/components/app/connectors/ConnectorsGallery";
import { McpConnector } from "@/components/app/connectors/McpConnector";

type SettingsSection =
  "accounts" | "connectors" | "assistants" | "agents" | "memory" | "language" | "preferences";

type SettingsTarget = { section: SettingsSection; connector: string | null };

/** Older names land in Connectors: "analytics" on Google, "website" and "connections" on the list. */
function targetFor(value: string | null | undefined): SettingsTarget | null {
  if (value === "analytics") return { section: "connectors", connector: "google" };
  if (value === "website" || value === "connections" || value === "connectors")
    return { section: "connectors", connector: null };
  return value === "accounts" ||
    value === "assistants" ||
    value === "agents" ||
    value === "memory" ||
    value === "language" ||
    value === "preferences"
    ? { section: value, connector: null }
    : null;
}

type Props = {
  workspaceId: string | null;
};

/** Settings for the open workspace. Renaming and deleting a workspace live on /projects. */
export function WorkspaceDialogs({ workspaceId }: Props) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("accounts");
  const [connector, setConnector] = useState<string | null>(null);

  useEffect(() => {
    const openSettings = (e: AppEvent<"open:settings">) => {
      const target = targetFor(e.detail?.section) ?? { section: "accounts", connector: null };
      setSettingsSection(target.section);
      setConnector(e.detail?.connector ?? target.connector);
      setSettingsOpen(true);
    };
    addAppEventListener("open:settings", openSettings);
    // Deep link: /app?settings=connections (the GitHub install returns here).
    const url = new URL(window.location.href);
    const target = targetFor(url.searchParams.get("settings"));
    if (target) {
      setSettingsSection(target.section);
      setConnector(target.connector);
      setSettingsOpen(true);
      url.searchParams.delete("settings");
      url.searchParams.delete("github");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
    return () => {
      removeAppEventListener("open:settings", openSettings);
    };
  }, []);

  return (
    <SettingsDialog
      open={settingsOpen}
      onOpenChange={setSettingsOpen}
      workspaceId={workspaceId}
      section={settingsSection}
      connector={connector}
      onSectionChange={(next) => {
        setConnector(null);
        setSettingsSection(next);
      }}
    />
  );
}

const SETTINGS_NAV: SurfaceNavItem<SettingsSection>[] = [
  { id: "accounts", label: "Social accounts", icon: Users },
  { id: "connectors", label: "Connectors", icon: Plug },
  { id: "assistants", label: "AI assistants", icon: Bot },
  { id: "agents", label: "Agents", icon: Wand },
  { id: "memory", label: "Memory", icon: Brain },
  { id: "language", label: "Language", icon: Globe },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
];

/** The brand's content language, kept on the look (the app stays in English). */
function ContentLanguage({ workspaceId }: { workspaceId: string }) {
  const { dna, save } = useBrandDna(workspaceId);
  const value = contentLanguageOf(dna.look);
  return (
    <LanguageGrid
      value={value}
      listClassName="max-h-[52dvh]"
      onChange={(language) => {
        if (language === value) return;
        save({ look: tidyLook(withLanguage(dna.look ?? {}, language)) });
        toast.success(`Mox will write in ${language}.`);
      }}
    />
  );
}

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

function SettingsDialog({
  open,
  onOpenChange,
  workspaceId,
  section,
  connector,
  onSectionChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  workspaceId: string | null;
  section: SettingsSection;
  connector: string | null;
  onSectionChange: (s: SettingsSection) => void;
}) {
  const { preference, setPreference } = useTheme();
  // The flag can switch Memory off; then its section isn't listed at all.
  const memoryAvailable = useMemoryAvailable(open ? workspaceId : null);
  const nav = memoryAvailable ? SETTINGS_NAV : SETTINGS_NAV.filter((item) => item.id !== "memory");

  const noWorkspace = (
    <p className="text-[13px] text-muted-foreground">Open a workspace to manage connections.</p>
  );

  return (
    <AppModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      Icon={Settings2}
      title="Settings"
      srDescription="Social accounts, connectors, AI assistants and preferences"
      bodyClassName="overflow-hidden"
    >
      <SurfaceLayout label="Settings" items={nav} value={section} onChange={onSectionChange}>
        <div key={section} className="animate-in fade-in duration-300">
          {section === "accounts" && (
            <SurfacePage title="Social accounts" width="narrow">
              {workspaceId ? <SocialAccountsSection variant="channels" /> : noWorkspace}
            </SurfacePage>
          )}
          {section === "connectors" && (
            <SurfacePage title="Connectors" width="narrow">
              {workspaceId ? (
                <ConnectorsGallery workspaceId={workspaceId} initial={connector} />
              ) : (
                noWorkspace
              )}
            </SurfacePage>
          )}
          {section === "assistants" && (
            <SurfacePage title="AI assistants" width="narrow">
              {workspaceId ? <McpConnector workspaceId={workspaceId} /> : noWorkspace}
            </SurfacePage>
          )}
          {section === "agents" && (
            <SurfacePage title="Agents" subtitle="Who does what for this brand" width="narrow">
              {workspaceId ? <AgentsPanel /> : noWorkspace}
            </SurfacePage>
          )}
          {section === "memory" && (
            <SurfacePage
              title="Memory"
              subtitle="What your team told Mellox to remember"
              width="narrow"
            >
              {workspaceId && memoryAvailable ? (
                <MemoryPanel workspaceId={workspaceId} />
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  {workspaceId
                    ? "Memory isn't available for this workspace."
                    : "Open a workspace to see its memory."}
                </p>
              )}
            </SurfacePage>
          )}
          {section === "language" && (
            <SurfacePage title="Language" subtitle="What Mox writes your posts in" width="narrow">
              {workspaceId ? (
                <>
                  <ContentLanguage workspaceId={workspaceId} />
                  <MainMarket workspaceId={workspaceId} />
                </>
              ) : (
                noWorkspace
              )}
            </SurfacePage>
          )}
          {section === "preferences" && (
            <SurfacePage title="Preferences" width="narrow">
              <GroupLabel>Theme</GroupLabel>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
                {THEMES.map((t) => {
                  const selected = preference === t.id;
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPreference(t.id)}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-[20px] border px-3 py-4 text-[13px] font-medium transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        selected
                          ? "border-primary/50 bg-primary/[0.08] text-foreground"
                          : "border-border/50 bg-surface-3 text-muted-foreground hover:text-foreground dark:border-white/[0.06] dark:bg-white/[0.035]",
                      )}
                    >
                      <Icon className={cn("h-5 w-5", selected && "text-primary-ink")} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </SurfacePage>
          )}
        </div>
      </SurfaceLayout>
    </AppModalShell>
  );
}
