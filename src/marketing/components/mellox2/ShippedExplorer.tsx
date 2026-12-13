"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Mox from "@/marketing/components/mox/Mox";
import { MELLOX2 } from "@/marketing/lib/mellox2";
import type { MoxPose } from "@/marketing/lib/platform";

/* "Everything we shipped": instead of a wall of cards, one spotlight. A short list on the left, one large panel on the
   right that shows whichever feature is selected. It advances by itself (a progress bar fills along the active row)
   until the visitor takes over by clicking, hovering or focusing. Needs the `.px` wrapper for its tokens. */

const SHOWN = MELLOX2.filter((s) => s.id !== "mox");

/** three short, accurate highlights per feature (the full detail lives on /features/mellox-2) */
const HIGHLIGHTS: Record<string, string[]> = {
  ui: [
    "A clean light theme and a soft Mellox gradient",
    "A new Home with quick cards, and a simpler sidebar",
    "Onboarding: scan your site, set your goal, add your products",
  ],
  campaigns: [
    "16 campaign types, from product launch to giveaway",
    "Phases, posts and Stories written for you",
    "Every post waits for your approval",
  ],
  inspo: [
    "Board, Post look, Video look, Voice and Media in one place",
    "“Learn my style” studies your references and website",
    "Upload up to 100 files at once",
  ],
  reddit: [
    "Finds conversations where your brand can help",
    "Drafts replies for you to approve",
    "Threads show up in your weekly report",
  ],
  video: [
    "12 video styles, each planned as a storyboard",
    "An automatic voiceover and background music",
    "Smart cuts and captions for your own clips",
  ],
  ugc: [
    "30 Reel formats: reviews, skits, interviews and more",
    "Choose a creator, product, script, emotion and length",
    "Instagram-style hook text on the video",
  ],
  posters: [
    "Your real product photo in a fresh scene every time",
    "Always in your brand's colours",
    "Carousels whose slides flow into each other",
  ],
  library: [
    "Every piece shown at its true shape",
    "Heart what you love and Mellox learns your team's taste",
  ],
  analytics: [
    "How all your social posts perform, even ones made outside Mellox",
    "An Ads and leads view from Google Ads and HubSpot",
    "Works without connecting Google",
  ],
};

const POSE: Record<string, MoxPose> = {
  ui: "stand",
  campaigns: "calendar",
  inspo: "write",
  reddit: "chat",
  video: "jump",
  ugc: "suit",
  posters: "shop",
  library: "thumbs",
  analytics: "think",
};

const STEP_MS = 6000;

export default function ShippedExplorer() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [seen, setSeen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // only run the autoplay while the section is on screen, and never for people who prefer reduced motion
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    // reduced motion: never observe, so `seen` stays false and nothing advances by itself
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pick = (i: number) => {
    setActive(i);
    setAuto(false); // the visitor took over
  };
  const next = () => setActive((a) => (a + 1) % SHOWN.length);

  const s = SHOWN[active];
  const Icon = s.icon;
  const running = auto && seen;

  return (
    <div ref={rootRef} className="m2x" data-reveal>
      <ol className="m2x-list" role="tablist" aria-label="What shipped in Mellox 2.0">
        {SHOWN.map((f, i) => {
          const FIcon = f.icon;
          const on = i === active;
          return (
            <li key={f.id} role="presentation">
              <button
                type="button"
                role="tab"
                id={`m2x-tab-${f.id}`}
                aria-selected={on}
                aria-controls="m2x-panel"
                className={`m2x-item${on ? " is-on" : ""}`}
                onClick={() => pick(i)}
              >
                <span className="m2x-num">{String(i + 1).padStart(2, "0")}</span>
                <FIcon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span className="m2x-name">{f.title}</span>
                {on && (
                  <span className="m2x-prog" aria-hidden="true">
                    <i
                      key={active}
                      style={{
                        animationDuration: `${STEP_MS}ms`,
                        animationPlayState: running ? "running" : "paused",
                      }}
                      onAnimationEnd={() => auto && next()}
                    />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      <div
        id="m2x-panel"
        role="tabpanel"
        aria-labelledby={`m2x-tab-${s.id}`}
        className="m2x-panel"
        onMouseEnter={() => setAuto(false)}
      >
        <div key={s.id} className="m2x-show">
          <div className="m2x-copy">
            <div className="m2x-head">
              <span className="m2-icon">
                <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="m2-badges">
                <span className="m2-badge">New</span>
                {s.beta && <span className="m2-badge m2-beta">Beta</span>}
              </span>
            </div>
            <h3>{s.title}</h3>
            <p className="m2x-lede">{s.text}</p>
            <ul className="m2x-points">
              {(HIGHLIGHTS[s.id] ?? s.points.slice(0, 3)).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <Link href={`/features/mellox-2#${s.id}`} className="m2x-more">
              See how it works <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="m2x-art" aria-hidden="true">
            <span className="m2x-orb" />
            <Mox pose={POSE[s.id] ?? "stand"} height={250} decorative float />
          </div>
        </div>
      </div>
    </div>
  );
}
