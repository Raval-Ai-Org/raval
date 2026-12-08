"use client";

import { useEffect, useRef } from "react";
import { BarChart3, Globe2, Plug, Send, Sparkles, Users } from "lucide-react";
import { prefersStaticMotion } from "@/marketing-v2/lib/motion";
import "./stats-reveal.css";

// Facts that already appear elsewhere on the site: the brand count, the logos on the hub, the four brains, the engines on the
// AI-search screen and the channels Mellox publishes to.
type Logo = { src: string; alt: string; invert?: boolean };
type Art =
  | { kind: "faces"; extra: string }
  | { kind: "logos"; items: Logo[]; extra?: string }
  | { kind: "brains"; items: { icon: string; color: string; alt: string }[] };

const lg = (src: string, alt: string, invert = false): Logo => ({ src, alt, invert });

const CARDS: {
  key: string;
  label: string;
  to: number;
  suffix: string;
  text: string;
  tone: "light" | "mint" | "lime" | "sky";
  Icon: typeof Users;
  pos: string;
  art: Art;
}[] = [
  {
    key: "brands",
    label: "Brands growing with Mellox",
    to: 3500,
    suffix: "+",
    text: "Teams planning and publishing with Mox.",
    tone: "light",
    Icon: Users,
    pos: "tl",
    art: { kind: "faces", extra: "+" },
  },
  {
    key: "integrations",
    label: "Integrations",
    to: 30,
    suffix: "+",
    text: "AI engines, social channels and work tools.",
    tone: "mint",
    Icon: Plug,
    pos: "tr",
    art: {
      kind: "logos",
      items: [
        lg("/logos/slack.webp", "Slack"),
        lg("/logos/canva.webp", "Canva"),
        lg("/logos/hubspot.svg", "HubSpot"),
        lg("/llms/google.svg", "Google"),
      ],
      extra: "+",
    },
  },
  {
    key: "brains",
    label: "Marketing brains",
    to: 4,
    suffix: "",
    text: "Brand, customer, market and competitor.",
    tone: "lime",
    Icon: Sparkles,
    pos: "bl",
    art: {
      kind: "brains",
      items: [
        { icon: "/brains/brand.svg", color: "#b489d1", alt: "Brand" },
        { icon: "/brains/customer.svg", color: "#0756e7", alt: "Customer" },
        { icon: "/brains/market.svg", color: "#fe7032", alt: "Market" },
        { icon: "/brains/competitor.svg", color: "#ee3445", alt: "Competitor" },
      ],
    },
  },
  {
    key: "engines",
    label: "AI engines tracked",
    to: 5,
    suffix: "",
    text: "See how each one talks about you.",
    tone: "sky",
    Icon: Globe2,
    pos: "bc",
    art: {
      kind: "logos",
      items: [
        lg("/llms/openai.svg", "ChatGPT"),
        lg("/llms/claude.svg", "Claude"),
        lg("/llms/gemini.svg", "Gemini"),
        lg("/llms/perplexity.svg", "Perplexity"),
      ],
      extra: "+",
    },
  },
  {
    key: "channels",
    label: "Channels published to",
    to: 7,
    suffix: "",
    text: "One post, every channel.",
    tone: "light",
    Icon: Send,
    pos: "br",
    art: {
      kind: "logos",
      items: [
        lg("/llms/instagram.svg", "Instagram"),
        lg("/llms/facebook.svg", "Facebook"),
        lg("/llms/linkedin.svg", "LinkedIn"),
        lg("/llms/x.svg", "X", true),
      ],
      extra: "+",
    },
  },
];

function CardArt({ art }: { art: Art }) {
  if (art.kind === "faces")
    return (
      <div className="st-art st-faces" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <img
            key={n}
            src={`/Home/avatar-${n}.webp`}
            alt=""
            width={40}
            height={40}
            loading="lazy"
          />
        ))}
        <b>{art.extra}</b>
      </div>
    );
  if (art.kind === "brains")
    return (
      <div className="st-art st-brains" aria-hidden="true">
        {art.items.map((b) => (
          <span key={b.alt} title={b.alt}>
            <i
              style={{
                background: b.color,
                maskImage: `url(${b.icon})`,
                WebkitMaskImage: `url(${b.icon})`,
              }}
            />
          </span>
        ))}
      </div>
    );
  return (
    <div className="st-art st-logos">
      {art.items.map((l) => (
        <span key={l.alt} title={l.alt} className={l.invert ? "is-invert" : undefined}>
          <img src={l.src} alt={l.alt} width={20} height={20} loading="lazy" />
        </span>
      ))}
      {art.extra && <b>{art.extra}</b>}
    </div>
  );
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/**
 * "By the numbers": five cards around a heading. As you scroll through the pinned stage each card grows out of the middle of the
 * heading and slides to its place, fully bright, and its number counts up.
 */
export default function StatsReveal() {
  const trackRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const numRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const still = prefersStaticMotion();
    let live = false;
    let raf = 0;
    // where each card has to travel from: the middle of the heading
    const off: [number, number][] = CARDS.map(() => [0, 0]);

    const show = (i: number, r: number) => {
      const c = cardRefs.current[i];
      const n = numRefs.current[i];
      if (!c) return;
      const [dx, dy] = off[i];
      // out of the heading's centre: tiny at first, growing as it slides to its place, bright the whole way
      c.style.transform = `translate3d(${(dx * (1 - r)).toFixed(1)}px, ${(dy * (1 - r)).toFixed(1)}px, 0) scale(${r.toFixed(4)})`;
      c.style.opacity = Math.min(1, r * 5).toFixed(3);
      if (n) n.textContent = fmt(CARDS[i].to * r);
    };

    const measure = () => {
      const pin = pinRef.current;
      if (!pin) return;
      const cx = pin.clientWidth / 2;
      const cy = pin.clientHeight * 0.46;
      cardRefs.current.forEach((c, i) => {
        if (!c) return;
        off[i] = [cx - (c.offsetLeft + c.offsetWidth / 2), cy - (c.offsetTop + c.offsetHeight / 2)];
      });
    };

    const layout = () => {
      live = !still && window.innerWidth > 900;
      track.classList.toggle("is-live", live);
      if (live) measure();
      else {
        cardRefs.current.forEach((c, i) => {
          if (!c) return;
          c.style.transform = c.style.opacity = "";
          const n = numRefs.current[i];
          if (n) n.textContent = fmt(CARDS[i].to);
        });
      }
    };

    const paint = () => {
      raf = 0;
      if (!live) return;
      const r = track.getBoundingClientRect();
      const travel = r.height - window.innerHeight;
      const p = travel > 0 ? clamp(-r.top / travel) : 0;
      // the cards start one after another and all land before the end, so the finished picture holds for a moment
      CARDS.forEach((_, i) => show(i, ease(clamp((p - i * 0.09) / 0.42))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onResize = () => {
      layout();
      paint();
    };

    layout();
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="stats" aria-labelledby="st-title" className="st relative z-[1]">
      <div className="st-track" ref={trackRef}>
        <div className="st-pin" ref={pinRef}>
          <div className="st-head">
            <span className="st-pill">
              <BarChart3 size={15} aria-hidden="true" />
              By the numbers
            </span>
            <h2 id="st-title">Built to grow your brand, everywhere.</h2>
            <p>Everything Mellox runs on, at a glance.</p>
          </div>

          {CARDS.map((c, i) => (
            <div
              key={c.key}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={`st-card st-${c.pos} is-${c.tone}`}
            >
              <div className="st-top">
                <span>{c.label}</span>
                <i aria-hidden="true">
                  <c.Icon size={18} strokeWidth={2} />
                </i>
              </div>
              <CardArt art={c.art} />
              <div className="st-bottom">
                <b>
                  <span
                    ref={(el) => {
                      numRefs.current[i] = el;
                    }}
                  >
                    {fmt(c.to)}
                  </span>
                  {c.suffix}
                </b>
                <p>{c.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
