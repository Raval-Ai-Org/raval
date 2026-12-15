"use client";

import "@/styles.css";
import { useEffect } from "react";
import { ErrorState } from "@/components/ui/empty-state";
import { reportClientError } from "@/lib/report-client-error";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  // The message only picks the sentence; it is never shown.
  const signedOut = /unauthorized|forbidden|invalid token|no authorization/i.test(
    error?.message ?? "",
  );

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4">
      <ErrorState
        title="Something went wrong"
        description={
          signedOut
            ? "You can't view this page right now. Sign in and try again."
            : "Please try again. Your saved work is safe."
        }
        onRetry={reset}
        action={
          // A full load, so a broken page starts clean.
          <a
            href={signedOut ? "/login" : "/projects"}
            className="inline-flex h-10 items-center rounded-full px-4 text-sm font-medium underline-offset-4 hover:underline"
          >
            {signedOut ? "Sign in" : "Go to your projects"}
          </a>
        }
      />
    </div>
  );
}
