"use client";

// Autopilot for one workspace: loads the view, wires the decisions a person
// makes to the server, and hands both to AutopilotScreen.
import { Autopilot } from "@/components/icons";
import { EmptyState, ErrorState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ServerFnError } from "@/lib/rpc-client";
import { useWorkspacePulse } from "@/components/app/pulse/use-pulse";
import { AutopilotScreen, type AutopilotHandlers, type Section } from "./AutopilotScreen";
import {
  useAutopilot,
  useAutopilotActions,
  useAutopilotOpen,
  useStrategySuggestion,
} from "./hooks";

export function AutopilotPanel({
  workspaceId,
  initialSection,
}: {
  workspaceId: string;
  initialSection?: Section;
}) {
  const open = useAutopilotOpen(workspaceId);
  const query = useAutopilot(workspaceId);
  const actions = useAutopilotActions(workspaceId);
  const view = query.data;
  // Running campaigns, so the screen can say Autopilot plans around them (free read).
  const pulse = useWorkspacePulse(workspaceId).data;
  // Only asked for when there is no program yet and this person may start one.
  const suggestion = useStrategySuggestion(
    workspaceId,
    Boolean(view && !view.program && view.canManage),
  );

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-[760px] space-y-3 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-[var(--ds-radius-tile)]" />
        <Skeleton className="h-48 w-full rounded-[var(--ds-radius-tile)]" />
      </div>
    );
  }
  // A failed background refresh keeps the screen (and anything being typed).
  if (!view) {
    const missing = query.error instanceof ServerFnError && query.error.status === 404;
    return missing ? (
      <EmptyState
        icon={Autopilot}
        title="Autopilot isn't switched on here"
        description="It hasn't been turned on for this workspace yet."
      />
    ) : (
      <ErrorState
        title="We couldn't load Autopilot"
        detail={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const handlers: AutopilotHandlers = {
    start: (settings) => actions.start.mutate(settings),
    update: (settings) => actions.update.mutate(settings),
    pause: (paused) => actions.pause.mutate(paused),
    stop: () => actions.stop.mutate(),
    approvePlan: () => actions.approvePlan.mutate(),
    decide: (actionId, decision) => actions.decide.mutate({ actionId, decision }),
    retry: (actionId) => actions.retry.mutate(actionId),
    opportunity: (args) => actions.opportunity.mutate(args),
    open,
    busy: Object.values(actions).some((m) => m.isPending),
  };

  return (
    <AutopilotScreen
      key={view.program?.id ?? "setup"}
      view={view}
      handlers={handlers}
      initialSection={initialSection}
      campaigns={pulse?.campaigns}
      suggestion={{
        data: suggestion.data,
        loading: suggestion.isLoading,
        failed: Boolean(suggestion.error),
        retry: () => void suggestion.refetch(),
      }}
    />
  );
}
