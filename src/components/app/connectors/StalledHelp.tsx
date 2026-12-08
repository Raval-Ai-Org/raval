"use client";

// A way out for the pages a provider returns to: if finishing a connection
// takes too long, say so instead of spinning for ever. The request is left
// running; if it answers later, the page carries on by itself.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { isConnectWindow } from "@/lib/connectors/connect-window";
import { WORKSPACES_HOME } from "@/lib/workspace/paths";

export function StalledHelp({ afterMs = 25_000 }: { afterMs?: number }) {
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setStalled(true), afterMs);
    return () => window.clearTimeout(timer);
  }, [afterMs]);
  if (!stalled) return null;
  return (
    <div className="ds-enter mt-4 space-y-3">
      <p className="text-[13px] text-muted-foreground">
        This is taking longer than usual. You can leave and try again.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          isConnectWindow() ? window.close() : window.location.replace(WORKSPACES_HOME)
        }
      >
        Leave this page
      </Button>
    </div>
  );
}
