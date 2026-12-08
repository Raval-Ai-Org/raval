"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { ErrorState } from "@/components/ui/empty-state";
import { reportClientError } from "@/lib/report-client-error";
import { workspacePath } from "@/lib/workspace/paths";

// A route's window failed. The shell is mounted by the layout above, so this
// floats over it (inline it would land below the full-height shell).
export default function WorkspaceRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-background p-4">
      <ErrorState
        title="This page ran into a problem"
        description="Nothing you made is lost. Try again, or go back to Home."
        onRetry={reset}
        action={
          <Link
            href={workspacePath(workspaceId)}
            className="inline-flex h-10 items-center rounded-full px-4 text-sm font-medium underline-offset-4 hover:underline"
          >
            Back to Home
          </Link>
        }
      />
    </div>
  );
}
