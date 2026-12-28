"use client";

// Inside the phone app: Download buttons save to the phone and Back closes
// what is open, and a new version of Mellox arrives by itself. Draws nothing,
// and does nothing in a browser.
import { useEffect } from "react";
import { watchForUpdate } from "@/lib/mobile/live-update";
import { followTheme, installNativeApp, isNativeApp } from "@/lib/mobile/native";
import { toast } from "@/lib/toast";

export function NativeAppBridge() {
  useEffect(() => {
    if (!isNativeApp()) return;
    const stopTheme = followTheme();
    const stop = installNativeApp({
      saved: () => toast.success("Saved to your phone"),
      failed: (error) =>
        toast.error("Couldn't save the file", {
          description: error instanceof Error ? error.message : "Try again.",
        }),
    });
    const refresh = () => window.location.reload();
    const stopUpdates = watchForUpdate({
      refresh,
      offer: () =>
        toast.info("Mellox has an update", {
          duration: Infinity,
          action: { label: "Refresh", onClick: refresh },
        }),
    });
    return () => {
      stopUpdates();
      stopTheme();
      stop();
    };
  }, []);
  return null;
}
