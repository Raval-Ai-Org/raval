"use client";

import { useEffect, useState, type Ref } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Globe } from "@/components/icons";
import { duration, ease } from "@/lib/motion";
import { faviconFor } from "@/lib/site-screenshot";
import { hostOf, validUrl } from "./url";

export function UrlStep({
  value,
  headingRef,
  onChange,
  onSubmit,
  onNoWebsite,
}: {
  value: string;
  headingRef: Ref<HTMLHeadingElement>;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** No website yet: answer a few questions instead. */
  onNoWebsite?: () => void;
}) {
  const valid = validUrl(value);
  const [previewHost, setPreviewHost] = useState<string | null>(null);
  const [brokenIcon, setBrokenIcon] = useState<string | null>(null);

  // Show the site's own icon once the address settles, as quiet confirmation
  // that Mellox is about to read the right site.
  useEffect(() => {
    if (!valid) {
      setPreviewHost(null);
      return;
    }
    const timer = window.setTimeout(() => setPreviewHost(hostOf(value)), 400);
    return () => window.clearTimeout(timer);
  }, [value, valid]);

  const showIcon = previewHost && brokenIcon !== previewHost;

  return (
    <div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="ob-url-title ob-serif max-w-xl text-[clamp(2rem,4.4vw,3.3rem)] leading-[1.02] outline-none"
      >
        Let Mellox learn <em>your brand.</em>
      </h1>
      <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-muted-foreground">
        Mox learns your look, voice and audience from your website.
      </p>

      <form
        className="mt-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onSubmit();
        }}
      >
        <motion.div
          layoutId="site-address"
          transition={{ duration: duration.xslow, ease: ease.emphasized }}
          className="focus-glow flex items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-4 shadow-[0_18px_48px_-30px_hsl(var(--foreground)/0.45)]"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center" aria-hidden>
            {showIcon ? (
              <img
                src={faviconFor(previewHost, 64)}
                alt=""
                referrerPolicy="no-referrer"
                className="h-5 w-5 rounded-[5px]"
                onError={() => setBrokenIcon(previewHost)}
              />
            ) : (
              <Globe className="h-5 w-5 text-muted-foreground" />
            )}
          </span>
          <input
            autoFocus
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="yourcompany.com"
            aria-label="Website URL"
            className="h-11 min-w-0 flex-1 bg-transparent! text-[15px] outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={!valid}
            aria-label="Scan my brand"
            className="mx-cta mx-cta-sm shrink-0"
          >
            <span className="hidden sm:inline">Scan my brand</span>
            <span className="sm:hidden">Scan</span>
            <span className="mx-chip" aria-hidden>
              <ArrowRight />
            </span>
          </button>
        </motion.div>
      </form>

      <div className="mt-6">
        <p className="ob-hide-short text-[13px] text-muted-foreground">
          Public pages only. You'll review everything before it's saved.
        </p>
        {onNoWebsite && (
          <button
            type="button"
            onClick={onNoWebsite}
            className="mt-3 text-[13px] font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/40"
          >
            I don&rsquo;t have a website yet
          </button>
        )}
      </div>
    </div>
  );
}
