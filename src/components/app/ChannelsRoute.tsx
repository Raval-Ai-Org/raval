"use client";

// Channels moved into Settings (Social accounts and Connectors). Old links
// land on the workspace with the matching Settings section open.
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageLoader } from "@/components/ui/page-loader";
import { useOptionalWorkspaceId } from "@/components/workspace/WorkspaceProvider";
import { emitAppEvent } from "@/lib/app-events";
import { parseChannelSection } from "@/lib/channels/sections";
import { workspacePath } from "@/lib/workspace/paths";

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const workspaceId = useOptionalWorkspaceId();
  const section = parseChannelSection(params.get("s"));
  useEffect(() => {
    router.replace(workspaceId ? workspacePath(workspaceId) : "/projects");
    if (!workspaceId) return;
    const target =
      section === "social"
        ? { section: "accounts" as const }
        : section === "analytics"
          ? { section: "connectors" as const, connector: "google" }
          : { section: "connectors" as const };
    // Settings mounts with the shell; give it a moment to listen. Not cleared on
    // unmount: the redirect above unmounts this page, often before the timer runs.
    window.setTimeout(() => emitAppEvent("open:settings", target), 150);
  }, [router, section, workspaceId]);
  return <PageLoader />;
}

export default function ChannelsRoute() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
