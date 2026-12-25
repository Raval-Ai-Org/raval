"use client";

// The app's side of the teleport: onboarding's film ends in white, and the app
// builds in from that same white, so the two read as one move.

import { useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const BLOOM_KEY = "mox:bloom";

/** Mark that the next page should build in from white. */
export function markEntryBloom() {
  try {
    sessionStorage.setItem(BLOOM_KEY, "1");
  } catch {
    /* ignore */
  }
}

// Before the first paint, so the app never shows for a moment under the white.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The white opening onto the app. Renders nothing unless the teleport just played. */
export function EntryBloom() {
  const [on, setOn] = useState(false);
  useBeforePaint(() => {
    try {
      if (sessionStorage.getItem(BLOOM_KEY)) {
        sessionStorage.removeItem(BLOOM_KEY);
        setOn(true);
      }
    } catch {
      /* ignore */
    }
  }, []);
  return (
    <AnimatePresence>
      {on && (
        <motion.div
          key="bloom"
          aria-hidden
          className="pointer-events-none fixed -inset-[2px] z-[2147483000] bg-white"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
          onAnimationComplete={() => setOn(false)}
        />
      )}
    </AnimatePresence>
  );
}
