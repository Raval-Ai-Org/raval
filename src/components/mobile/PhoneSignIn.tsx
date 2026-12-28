"use client";

// Sign-in buttons inside the phone app. Google refuses its web sign-in inside
// apps, so the phone's own account picker answers; an iPhone app that offers
// Google must offer Apple too, first and at the same size.
import { useEffect, useState } from "react";
import type { GoogleSignInProps } from "@/components/auth/GoogleSignInButton";
import { AppleIcon, GoogleIcon } from "@/components/icons/social";
import { Button } from "@/components/ui/button";
import { friendlyAuthError, signInWithApple, signInWithGoogle } from "@/lib/auth";
import {
  createGoogleNonce,
  loadGoogleClientId,
  loadGoogleIosClientId,
} from "@/lib/google-identity";
import {
  hasAppleSignIn,
  nativeAppleCredential,
  nativeGoogleToken,
  usePhoneStyle,
} from "@/lib/mobile/native";
import { toast } from "@/lib/toast";

type Way = "apple" | "google";

export function PhoneSignIn({
  disabled,
  onSuccess,
  onBusyChange,
  onError,
  captcha,
}: GoogleSignInProps) {
  const ios = usePhoneStyle() === "ios";
  const [busy, setBusy] = useState<Way | null>(null);
  // An iPhone needs a Google client of its own; without one, Google isn't offered.
  const [iosClientId, setIosClientId] = useState<string | null>(null);
  useEffect(() => {
    if (!ios) return;
    let live = true;
    loadGoogleIosClientId().then(
      (id) => live && setIosClientId(id),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [ios]);

  const run = async (way: Way, signIn: () => Promise<boolean>) => {
    setBusy(way);
    onBusyChange(true);
    try {
      if (await signIn()) await onSuccess();
    } catch (error) {
      if (way === "google") onError(error);
      else toast.error("Apple sign-in failed", { description: friendlyAuthError(error) });
    } finally {
      captcha?.reset();
      onBusyChange(false);
      setBusy(null);
    }
  };

  const google = () =>
    run("google", async () => {
      const [clientId, { nonce, hashedNonce }] = await Promise.all([
        ios && iosClientId ? iosClientId : loadGoogleClientId(),
        createGoogleNonce(),
      ]);
      const token = await nativeGoogleToken(clientId, hashedNonce);
      if (!token) return false;
      await signInWithGoogle(token, nonce, captcha?.take());
      return true;
    });

  const apple = () =>
    run("apple", async () => {
      const { nonce, hashedNonce } = await createGoogleNonce();
      const person = await nativeAppleCredential(hashedNonce);
      if (!person) return false;
      await signInWithApple(person, nonce, captcha?.take());
      return true;
    });

  const off = disabled || busy !== null;
  return (
    <div className="grid gap-3">
      {ios && hasAppleSignIn() && (
        <Button
          type="button"
          size="xl"
          // Apple's own rule: black on light, white on dark, and no other colour.
          className="w-full rounded-full bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90"
          loading={busy === "apple"}
          disabled={off}
          onClick={() => void apple()}
        >
          <AppleIcon className="h-5 w-5" />
          Continue with Apple
        </Button>
      )}
      {(!ios || iosClientId) && (
        <Button
          type="button"
          size="xl"
          variant="outline"
          className="w-full rounded-full"
          loading={busy === "google"}
          disabled={off}
          onClick={() => void google()}
        >
          <GoogleIcon className="h-5 w-5" />
          Continue with Google
        </Button>
      )}
    </div>
  );
}
