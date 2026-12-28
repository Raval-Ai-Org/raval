"use client";

import { NoPurchaseInApp } from "@/components/mobile/NoPurchaseInApp";
import { useNativeApp } from "@/lib/mobile/native";
import { CheckoutFlow } from "./CheckoutFlow";

/** Stripe's checkout on the web; the phone app sells nothing (ADR-0054). */
export function CheckoutPage() {
  return useNativeApp() ? <NoPurchaseInApp /> : <CheckoutFlow />;
}
