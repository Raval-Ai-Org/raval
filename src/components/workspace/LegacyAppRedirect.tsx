"use client";

// Resolves links from before workspaces had their own URLs (/app, /workspace,
// /app/content, /app/chat/<id>, ?invite_token=…) to the canonical
// /w/<workspaceId>/app route — without ever guessing a workspace:
//   - ?workspace=<id>        → that workspace (the provider still verifies access)
//   - /app/chat/<conversation> → the conversation's own workspace, if visible
//   - ?invite_token=<token>  → accept, then the invited workspace
//   - anything else          → /projects, where the user picks one
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/empty-state";
import { supabase } from "@/integrations/supabase/client";
import { acceptWorkspaceInvite } from "@/lib/workspaces.functions";
import {
  conversationPath,
  isWorkspaceId,
  resolveLegacyAppLink,
  workspacePath,
  WORKSPACES_HOME,
} from "@/lib/workspace/paths";
import { WorkspaceLoading } from "@/components/workspace/WorkspaceProvider";

export function LegacyAppRedirect() {
  const router = useRouter();
  // A refused invite is explained here: moving on would hide it behind the plan gate.
  const [inviteError, setInviteError] = useState<{ message: string; link: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const url = new URL(window.location.href);
      const go = (href: string) => {
        if (!cancelled) router.replace(href);
      };

      const token = url.searchParams.get("invite_token");
      if (token) {
        const link = `${url.pathname}${url.search}`;
        url.searchParams.delete("invite_token");
        try {
          const wsId = await acceptWorkspaceInvite({ data: { token } });
          if (typeof wsId === "string" && isWorkspaceId(wsId)) {
            return go(workspacePath(wsId, "", url.searchParams.toString()));
          }
        } catch (e) {
          if (!cancelled) {
            setInviteError({
              message: e instanceof Error ? e.message : "Check your connection and try again.",
              link,
            });
          }
          return;
        }
        return go(WORKSPACES_HOME);
      }

      const target = resolveLegacyAppLink(url.pathname, url.search);
      if (target.kind !== "conversation") return go(target.href);

      const { data } = await supabase
        .from("conversations")
        .select("workspace_id")
        .eq("id", target.conversationId)
        .maybeSingle();
      if (data?.workspace_id) {
        return go(`${conversationPath(data.workspace_id, target.conversationId)}${target.search}`);
      }
      go(WORKSPACES_HOME);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (inviteError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background p-6">
        <div className="flex flex-col items-center gap-3">
          <ErrorState
            title="That invite couldn't be accepted"
            description={inviteError.message}
            onRetry={() => window.location.reload()}
          />
          <Button
            variant="outline"
            onClick={() =>
              void supabase.auth
                .signOut()
                .finally(() =>
                  router.replace(`/login?next=${encodeURIComponent(inviteError.link)}`),
                )
            }
          >
            Use another account
          </Button>
          <Button variant="ghost" onClick={() => router.replace(WORKSPACES_HOME)}>
            Go to my workspaces
          </Button>
        </div>
      </div>
    );
  }

  return <WorkspaceLoading />;
}
