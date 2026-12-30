"use client";

// Development-only visual check for Mellox 2.0's frame, sidebar and Home
// (`/home-lab`), with sample data and no sign-in. `?scene=done` shows a brand
// that finished Start here; `results-none` one with nothing connected; `?scene=waiting` shows posts waiting.

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { AppCanvas, AppFrame } from "@/components/app/shell/AppFrame";
import { PhoneBarButton, PhoneBrandButton } from "@/components/app/shell/PhoneTopBar";
import { PhoneMenuShare } from "@/components/app/shell/PhoneMenuShare";
import { PhoneHome } from "./PhoneHome";
import { usePhoneStyle } from "@/lib/mobile/native";
import { SidebarNav } from "@/components/app/shell/SidebarNav";
import { StudioDrawer } from "@/components/app/shell/StudioDrawer";
import { StudioRail } from "@/components/app/StudioRail";
import { MoxGaugeView } from "@/components/app/shell/MoxGauge";
import { Logo } from "@/components/brand/Logo";
import { MoxFace } from "@/components/brand/mox/MoxFace";
import { ChevronDown, Globe, PanelRightOpen, Share2, Image, ListChecks } from "@/components/icons";
import { AppModalShell } from "@/components/app/AppModalShell";
import { LanguageGrid } from "@/components/onboarding/LanguageStep";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { LoadingIndicator } from "@/components/ui/loading-indicator";
import { toast } from "@/lib/toast";
import { cr } from "@/lib/billing/catalog";
import { startHere } from "@/lib/home/start-here";
import { EMPTY_PULSE, type WorkspacePulse } from "@/lib/pulse/pulse";
import { IdeaSwipeDeck } from "@/components/studio/IdeaSwipeDeck";
import { IdeaVisual } from "@/components/studio/IdeaVisual";
import { IDEA_LAYOUTS, starterIdeas } from "@/lib/studio/idea-visuals";
import type { StudioIdea } from "@/lib/studio/ideas";
import { MAX_IDEA_CARDS } from "@/lib/home/command-center";
import { BrandPicturesValue } from "@/components/studio/BrandPictures";
import { brandPictures } from "@/lib/home/brand-pictures";
import { withoutPosts, type WaitingPost, type WaitingPosts } from "@/lib/approvals/waiting";
import { HomeBento } from "./HomeBento";
import { AutopilotHomeCard } from "@/components/app/autopilot/home/AutopilotHomeCard";
import { planning } from "@/components/app/autopilot/AutopilotLab";
import { InboxChip } from "@/components/app/engage/home/InboxChip";
import { compareMetric } from "@/lib/analytics/compare";
import type { MetricKey } from "@/lib/analytics/metrics";
import type { Kpi, OverviewReport, SeriesPoint } from "@/lib/analytics/types";
import { homeResults, homeSuggestions, homeIdeas } from "@/lib/home/command-center";

/** Sample posts to approve (`?scene=waiting`; `waiting-one` shows a lone one). */
const LAB_WAITING: WaitingPosts = {
  posts: (
    [
      [
        "burger-1",
        "instagram",
        "carousel",
        6,
        "Three winter drinks worth the walk",
        "Cinnamon, orange, or a little of both? Our winter menu is here, and the first cup is the hardest choice you'll make today.",
      ],
      [
        "wagashi-box-1",
        "facebook",
        "image",
        26,
        "Made by hand, every morning",
        "Every box is packed by the same two people who made what is inside it.",
      ],
      [
        null,
        "linkedin",
        "social",
        50,
        "The 2 a.m. roast that changed our house blend",
        "Most roasters will tell you consistency is everything. We agree. Which is why one night last spring we threw out a whole batch and started again. Here is what we changed, and why your flat whites taste the way they do now.",
      ],
    ] as const
  ).map(([file, platform, contentType, hours, title, words], i) => ({
    actionId: `lab-wait-${i}`,
    contentItemId: `lab-post-${i}`,
    title,
    words,
    platform,
    contentType,
    plannedFor: new Date(Date.now() + hours * 3_600_000).toISOString(),
    campaign: null,
    media: file
      ? { url: `/Home/wall/${file}.webp`, kind: "image" as const, count: i ? 1 : 5 }
      : null,
  })),
  total: 3,
  planned: 0,
  canEdit: true,
};

const at = (key: MetricKey, value: number | null, previous: number | null = null): Kpi => ({
  key,
  value,
  comparison: compareMetric(key, value, previous, { previousCovered: previous !== null }),
});

/** Sample results: `results-none` is a brand with nothing connected. */
function labReport(connected: boolean): OverviewReport {
  const days = (top: number): SeriesPoint[] =>
    Array.from({ length: 28 }, (_, i) => ({
      date: `2026-12-${i + 1}`,
      previousDate: `2026-11-${i + 1}`,
      value: Math.round(top * (0.4 + i / 50 + Math.sin(i * 1.3) / 6)),
      previous: null,
    }));
  const status = {
    state: connected ? ("ready" as const) : ("not_connected" as const),
    source: null,
    firstDate: null,
    lastDate: null,
    message: null,
  };
  const some = (kpis: Kpi[]) => (connected ? kpis : []);
  return {
    mellox: {
      source: "mellox",
      window: null as never,
      kpis: some([at("mellox.published", 14, 9)]),
    },
    website: {
      status,
      window: null,
      kpis: some([at("ga4.sessions", 3480, 3120)]),
      series: connected ? days(150) : [],
    },
    search: {
      status,
      window: null,
      kpis: some([at("gsc.clicks", 612, 640)]),
      series: connected ? days(28) : [],
    },
    aiVisibility: {} as never,
    social: {
      status: {
        state: connected ? "ready" : "no_accounts",
        accounts: connected ? 2 : 0,
        reconnect: 0,
        lastSyncedAt: null,
      },
      window: null,
      kpis: some([at("social.views", 48200, 38900), at("social.engagement", 1930, 1710)]),
      series: connected ? days(2100) : [],
      byPlatform: [],
      topPosts: [],
    },
  };
}
import { ChatComposer, CHAT_MODELS } from "@/components/app/chat/ChatComposer";
import { StartHereList } from "./StartHere";
import {
  GeneratingPanelView,
  GeneratingPill,
  type GeneratingRow,
} from "@/components/studio/GeneratingPanel";
import { PhoneStudioButtonView, StudioButtonView } from "@/components/studio/StudioButton";
import {
  AnimateFlowView,
  EMPTY_ANIMATE_DRAFT,
  type AnimateDraft,
  type AnimatePicture,
} from "@/components/studio/AnimateFlow";
import { StreakChipView } from "@/components/app/shell/Momentum";
import { localDay, momentum } from "@/lib/home/momentum";
import { animateStyles } from "@/lib/studio/repurpose";
import { CreateLauncher } from "@/components/studio/CreateLauncher";
import type { BrainCard, BrainOverview } from "@/lib/brain/brain";
import { comingUp as labComingUp } from "@/lib/studio/moments";

/** A Growth wallet (500 credits a month) with this much left. */
const labWallet = (left: number) => ({
  credits: cr(left),
  allowance: cr(500),
  shown: left,
  fill: Math.min(1, left / 500),
  tone: left <= 0 ? ("empty" as const) : left <= 100 ? ("low" as const) : ("ok" as const),
});

/** Every state of the credits gauge (`?scene=credits`), and one to spend from. */
function CreditsLab() {
  const [left, setLeft] = useState(310);
  const price = (n: number) => ({ credits: cr(n), label: `${n} credits` });
  return (
    <AppFrame plain>
      <div className="flex flex-1 flex-wrap content-center justify-center gap-x-4 gap-y-8 p-6">
        {[
          { name: "Full", left: 480 },
          { name: "More than a month", left: 12400, preview: price(1240) },
          { name: "Normal", left: 310 },
          { name: "Low", left: 42 },
          { name: "Empty", left: 0 },
          { name: "About to spend", left: 310, preview: price(48) },
          { name: "Not enough", left: 12, preview: price(48) },
        ].map((s) => (
          <figure key={s.name} data-state={s.name} className="w-[176px] text-center">
            <MoxGaugeView wallet={labWallet(s.left)} preview={s.preview} />
            <figcaption className="mt-3 text-xs text-muted-foreground">{s.name}</figcaption>
          </figure>
        ))}
        <figure data-state="Live" className="w-[176px] text-center">
          <MoxGaugeView wallet={labWallet(left)} />
          <div className="mt-3 flex justify-center gap-2 text-xs font-semibold">
            <button type="button" onClick={() => setLeft((n) => Math.max(0, n - 48))}>
              Spend 48
            </button>
            <button type="button" onClick={() => setLeft(500)}>
              Refill
            </button>
          </div>
        </figure>
        <figure className="grid w-[176px] justify-items-center">
          <MoxGaugeView wallet={labWallet(310)} compact />
          <figcaption className="mt-3 text-xs text-muted-foreground">Closed sidebar</figcaption>
        </figure>
      </div>
    </AppFrame>
  );
}

const labCard = (headline: string, facts: string[], health: number): BrainCard => ({
  ready: true,
  health,
  headline,
  updatedAt: null,
  enabled: true,
  facts,
});

/** Sample Brain overview: real-looking lines on Home's brain tiles. */
function labBrain(done: boolean): BrainOverview {
  const hour = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  return {
    brains: {
      brand: labCard(
        "Warm, plain-spoken coffee for busy mornings",
        ["3 products", "Look set"],
        done ? 90 : 62,
      ),
      audience: labCard("Remote workers who brew at home", ["4 groups"], done ? 80 : 0),
      competitors: labCard("Bluebird posted a new cold brew", ["5 tracked"], 70),
      market: labCard("Oat milk prices are falling", ["12 sources"], 55),
    },
    strategy: done
      ? {
          status: "confirmed",
          stale: false,
          updatedAt: hour(48),
          pillars: [
            { title: "Behind the roast", share: 40 },
            { title: "Morning rituals", share: 35 },
            { title: "Offers", share: 25 },
          ],
          headline: "Own the slow morning",
        }
      : { status: "draft", stale: false, updatedAt: null, pillars: [], headline: "" },
    updates: [
      {
        id: "u1",
        brain: "competitors",
        title: "Bluebird started a 2-for-1 on cold brew",
        at: hour(3),
      },
      {
        id: "u2",
        brain: "market",
        title: "Specialty coffee searches up before winter",
        at: hour(20),
      },
      {
        id: "u3",
        brain: "audience",
        title: "New group: students who study in cafés",
        at: hour(70),
      },
    ],
    needs: done
      ? []
      : [
          { id: "audience", brain: "audience", label: "Build audience groups", cta: "Build" },
          { id: "strategy", brain: "strategy", label: "Confirm your strategy", cta: "Open" },
        ],
    generatedAt: new Date().toISOString(),
  };
}

/** Sample Library pictures: real ones Mellox already ships. */
const LAB_PICTURES: AnimatePicture[] = [
  ["burger-4", "On the move"],
  ["wagashi-sweet-1", "Seasonal sweet"],
  ["sunscreen-5", "Sunscreen for you"],
  ["nail-fit-1", "A set that fits"],
  ["burger-1", "Made for you"],
  ["swim-1", "Pool day"],
  ["wagashi-box-1", "Made by hand"],
].map(([file, words], i) => ({
  assetId: `lab-${i}`,
  url: `/Home/wall/${file}.webp`,
  title: words,
  postId: i % 2 ? null : `post-${i}`,
  type: "image" as const,
}));

function labMomentum(scene?: string) {
  const at = new Date();
  const day = (back: number) =>
    localDay(new Date(at.getFullYear(), at.getMonth(), at.getDate() - back));
  if (scene === "streak")
    return momentum({ days: [1, 2, 3, 4, 5].map(day), total: 31, today: day(0) });
  if (scene === "done") return momentum({ days: [0, 1, 2].map(day), total: 7, today: day(0) });
  return momentum({ days: [], total: 0, today: day(0) });
}

const generatingRows: GeneratingRow[] = [
  {
    id: "a",
    type: "carousel",
    state: "working",
    title: "5 cold brew mistakes",
    step: "Writing the slides",
  },
  {
    id: "b",
    type: "video",
    state: "done",
    title: "Harvest morning in Huila",
  },
  { id: "c", type: "image", state: "done", title: "New single origin is here" },
  { id: "d", type: "ad", state: "failed" },
  {
    id: "task:strategy",
    title: "Marketing strategy",
    state: "done",
    doneLabel: "Ready to review",
  },
];

export function HomeLab({ scene }: { scene?: string }) {
  const phoneStyle = usePhoneStyle();
  const [swiping, setSwiping] = useState(false);
  const [active, setActive] = useState("home");
  const [menu, setMenu] = useState(false);
  const [studio, setStudio] = useState(false);
  const [language, setLanguage] = useState("English");
  const [draft, setDraft] = useState("");
  const done =
    scene === "done" ||
    scene === "streak" ||
    !!scene?.startsWith("results") ||
    !!scene?.startsWith("pictures");
  const m = labMomentum(scene);
  const [animateDraft, setAnimateDraft] = useState<AnimateDraft>({
    ...EMPTY_ANIMATE_DRAFT,
    chosen: scene === "animate-empty" ? null : LAB_PICTURES[1],
    // "animate-motion" shows a picked end frame too.
    end: scene === "animate-motion" ? (LAB_PICTURES[2] ?? null) : null,
    style: animateStyles().find((s) => s.videoKind === "living-picture") ?? null,
  });
  const [labPictures, setLabPictures] = useState<AnimatePicture[]>(LAB_PICTURES);
  const waiting = Boolean(scene?.startsWith("waiting"));
  const [decided, setDecided] = useState<string[]>(
    scene === "waiting-one" ? ["lab-wait-1", "lab-wait-2"] : [],
  );
  const decide = (post: WaitingPost) => setDecided((ids) => [...ids, post.actionId]);
  const approvals = waiting
    ? {
        list: {
          ...withoutPosts(LAB_WAITING, new Set(decided)),
          canEdit: scene !== "waiting-viewer",
        },
        onApprove: decide,
        onSkip: decide,
        onOpen: () => toast("Opens the post"),
        onSeeAll: () => toast("Opens Autopilot"),
      }
    : null;
  const animating = scene === "animate" || scene === "animate-motion" || scene === "animate-empty";
  const start = {
    ...startHere({
      brandHealth: done ? 90 : 62,
      products: done ? 3 : 0,
      hasLook: done,
      hasGoal: done,
    }),
    ready: true,
  };
  const pulse: WorkspacePulse = {
    ...EMPTY_PULSE,
    products: ["Cold brew", "House blend"],
    campaigns: waiting
      ? [{ id: "c1", name: "Winter warmers", phase: "Tease", keyDate: null, waiting: 2 }]
      : [],
    goal: done ? { focus: "sales", label: "Sell more" } : null,
    waiting: waiting ? 3 - decided.length : 0,
    autopilot: { status: waiting ? "running" : null, waiting: 0 },
  };
  const brain = labBrain(done && scene !== "results-none");
  const moments = labComingUp(new Date(), { country: "AE", count: 3, withinDays: 90 });
  const report = labReport(scene !== "results-none");
  const results = scene === "results-loading" ? null : homeResults(report, pulse);
  const suggestions = homeSuggestions({ brain, pulse, report, comingUp: moments });
  if (scene === "faces") {
    const moods = ["happy", "thinking", "wow", "sad", "sleep", "excited", "scanning"] as const;
    return (
      <AppFrame>
        <div className="flex flex-wrap content-center items-center justify-center gap-10 p-10">
          {moods.map((m) => (
            <figure key={m} className="flex flex-col items-center gap-2">
              <MoxFace mood={m} size={180} track />
              <figcaption className="text-sm font-semibold">{m}</figcaption>
            </figure>
          ))}
          <figure className="flex flex-col items-center gap-2">
            <MoxFace mood="happy" visor size={180} />
            <figcaption className="text-sm font-semibold">visor</figcaption>
          </figure>
        </div>
      </AppFrame>
    );
  }
  if (scene === "credits") return <CreditsLab />;
  if (scene === "states") {
    return (
      <AppFrame>
        <div className="grid flex-1 grid-cols-1 content-center gap-4 p-8 md:grid-cols-3">
          <div className="ds-card">
            <EmptyState
              icon={Image}
              title="Nothing here yet"
              description="Your posts show up here."
              action={
                <button className="ds-grad-pill rounded-full px-4 py-2 text-[13px] font-bold">
                  Create a post
                </button>
              }
            />
          </div>
          <div className="ds-card">
            <ErrorState onRetry={() => toast.error("Still not loading")} />
          </div>
          <div className="ds-card grid place-items-center">
            <LoadingIndicator size="lg" label="Loading posts" showLabel />
            <button
              type="button"
              className="mb-6 rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background"
              onClick={() =>
                toast.success("Saved to Library", { description: "Mox will use it next time." })
              }
            >
              Show a toast
            </button>
          </div>
        </div>
      </AppFrame>
    );
  }
  const create = {
    open: () => true,
    lockFor: (c: string) => (c === "video" || c === "ugc" ? ("starter" as const) : null),
  };

  // "pictures-own": a brand with posts of its own; "pictures-build" etc.: a new
  // brand in that trade; "pictures-new": nothing known yet.
  const trade = scene?.startsWith("pictures-") ? scene.slice(9) : "";
  const labIdeas = (() => {
    const starters = starterIdeas({
      brandName: "Acme Coffee",
      products: trade === "new" ? [] : ["Cold brew", "House blend"],
      comingUp: labComingUp(new Date(), { count: 2 }),
    });
    const made: StudioIdea[] =
      trade === "new"
        ? []
        : [
            ["w1", "image", "pillar", "Three winter drinks worth the walk", "Your winter menu"],
            ["w2", "video", "pillar", "Why we roast at 5 a.m.", "People ask about freshness"],
            ["w3", "article", "trend", "Is cold brew stronger than coffee?", "Searches are up"],
            ["w4", "ad", "gap", "Your first bag, ground for you", "No ads this month"],
            ["w5", "image", "competitor", "Beans vs pods, honestly", "Pods are everywhere"],
          ].map(
            ([id, type, source, title, why]) =>
              ({ id, type, source, title, why, brief: title, platforms: [] }) as StudioIdea,
          );
    return homeIdeas(made, starters).concat(starters.slice(1));
  })();
  const ideas = {
    list: labIdeas.slice(0, MAX_IDEA_CARDS),
    look: {
      brand: "Acme Coffee",
      logoUrl: "/icon-192.png",
      color: trade === "new" ? null : "#7a3b1d",
      accent: trade === "new" ? null : "#f2b84b",
    },
  };
  // Every idea layout side by side, in this brand's colours.
  if (scene === "ideas")
    return (
      <div className="grid grid-cols-6 gap-4 bg-white p-6">
        {IDEA_LAYOUTS.map((layout, i) => (
          <IdeaVisual
            key={layout}
            idea={{
              ...labIdeas[i % labIdeas.length],
              ...(layout === "calendar" ? { title: "Ramadan in 42 days", date: "2027-02-08" } : {}),
            }}
            plan={{
              layout,
              tone: (["solid", "tint", "night"] as const)[i % 3],
              picture: { src: "/Home/wall/burger-4.webp", from: "product" },
            }}
            look={ideas.look}
            className="aspect-[4/5] rounded-[18px]"
          />
        ))}
      </div>
    );
  const pictures = brandPictures({
    workspaceId: "lab",
    day: localDay(new Date()),
    facts: {
      brandName: "Acme",
      industry:
        (
          { build: "Construction", beauty: "Skincare", money: "Finance", new: "" } as Record<
            string,
            string
          >
        )[trade] ?? "Coffee roastery",
    },
    own:
      trade === "own"
        ? LAB_PICTURES.slice(1).map((p, i) => ({ url: p.url, from: i > 4 ? "product" : "post" }))
        : [],
  });

  return (
    <BrandPicturesValue value={pictures}>
      {swiping ? (
        <IdeaSwipeDeck
          open
          onOpenChange={setSwiping}
          workspaceId="lab"
          look={ideas.look}
          fixtureIdeas={labIdeas}
          onPick={(idea) => toast(`Opens Studio: ${idea.title}`)}
        />
      ) : null}
      <AppFrame plain>
        <aside className="hidden h-full w-[196px] flex-none flex-col px-2.5 pb-3 lg:flex">
          {/* Same as AppShell: the logo row never shrinks, the rows scroll and
            Mox's gauge stays at the bottom, so short windows don't overlap. */}
          <div className="flex h-14 shrink-0 items-center justify-between px-1">
            <span className="flex items-center gap-1.5">
              <Logo height={26} markOnly />
              <span className="text-[13px]" style={{ fontFamily: "var(--font-brand)" }}>
                Mellox
              </span>
            </span>
            <PanelRightOpen className="size-4 text-muted-foreground" aria-hidden />
          </div>
          <div className="-mx-2.5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 pt-2">
            <SidebarNav
              activeId={active}
              lockFor={(item) => (item.feature === "client_portal" ? "growth" : null)}
              hintFor={(item) => (item.id === "brain" ? "3" : undefined)}
              showFlag={() => true}
              onPick={(item) => setActive(item.id)}
            />
          </div>
          <div className="flex shrink-0 flex-col border-t border-[var(--ds-card-border)] pt-2.5">
            <MoxGaugeView wallet={labWallet(310)} />
          </div>
        </aside>
        {/* Same as AppShell: on a desktop the canvas starts at the very top and
          the top bar sits on it, not on a white strip. */}
        <div
          data-workspace-column
          className="flex min-w-0 flex-1 flex-col lg:ds-canvas lg:overflow-hidden lg:rounded-tl-[var(--ds-canvas-radius)]"
        >
          <header
            data-app-bar
            className="relative z-20 flex h-14 shrink-0 items-center justify-between px-4"
          >
            {phoneStyle ? (
              <>
                <PhoneBarButton onClick={() => setMenu(true)} />
                <PhoneBrandButton name="Acme Coffee" />
              </>
            ) : (
              <span className="flex min-w-0 items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3 text-[13px] font-semibold">
                <span className="grid size-6 place-items-center rounded-full bg-[var(--mox-lime)] text-[11px] font-bold text-[var(--mox-ink)]">
                  A
                </span>
                Acme Coffee
                <ChevronDown className="size-3 text-muted-foreground" />
                <StreakChipView m={m} className="ml-1 hidden md:inline-flex" />
              </span>
            )}
            {phoneStyle ? (
              <PhoneStudioButtonView
                state={scene === "generating" ? "working" : "idle"}
                working={2}
                unseen={0}
                onClick={() => setStudio(true)}
              />
            ) : (
              <span className="flex items-center gap-1.5">
                <span className="hidden whitespace-nowrap px-3 text-[12.5px] font-semibold text-foreground/80 lg:inline">
                  Starter ↗
                </span>
                <StudioButtonView state="idle" working={0} unseen={0} onClick={() => {}} />
                <span
                  data-round
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[12.5px] font-semibold text-background"
                >
                  <Share2 className="size-3.5" /> <span className="hidden sm:inline">Share</span>
                </span>
              </span>
            )}
          </header>
          <AppCanvas className="lg:rounded-none lg:bg-transparent lg:bg-none lg:shadow-none">
            {scene === "generating" &&
              (phoneStyle ? (
                <GeneratingPill
                  className="fixed right-3 top-[calc(env(safe-area-inset-top)+4rem)] z-40"
                  rows={generatingRows}
                  onOpen={() => undefined}
                />
              ) : (
                <GeneratingPanelView
                  className="absolute right-4 top-4 z-20"
                  rows={generatingRows}
                  onOpen={() => undefined}
                  onClose={() => undefined}
                />
              ))}
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div data-home-scroll className="min-h-0 flex-1 overflow-y-auto">
                {/* Big windows open in the canvas in the app; the lab draws the
                  Animate view there directly. */}
                {animating ? (
                  <div className="px-4 pb-4 pt-4 sm:px-6">
                    <AnimateFlowView
                      pictures={scene === "animate-empty" ? [] : labPictures}
                      error={null}
                      draft={animateDraft}
                      autoRatio="9:16"
                      lock={null}
                      onDraft={(p) => setAnimateDraft((d) => ({ ...d, ...p }))}
                      onRetry={() => undefined}
                      onSeeLibrary={() => toast("Opens the Library")}
                      onOpenStudio={() => toast.success("Opens the video draft in Studio")}
                      onUpload={(f, slot) => {
                        const p = {
                          assetId: `upload-${f.name}`,
                          url: URL.createObjectURL(f),
                          title: f.name,
                          postId: null,
                          type: null,
                        };
                        setLabPictures((list) => [p, ...list]);
                        setAnimateDraft((d) =>
                          slot === "end" ? { ...d, end: p } : { ...d, chosen: p },
                        );
                      }}
                    />
                  </div>
                ) : phoneStyle ? (
                  <PhoneHome
                    name="Zain Ali"
                    brand="Acme Coffee"
                    start={start}
                    pulse={pulse}
                    autopilot={{ status: waiting ? "running" : null, waiting: 0 }}
                    create={create}
                    onOpenWaiting={() => undefined}
                    onSwipe={() => setSwiping(true)}
                    messages={done ? 0 : 2}
                    approvals={approvals}
                    results={results}
                    next={suggestions[0]}
                  />
                ) : (
                  <HomeBento
                    start={start}
                    pulse={pulse}
                    onOpenWaiting={() => undefined}
                    onSwipe={() => setSwiping(true)}
                    next={suggestions}
                    results={results}
                    ideas={ideas}
                    approvals={approvals}
                    brain={brain}
                    autopilot={
                      <AutopilotHomeCard
                        state={
                          done ? { kind: "live", view: planning } : { kind: "off", canManage: true }
                        }
                        handlers={{
                          open: () => toast("Opens Autopilot"),
                          upgrade: () => toast("Opens plans"),
                          pause: () => undefined,
                          place: () => undefined,
                          retry: () => undefined,
                        }}
                      />
                    }
                    inbox={
                      <InboxChip
                        state={{ kind: "live", waiting: 2, broken: false, fix: null }}
                        onOpen={() => toast("Opens Inbox")}
                      />
                    }
                  />
                )}
              </div>
              {/* The message box belongs to Home; a window on the canvas covers it. */}
              <div
                hidden={animating}
                className="mx-auto w-full max-w-[760px] shrink-0 px-3 pb-3.5 pt-2 md:px-6"
              >
                <ChatComposer
                  slim
                  value={draft}
                  onChange={setDraft}
                  onSend={() => setDraft("")}
                  onStop={() => undefined}
                  onAddFiles={() => undefined}
                  onRemoveAttachment={() => undefined}
                  attachments={[]}
                  streaming={false}
                  busy={false}
                  modelId={CHAT_MODELS[0].id}
                  onModelChange={() => undefined}
                  placeholder="Ask Mox anything…"
                />
              </div>
            </main>
          </AppCanvas>
        </div>
        {menu && (
          <aside
            data-app-sidebar
            className="fixed inset-y-0 left-0 z-40 w-[86%] max-w-[340px] overflow-hidden rounded-r-[28px] bg-[var(--ds-frame-bg)] shadow-[var(--ds-pop-shadow)]"
          >
            {/* The same rows AppShell puts in the phone's menu. */}
            <div className="flex h-full flex-col px-2.5 pb-3">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-0 pt-3">
                <SidebarNav
                  phone={Boolean(phoneStyle)}
                  activeId={active}
                  lockFor={() => null}
                  showFlag={() => false}
                  onPick={(item) => {
                    setMenu(false);
                    if (item.id === "studio") setStudio(true);
                  }}
                />
                <PhoneMenuShare onPick={() => setMenu(false)} />
              </div>
              <div className="border-t border-[var(--ds-card-border)] pt-2.5">
                <MoxGaugeView wallet={labWallet(310)} />
              </div>
            </div>
          </aside>
        )}
        <AnimatePresence initial={false}>
          {studio && (
            <StudioDrawer phone={Boolean(phoneStyle)} width={380} onClose={() => setStudio(false)}>
              <StudioRail embedded />
            </StudioDrawer>
          )}
        </AnimatePresence>
        {scene === "modal" && (
          <AppModalShell
            open
            onOpenChange={() => undefined}
            size="sm"
            Icon={ListChecks}
            title="Start here"
            srDescription="Steps that teach Mox your brand"
          >
            <div className="p-4">
              <StartHereList steps={start.steps} onPick={() => undefined} />
            </div>
          </AppModalShell>
        )}
        {scene === "language" && (
          <AppModalShell
            open
            onOpenChange={() => undefined}
            size="xl"
            Icon={Globe}
            title="Settings"
            srDescription="Content language"
          >
            <div className="p-6">
              <h2 className="text-[22px] font-bold">Language</h2>
              <p className="mb-4 text-[13px] text-muted-foreground">
                What Mox writes your posts in
              </p>
              <LanguageGrid value={language} onChange={setLanguage} listClassName="max-h-[52dvh]" />
            </div>
          </AppModalShell>
        )}
        {/* Create is a page on the canvas, as in the app (open:create-launcher). */}
        <CreateLauncher />
      </AppFrame>
    </BrandPicturesValue>
  );
}
