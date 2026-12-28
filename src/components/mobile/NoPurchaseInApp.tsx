"use client";

// /checkout inside the phone app. The stores don't let an app sell Mellox's own
// plans or link to where they are sold, so this says only what the app can do.
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DeleteAccount } from "@/components/app/account/DeleteAccount";
import { signOutAndRedirect } from "@/lib/auth";
import { readCheckoutLink } from "@/lib/billing/checkout-link";
import { NOT_IN_APP } from "@/lib/mobile/app-pages";

export function NoPurchaseInApp() {
  const router = useRouter();
  const link = readCheckoutLink(new URLSearchParams(useSearchParams().toString()));
  return (
    <div className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 px-6 py-10 text-center">
      <h1 className="text-xl font-semibold tracking-tight">
        {link.required ? "This account has no plan" : "Not included in your plan"}
      </h1>
      <p className="text-sm text-muted-foreground">
        {NOT_IN_APP}{" "}
        {link.required
          ? "If you already use Mellox, sign in with the account that has your plan."
          : "Everything in your current plan works here."}
      </p>
      {link.required ? (
        <>
          <Button size="lg" className="rounded-full" onClick={() => router.replace(link.from)}>
            Check again
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="rounded-full"
            onClick={() => void signOutAndRedirect()}
          >
            Use another account
          </Button>
          <div className="pt-6">
            <DeleteAccount />
          </div>
        </>
      ) : (
        <Button size="lg" className="rounded-full" onClick={() => router.replace(link.from)}>
          Back
        </Button>
      )}
    </div>
  );
}
