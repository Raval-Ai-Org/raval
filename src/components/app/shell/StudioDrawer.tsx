"use client";

// The Studio panel where there is no room to dock it. In the phone look it is a
// screen of its own with Back on the left; on a tablet it is a drawer over the
// page. Presentational, so the app and /home-lab draw the same. It sits inside
// an AnimatePresence.
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "@/components/icons";
import { cn } from "@/lib/utils";

export function StudioDrawer({
  phone,
  width,
  onClose,
  children,
}: {
  phone: boolean;
  /** The drawer's width in pixels; a phone always uses the whole screen. */
  width: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm"
        aria-hidden
      />
      <motion.div
        // A layer of its own, so the phone's Back closes it.
        role="dialog"
        aria-modal="true"
        aria-label="Studio"
        data-studio-drawer
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={phone ? undefined : { width }}
        className={cn(
          "fixed inset-y-0 right-0 z-40 flex h-full min-h-0 flex-col overflow-hidden",
          phone ? "w-full bg-background" : "border-l border-border/60 bg-sidebar shadow-2xl",
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center gap-1",
            phone ? "px-1" : "border-b border-border/60 px-2",
          )}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            data-back
            autoFocus
            className="grid size-12 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="size-6" aria-hidden />
          </button>
          <span className="text-[18px] font-medium tracking-[-0.01em]">Studio</span>
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </motion.div>
    </>
  );
}
