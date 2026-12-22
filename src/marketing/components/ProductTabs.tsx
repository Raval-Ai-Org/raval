"use client";

import { useEffect, useRef } from "react";
import { prefersStaticMotion } from "@/marketing/lib/motion";
import FloatCursors, { MOX_GREEN } from "./FloatCursors";
import {
  AnalyticsScreen,
  CalendarScreen,
  CampaignsScreen,
  InspoScreen,
  VisibilityScreen,
} from "./ProductScreens";
import "./product-tabs.css";

const CARDS = [
  {
    key: "calendar",
    title: "Plan a month in one click",
    text: "Pick how long and where to post. Mellox fills your calendar with drafts you approve.",
    from: "#b4f59a",
    to: "#4fdcc0",
    Screen: CalendarScreen,
    h: 520,
  },
  {
    key: "campaigns",
    title: "Launches, events and seasons",
    text: "Mellox suggests campaigns from your calendar and goal, then plans every post.",
    from: "#ffb877",
    to: "#ffe45c",
    Screen: CampaignsScreen,
    h: 640,
  },
  {
    key: "analytics",
    title: "See what is working",
    text: "Social, ads, website and search in one view, with what changed since last time.",
    from: "#72cdfb",
    to: "#8cf0a6",
    Screen: AnalyticsScreen,
    h: 640,
  },
  {
    key: "inspo",
    title: "Teach Mellox your look",
    text: "Pick the video and post styles you like, and every draft follows them.",
    from: "#c2a3ff",
    to: "#ff9fd2",
    Screen: InspoScreen,
    h: 640,
  },
  {
    key: "search",
    title: "Get found by AI",
    text: "See how ChatGPT, Claude and Perplexity read your site, then fix what blocks them.",
    from: "#5fe8b4",
    to: "#fde24a",
    Screen: VisibilityScreen,
    h: 620,
  },
] as const;

const N = CARDS.length;
const OFFSET = 18; // px each card sits lower than the one beneath it, so the edges of the deck show
const SCALE_DROP = 0.035; // how far a card steps back for every card that has slid over it
const DIM = 0.07; // and how much it darkens
const STICKY_TOP = 90; // px from the top of the screen where the deck pins
const PER_CARD = 0.6; // screens of scrolling it takes one card to slide into place
const SPRING = 15; // how quickly a card follows the scroll, per second; lower is softer
const HOLD = 0.2; // screens of scrolling the finished deck stays pinned before the section moves on

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Five cards in one pinned stage. Scrolling slides each card up over the last, and the older cards step back. Only when
 * the whole deck is stacked does the section scroll on. A spring chases the scroll position so the motion has weight.
 */
export default function ProductTabs() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const track = trackRef.current;
    const sticky = stickyRef.current;
    if (!track || !sticky) return;
    const still = prefersStaticMotion();

    let raf = 0;
    let pos = 0; // the spring's current progress
    let vel = 0;
    let target = 0;
    let live = false;

    const layout = () => {
      live = !still && window.innerWidth > 900;
      track.classList.toggle("is-live", live);
      // the screens are drawn 760 px wide; scale them to the card (the main screen is 53% of it)
      sticky.style.setProperty("--s", String((sticky.clientWidth * 0.53) / 760));
      if (!live) {
        track.style.height = "";
        cardRefs.current.forEach((c) => {
          if (c) c.style.transform = "";
        });
        return;
      }
      const vh = window.innerHeight;
      track.style.height = `${sticky.offsetHeight + OFFSET * (N - 1) + (N - 1) * PER_CARD * vh + HOLD * vh}px`;
    };

    const read = () => {
      if (!live) return;
      const vh = window.innerHeight;
      const scrolled = STICKY_TOP - track.getBoundingClientRect().top;
      target = clamp(scrolled / (PER_CARD * vh), 0, N - 1 + (HOLD * vh) / (PER_CARD * vh));
    };

    const paint = () => {
      const vh = window.innerHeight;
      const e = CARDS.map((_, i) => (i === 0 ? 1 : ease(clamp(pos - (i - 1)))));
      for (let i = 0; i < N; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        // how many cards have slid over this one
        let depth = 0;
        for (let j = i + 1; j < N; j++) depth += e[j];
        const y = i === 0 ? 0 : (1 - e[i]) * vh + i * OFFSET * e[i];
        card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${(1 - SCALE_DROP * depth).toFixed(4)})`;
        const shade = card.querySelector<HTMLElement>(".pt-shade");
        if (shade) shade.style.opacity = (DIM * depth).toFixed(4);
        if (e[i] > 0.25) card.classList.add("is-on"); // a screen plays its animation once, when its card arrives
      }
    };

    let last = 0;
    const frame = (now: number) => {
      // a spring with no wobble, worked out from the time that has passed: the same feel at 30, 60 or 144 frames a second
      const dt = Math.min(0.1, last ? Math.max(0, now - last) / 1000 : 0.016);
      last = now;
      const gap = pos - target;
      const pull = vel + SPRING * gap;
      const decay = Math.exp(-SPRING * dt);
      pos = target + (gap + pull * dt) * decay;
      vel = (vel - SPRING * pull * dt) * decay;
      const moving = Math.abs(target - pos) > 0.0005 || Math.abs(vel) > 0.005;
      if (!moving) {
        pos = target;
        vel = 0;
        last = 0;
      }
      paint();
      raf = moving ? requestAnimationFrame(frame) : 0;
    };

    const kick = () => {
      read();
      if (live && !raf) raf = requestAnimationFrame(frame);
    };

    layout();
    read();
    pos = target;
    if (live) paint();
    const onResize = () => {
      layout();
      kick();
    };
    // stacked down the page (phones, narrow windows): a screen plays its animation when it arrives, not all at once on load
    const seen =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (es) => {
              for (const e of es)
                if (e.isIntersecting && !live) {
                  e.target.classList.add("is-on");
                  seen?.unobserve(e.target);
                }
            },
            { threshold: 0.35 },
          )
        : null;
    cardRefs.current.forEach((c) => c && seen?.observe(c));
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(sticky);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      seen?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="product" aria-labelledby="pt-title" className="pt relative z-[1]">
      <div className="pt-head">
        <h2 id="pt-title">
          Plan, publish and measure, <span className="pt-hi">side by side.</span>
        </h2>
        <p>Ideas, posts, the calendar and results in one app, with Mellox doing the work.</p>
      </div>

      <div className="pt-track" ref={trackRef}>
        <div className="pt-sticky" ref={stickyRef}>
          {CARDS.map((t, i) => {
            const Screen = t.Screen;
            return (
              <div
                key={t.key}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="pt-panel"
                style={{ "--from": t.from, "--to": t.to, zIndex: i + 1 } as React.CSSProperties}
              >
                <div className="pt-copy">
                  <h3>{t.title}</h3>
                  <p>{t.text}</p>
                  {i === N - 1 && (
                    <a href="/signup" className="pt-cta">
                      Get started
                    </a>
                  )}
                </div>
                <div className="pt-ghost" aria-hidden="true" />
                <div className="pt-shade" aria-hidden="true" />
                <div className="pt-stage" aria-hidden="true">
                  <div className="pt-scale" style={{ height: t.h }}>
                    <Screen />
                  </div>
                  <FloatCursors
                    items={[
                      {
                        name: "Mellox",
                        color: MOX_GREEN,
                        path: ((i % 3) + 1) as 1 | 2 | 3,
                        delay: -i * 5,
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
