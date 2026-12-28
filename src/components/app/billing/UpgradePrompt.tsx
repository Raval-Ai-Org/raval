"use client";

// A friendly inline card for when an action needs more credits or a bigger
// plan. Never an error: it says what happened in plain words and offers the
// one next step (the upgrade screen opens only when the person clicks).

import { Bolt, Crown, Lock, Users } from "@/components/icons";
import { emitAppEvent } from "@/lib/app-events";
import { FEATURES, PLANS, formatCredits, type PlanId } from "@/lib/billing/catalog";
import { asFeature, asPlan, formatUsd, planPrice, type BillingBlock } from "@/lib/billing/present";
import { useEntitlements } from "@/lib/billing/use-entitlements";
import { NOT_IN_APP } from "@/lib/mobile/app-pages";
import { isNativeApp, useNativeApp } from "@/lib/mobile/native";
import { cn } from "@/lib/utils";
import { GhostButton, PrimaryButton } from "./billing-ui";

/** "Plans start at $41 a month": the lowest price the upgrade screen shows. */
export function plansFrom(): string {
  return `Plans start at ${formatUsd(Math.round(planPrice("starter", "year").perMonth))} a month.`;
}

export function upgradeCopy(
  block: BillingBlock,
  /** The person's plan, when known: Free gets the plan pitch, not the pack one. */
  current?: PlanId,
): {
  title: string;
  text: string;
  action: string | null;
  Icon: typeof Lock;
} {
  const copy = webUpgradeCopy(block, current);
  // The phone app sells nothing and names no price (ADR-0054).
  return copy.action && isNativeApp()
    ? { ...copy, title: "Not included in your plan", text: NOT_IN_APP, action: null }
    : copy;
}

function webUpgradeCopy(block: BillingBlock, current?: PlanId): ReturnType<typeof upgradeCopy> {
  const feature = asFeature(block.feature);
  const plan = PLANS[asPlan(block.requiredPlan)];
  switch (block.code) {
    case "insufficient_balance":
      if (current === "free") {
        return {
          title: "Choose a plan to start",
          text: `Starter gives you ${formatCredits(PLANS.starter.allowances.credits)} every month. ${plansFrom()}`,
          action: "See plans",
          Icon: Bolt,
        };
      }
      return {
        title:
          block.meter === "pro_messages" ? "You're out of Pro messages" : "You're out of credits",
        text: "Top up or upgrade to keep going. Unused plan credits roll over a month.",
        action: "Get credits",
        Icon: Bolt,
      };
    case "upgrade_required":
      return {
        title: feature
          ? `${FEATURES[feature].label} is on the ${plan.label} plan`
          : `Available on the ${plan.label} plan`,
        text: feature ? FEATURES[feature].pitch : "Upgrade to use it.",
        action: "See plans",
        Icon: Lock,
      };
    case "limit_reached":
      return {
        title: "You've reached your plan limit",
        text: "Upgrade for more room.",
        action: "Upgrade",
        Icon: Crown,
      };
    case "brand_frozen":
      return {
        title: "This brand is paused on your plan",
        text: "Upgrade or choose which brands stay active.",
        action: "See options",
        Icon: Lock,
      };
    case "spend_not_allowed":
      return {
        title: "You have view-only access",
        text: "Ask the brand owner for editor access to do this.",
        action: null,
        Icon: Users,
      };
    default:
      return { title: "Upgrade to continue", text: "", action: "Upgrade", Icon: Crown };
  }
}

export function UpgradePrompt({
  block,
  onRetry,
  className,
}: {
  block: BillingBlock;
  onRetry?: () => void;
  className?: string;
}) {
  const { data } = useEntitlements();
  useNativeApp(); // draw again once the phone app is known
  const copy = upgradeCopy(block, data ? asPlan(data.entitledPlan) : undefined);
  const owner = data?.isOwner ?? true;
  const Icon = copy.Icon;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[var(--ds-radius-tile)] border border-primary/25 bg-primary/[0.07] p-4 sm:flex-row sm:items-center",
        className,
      )}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary-ink">
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{copy.title}</p>
        <p className="text-[13px] text-muted-foreground">
          {owner || !copy.action ? copy.text : "Ask the account owner to upgrade."}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        {onRetry && (
          <GhostButton className="h-9" onClick={onRetry}>
            Try again
          </GhostButton>
        )}
        {copy.action && (
          <PrimaryButton className="h-9" onClick={() => emitAppEvent("open:upgrade", block)}>
            {owner ? copy.action : "Ask the owner"}
          </PrimaryButton>
        )}
      </div>
    </div>
  );
}
