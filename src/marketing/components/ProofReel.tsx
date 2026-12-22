"use client";

import { savesData } from "@/marketing/lib/motion";
import { useEffect, useRef } from "react";
import {
  Bookmark,
  ChevronUp,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  ThumbsUp,
  X,
} from "lucide-react";
import { WALL, type WallItem } from "@/marketing/lib/hero-wall";
import "./proof-reel.css";
import "./night.css";

/**
 * "Made by Mox": a headline, a curved reel of real posts and reels Mellox made (the wall in
 * /public/Home/wall, Mellox's own work) and four figures the site already states. Replaces the old Before / After
 * section, and like it turns the page below dark (night.css) once it is reached.
 *
 * The reel is laid out on a shallow cylinder: every card's turn, depth and size come from its distance to the centre,
 * written each frame while the section is on screen. Only the reels near the centre play. Reduced-motion visitors get
 * a still row they can scroll by hand.
 */

// The owner's chosen figures (2026-12-11). `value` counts up from 0, `suffix` sits after it, `label` above,
// `small` below. Each claim must be one Mellox can back up.
type Stat = { label: string; value: number; suffix: string; small: string };
const STATS: Stat[] = [
  { label: "Up to", value: 89, suffix: "%", small: "lower cost than\nan agency retainer" },
  { label: "Up to", value: 12, suffix: "x", small: "faster from idea\nto live campaign" },
  { label: "Up to", value: 23, suffix: "h", small: "of your week\nhanded back" },
  { label: "Up to", value: 56, suffix: "%", small: "more revenue on\nthe same ad spend" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** the number counts up from 0 the first time it scrolls into view (ease-out, so it slows into its value) */
function CountUp({ value, delay }: { value: number; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.textContent = "0";
    let raf = 0;
    let timer = 0;
    const DURATION = 2400;
    const run = () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / DURATION);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = fmt(value * eased);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(run, delay);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, delay]);
  return <span ref={ref}>{fmt(value)}</span>;
}

/**
 * Every card is dressed as a real post on a network (Instagram feed ad, LinkedIn ad, TikTok, Instagram Story) with a
 * picture or reel Mellox made inside. The handle is a stand-in ("yourbrand") and no like or view counts are shown:
 * the frames show where the work goes, they don't claim anyone's results.
 */
type Skin = "ig" | "li" | "tt" | "story";
type Card = {
  key: string;
  poster: string;
  video?: string;
  skin: Skin;
  cta: string;
  caption: string;
  full?: boolean;
};

const POST_SKINS: Skin[] = ["ig", "li"];
const REEL_SKINS: Skin[] = ["tt", "story"];
const CTAS = ["Shop now", "Learn more", "Get started", "Book now", "Order now", "Sign up"];
const CAPTIONS = [
  "New drop, made for the way you live.",
  "Your week, sorted in one place.",
  "Fresh this weekend. Come by.",
  "Three things nobody tells you.",
  "See what changed in 30 days.",
  "Made for people who love the details.",
];

/** one card per wall item: a reel plays, a post shows its first picture */
const RING = 14; // cards on the ring: 360 / 14 = 25.7 degrees apart
const CARDS: Card[] = (() => {
  let posts = 0;
  let reels = 0;
  return WALL.slice(0, RING).map((w: WallItem, i) => {
    const base = { cta: CTAS[i % CTAS.length], caption: CAPTIONS[i % CAPTIONS.length] };
    return w.kind === "video"
      ? { key: `v${i}`, poster: w.poster, video: w.src, skin: REEL_SKINS[reels++ % 2], ...base }
      : w.caption
        ? // a 4:5 post with its own words: the Instagram frame is the one with room to show it whole
          {
            key: `p${i}`,
            poster: w.slides[0],
            skin: "ig",
            full: true,
            cta: w.cta ?? base.cta,
            caption: w.caption,
          }
        : { key: `p${i}`, poster: w.slides[0], skin: POST_SKINS[posts++ % 2], ...base };
  });
})();

function Media({ c }: { c: Card }) {
  return c.video ? (
    <video
      className="pr-media"
      src={c.video}
      poster={c.poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  ) : (
    <img className="pr-media" src={c.poster} alt="" loading="lazy" decoding="async" />
  );
}

const Avatar = () => <span className="pr-av" aria-hidden="true" />;

function PostCard({ c }: { c: Card }) {
  if (c.skin === "ig")
    return (
      <>
        <div className="pr-head">
          <Avatar />
          <span className="pr-who">
            <b>yourbrand</b>
            <small>Sponsored</small>
          </span>
          <MoreHorizontal className="pr-dots" />
        </div>
        <div className="pr-pic">
          <Media c={c} />
        </div>
        <div className="pr-acts">
          <Heart />
          <MessageCircle />
          <Send />
          <Bookmark className="pr-end" />
        </div>
        <p className="pr-cap">
          <b>yourbrand</b> {c.caption}
        </p>
        <span className="pr-cta is-ig">{c.cta}</span>
      </>
    );
  if (c.skin === "li")
    return (
      <>
        <div className="pr-head">
          <Avatar />
          <span className="pr-who">
            <b>Your Brand</b>
            <small>Promoted</small>
          </span>
          <MoreHorizontal className="pr-dots" />
        </div>
        <p className="pr-cap is-li">{c.caption}</p>
        <div className="pr-pic">
          <Media c={c} />
        </div>
        <div className="pr-li-bar">
          <small>yourbrand.com</small>
          <span className="pr-cta is-li">{c.cta}</span>
        </div>
        <div className="pr-acts is-li">
          <span>
            <ThumbsUp />
            Like
          </span>
          <span>
            <MessageCircle />
            Comment
          </span>
          <span>
            <Repeat2 />
            Repost
          </span>
        </div>
      </>
    );
  if (c.skin === "tt")
    return (
      <>
        <Media c={c} />
        <div className="pr-shade" />
        <div className="pr-tt-top">
          <span>Following</span>
          <b>For You</b>
        </div>
        <div className="pr-tt-side" aria-hidden="true">
          <Avatar />
          <Heart />
          <MessageCircle />
          <Bookmark />
          <Send />
        </div>
        <div className="pr-tt-foot">
          <b>@yourbrand</b>
          <p>{c.caption}</p>
          <span className="pr-cta is-tt">{c.cta}</span>
        </div>
      </>
    );
  return (
    <>
      <Media c={c} />
      <div className="pr-shade" />
      <div className="pr-story-top">
        <div className="pr-bars">
          <i className="is-done" />
          <i className="is-on" />
          <i />
        </div>
        <div className="pr-head is-story">
          <Avatar />
          <span className="pr-who">
            <b>yourbrand</b>
            <small>Sponsored</small>
          </span>
          <MoreHorizontal className="pr-dots" />
          <X className="pr-dots" />
        </div>
      </div>
      <div className="pr-story-foot">
        <ChevronUp />
        <span className="pr-cta is-story">{c.cta}</span>
      </div>
    </>
  );
}

// The reel is a ring of cards seen from outside (the geometry of a drum): each card is 200 x 360, turned
// `i * 360 / RING` degrees about the vertical axis and pushed RADIUS px out, so the ones at the back are hidden and the
// ones at the sides turn away. The ring makes one turn every TURN_S seconds.
const RADIUS = 499;
const TURN_S = 45;
const DESIGN_W = 990; // the stage is drawn 990 x 420 and scaled to the width it is given
const DESIGN_PHONE_W = 600; // narrower on a phone, so the cards stay big and the ring's sides are cropped
const DESIGN_H = 420;

export default function ProofReel() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scaler = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const hearts = useRef<HTMLDivElement>(null);

  // the ring
  useEffect(() => {
    const el = root.current;
    const box = stage.current;
    const inner = scaler.current;
    const belt = ring.current;
    if (!el || !box || !inner || !belt) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // fit the 990 x 420 drawing to the stage width; the far-away perspective keeps the cards from stretching
    const fit = () => {
      const w = box.clientWidth;
      const scale = w / (w < 760 ? DESIGN_PHONE_W : DESIGN_W);
      // depth shrinks with the drawing too: with a flat scale() the front card kept its full depth, loomed larger
      // on a narrow screen and had its top and bottom cut off by the stage
      inner.style.transform = `scale3d(${scale}, ${scale}, ${scale})`;
      box.style.height = `${(DESIGN_H + 64) * scale}px`;
      box.style.perspective = `${w * 4.04}px`;
      box.style.setProperty("--pr-s", String(scale));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);

    const cards = Array.from(belt.children) as HTMLElement[];
    const videos = cards.map((c) => c.querySelector("video"));
    const step = 360 / cards.length;
    let angle = 0;
    let last = 0;
    let raf = 0;
    let visible = false;
    let nextHeart = 0;
    const light = savesData();

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!still) angle = (angle + (360 / TURN_S) * dt) % 360;
      belt.style.transform = `rotateY(${angle}deg)`;
      // the reels facing us play; the rest stay still. Nothing plays (or downloads) before the ring is on screen, and a
      // slow computer decodes only the one in front.
      const lite = !!box.closest("[data-lite]");
      cards.forEach((_, i) => {
        const v = videos[i];
        if (!v) return;
        const a = (((i * step + angle) % 360) + 360) % 360;
        const facing = visible && !light && Math.cos((a * Math.PI) / 180) > (lite ? 0.94 : 0.55);
        if (facing && v.paused) v.play().catch(() => undefined);
        else if (!facing && !v.paused) v.pause();
      });
      // now and then a heart floats up over the front of the ring
      if (!still && now > nextHeart && hearts.current) {
        nextHeart = now + 1400 + Math.random() * 1600;
        const h = document.createElement("i");
        h.className = "pr-heart";
        h.style.left = `${50 + (Math.random() - 0.5) * 22}%`;
        hearts.current.appendChild(h);
        window.setTimeout(() => h.remove(), 2600);
      }
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      } else {
        videos.forEach((v) => v?.pause());
      }
    });
    io.observe(box);
    frame(performance.now());

    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={root} className="pr" aria-labelledby="pr-title">
      <div className="pr-inner">
        <h2 id="pr-title" className="pr-title">
          Real posts. <span>Made by Mellox.</span>
        </h2>
      </div>

      <div ref={stage} className="pr-stage" aria-label="Posts and videos made with Mellox">
        <div ref={scaler} className="pr-scaler">
          <div ref={ring} className="pr-ring">
            {CARDS.map((c, i) => (
              <figure
                key={c.key}
                className={`pr-card is-${c.skin}${c.full ? " is-full" : ""}`}
                style={{
                  transform: `rotateY(${(i * 360) / CARDS.length}deg) translateZ(${RADIUS}px)`,
                }}
              >
                <PostCard c={c} />
              </figure>
            ))}
          </div>
        </div>
        <div ref={hearts} className="pr-hearts" aria-hidden="true" />
      </div>

      <dl className="pr-stats">
        {STATS.map((s, i) => (
          <div key={s.small}>
            <dt>
              <small>{s.label}</small>
              <span className="pr-num" aria-label={`${fmt(s.value)}${s.suffix}`}>
                <CountUp value={s.value} delay={i * 120} />
                {s.suffix}
              </span>
            </dt>
            <dd>{s.small}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
