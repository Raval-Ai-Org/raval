"use client";

import { useSearchParams } from "next/navigation";
import { BrandsHero, PlanPillView } from "@/components/projects/BrandsHome";
import { BrandsView } from "@/components/projects/BrandsView";
import {
  AgencyHqLink,
  PasteLinkBar,
  ProjectsFrame,
  UnfinishedSetups,
} from "@/app/projects/ProjectsPage";
import { useReducedMotionSafe } from "@/hooks/use-reduced-motion-safe";
import { COPY } from "@/hooks/use-persona";
import type { WorkspaceSummary } from "@/hooks/use-workspaces";

const now = Date.now();
const sample = (
  n: number,
  name: string,
  domain: string | null,
  colors: string[] = [],
  patch: Partial<WorkspaceSummary> = {},
): WorkspaceSummary => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  name,
  websiteUrl: domain && `https://${domain}`,
  domain,
  industry: null,
  clientStatus: "active",
  plan: "free",
  role: "owner",
  isOwner: true,
  duplicateOf: null,
  onboarded: true,
  createdAt: new Date(now - 30 * 86_400_000).toISOString(),
  logoUrl: null,
  colors,
  pendingApprovals: 0,
  draftCount: 0,
  scheduledCount: 0,
  publishedCount: 0,
  failedCount: 0,
  connectedSocialAccounts: 0,
  geoScore: null,
  geoScannedAt: null,
  lastActivityAt: new Date(now - n * n * 3_600_000).toISOString(),
  health: "healthy",
  ...patch,
});

/** Public sites, so covers can be judged on real website pictures. */
const SAMPLES: WorkspaceSummary[] = [
  sample(1, "Khaadi", "khaadi.com", ["#ffffff", "#c8553d"], { pendingApprovals: 3, geoScore: 82 }),
  sample(2, "Lamborghini", "lamborghini.com", ["#ffffff", "#181818"], { scheduledCount: 6 }),
  sample(3, "Rhode", "rhodeskin.com", ["#b9c4cc", "#67768e"]),
  sample(4, "Tetr", "tetr.com", ["#0f4d3a"]),
  sample(5, "Dove", "dove.com", ["#003c7d"], { pendingApprovals: 12 }),
  sample(6, "Native", "native.no", ["#f2b84b"]),
  sample(7, "5x5 Nail Studio", null, ["#e58ba5"]),
  sample(8, "Linear", "linear.app", ["#5e6ad2"]),
  sample(9, "Cafe", null),
  sample(10, "Asus", "asus.com", ["#00539b"], { failedCount: 1 }),
  sample(11, "Playora", "playora.com", ["#20c5b5"]),
  sample(12, "Meta", "meta.com", ["#0866ff"]),
  sample(13, "YouTube", "youtube.com", ["#ff0033"], { clientStatus: "paused" }),
];
const SHOTS = new Set([
  "khaadi.com",
  "lamborghini.com",
  "rhodeskin.com",
  "tetr.com",
  "native.no",
  "linear.app",
  "asus.com",
  "meta.com",
]);
const many = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const s = SAMPLES[i % SAMPLES.length];
    const round = Math.floor(i / SAMPLES.length);
    return round
      ? {
          ...s,
          id: `${s.id}-${round}`,
          name: `${s.name} ${round + 1}`,
          lastActivityAt: s.createdAt,
        }
      : s;
  });

/** Setups started but not finished: their own row, never brand cards. */
const UNFINISHED: WorkspaceSummary[] = [
  sample(40, "New brand", null, [], { onboarded: false }),
  sample(41, "Harbour Bakery", "harbour.example", [], { onboarded: false }),
];

/** `?n=` brands (0, 1, 3, 31…), `?setup=1` adds unfinished setups. */
export function ProjectsLab() {
  const params = useSearchParams();
  const reduce = useReducedMotionSafe();
  const n = Math.max(0, Math.min(60, Number(params.get("n") ?? 31) || 0));
  const brands = many(n);
  const copy = COPY.founder;
  const nothing = () => {};
  const max = n <= 1 ? 1 : n <= 3 ? 3 : 30;
  return (
    <ProjectsFrame
      top={
        <>
          <PlanPillView
            plan={max === 1 ? "Starter" : max === 3 ? "Growth" : "Agency"}
            brands={{ used: Math.min(n, max), max }}
            credits={max === 1 ? 24 : 4834}
            low={max === 1}
            onManage={nothing}
            onUpgrade={nothing}
          />
          <AgencyHqLink waiting={n * 4} />
          <span className="size-8 shrink-0 rounded-full bg-foreground/80" aria-hidden />
        </>
      }
      hero={
        <BrandsHero
          still={reduce}
          title={n ? copy.returningHeadline("Sam") : copy.firstHeadline("Sam")}
        >
          <PasteLinkBar existing={brands} onCreated={nothing} />
        </BrandsHero>
      }
    >
      {params.get("setup") && (
        <UnfinishedSetups items={UNFINISHED} onContinue={nothing} onDiscard={nothing} />
      )}
      {n > 0 && (
        <BrandsView
          brands={brands}
          lastOpened={brands[0].id}
          shots={SHOTS}
          nouns={copy.nounPlural}
          searchLabel={copy.searchPlaceholder}
          actionsFor={() => ({
            onOpen: nothing,
            onRename: nothing,
            onDelete: nothing,
            onStatusChange: nothing,
          })}
        />
      )}
    </ProjectsFrame>
  );
}
