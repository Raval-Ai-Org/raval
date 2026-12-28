"use client";

// "Delete my account": says exactly what goes, asks for a typed word, then the
// server does it (src/server/account/delete.server.ts).
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { DELETE_ACCOUNT_WORD, type AccountDeletionPreview } from "@/lib/account/delete";
import { signOutAndRedirect } from "@/lib/auth";
import { authedFetch } from "@/lib/authed-fetch";
import { createGoogleNonce } from "@/lib/google-identity";
import { hasAppleSignIn, nativeAppleCredential } from "@/lib/mobile/native";

async function call<T>(init?: RequestInit): Promise<T> {
  const response = await authedFetch("/api/account/delete", init);
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
  return body as T;
}

export function DeleteAccount({
  open: controlled,
  onOpenChange,
}: {
  /** Controlled by a menu; leave out to show the button. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setOpen = (next: boolean) => {
    if (busy) return;
    setTyped("");
    setError(null);
    setOwn(next);
    onOpenChange?.(next);
  };
  const preview = useQuery({
    queryKey: ["account", "delete-preview"],
    queryFn: () => call<AccountDeletionPreview>(),
    enabled: open,
    staleTime: 0,
  });

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      // Apple wants its side ended too, and only the phone can ask it.
      let appleCode: string | undefined;
      const { data: me } = await supabase.auth.getSession();
      const ways: unknown = me.session?.user.app_metadata?.providers;
      if (Array.isArray(ways) && ways.includes("apple") && hasAppleSignIn()) {
        const person = await nativeAppleCredential((await createGoogleNonce()).hashedNonce);
        if (!person) {
          setBusy(false);
          return;
        }
        appleCode = person.code || undefined;
      }
      await call({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: typed.trim(), appleCode }),
      });
      // The server's session is already gone; clear this device's copy first.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      if ((await signOutAndRedirect()) === false) window.location.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  };

  const data = preview.data;
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {controlled === undefined && (
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="rounded-full text-destructive">
            Delete my account
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This can't be undone. Posts already published stay on your social accounts.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {preview.isLoading && <Skeleton className="h-20 w-full rounded-xl" />}
        {preview.error && <p className="text-sm text-destructive">{preview.error.message}</p>}
        {data?.staff && (
          <p className="text-sm">
            This is a Mellox staff account. Remove its access in the admin console first.
          </p>
        )}
        {data && !data.staff && (
          <div className="space-y-4 text-sm">
            <ul className="list-disc space-y-1 pl-5">
              {data.brands.length > 0 && (
                <li>
                  {data.brands.length === 1 ? "This brand" : "These brands"} and everything in{" "}
                  {data.brands.length === 1 ? "it" : "them"}, for the whole team:{" "}
                  <span className="font-medium">{data.brands.join(", ")}</span>
                </li>
              )}
              {data.hasPlan && <li>Your plan ends today, with any credits left. No refund.</li>}
              <li>Your sign-in and profile</li>
            </ul>
            <label className="block space-y-2">
              <span>
                Type <span className="font-semibold">{DELETE_ACCOUNT_WORD}</span> to confirm
              </span>
              <Input
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
              />
            </label>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep my account</AlertDialogCancel>
          <Button
            variant="destructive"
            loading={busy}
            disabled={!data || data.staff || busy || typed.trim() !== DELETE_ACCOUNT_WORD}
            onClick={() => void remove()}
          >
            Delete for good
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
