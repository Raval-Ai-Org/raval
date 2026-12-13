"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import "./hero-rotator.css";

/**
 * Home hero headline: "Mox [tile] helps you" stays put; the second line rolls through the jobs Mellox really does,
 * each with Mox in a matching pose on the tile.
 *
 * - The server renders the first line, so the page is complete without JavaScript and nothing shifts on hydration.
 * - The real <h1> is one fixed sentence for search engines and screen readers; the moving words are aria-hidden.
 * - Reduced-motion visitors keep the first line, still.
 * Every line must stay true to the product, and short (about 20 characters) so it fits one line on a phone.
 */

type Line = { text: string; pose: string };

export const HERO_LINES: readonly Line[] = [
  { text: "make your posts", pose: "thumbs" },
  { text: "design carousels", pose: "wave" },
  { text: "make short videos", pose: "jump" },
  { text: "write in your voice", pose: "thinking" },
  { text: "plan your week", pose: "calendar" },
  { text: "post on autopilot", pose: "relax" },
  { text: "reply to comments", pose: "chat" },
  { text: "get found on ChatGPT", pose: "magnifier" },
  { text: "fix your site for AI", pose: "thinking" },
  { text: "watch competitors", pose: "magnifier" },
  { text: "know your audience", pose: "hearts" },
  { text: "launch a product", pose: "rocket" },
  { text: "sell your products", pose: "bags" },
  { text: "run a campaign", pose: "megaphone" },
  { text: "get more leads", pose: "mail" },
  { text: "write your blog", pose: "wave" },
  { text: "find post ideas", pose: "thinking" },
  { text: "grow your audience", pose: "jump" },
  { text: "see what works", pose: "thumbs" },
  { text: "make ads that sell", pose: "megaphone" },
];

const ROTATE_MS = 4400;
const SWAP_MS = 900; // how long the outgoing line takes to leave

export default function HeroRotator() {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [turned, setTurned] = useState(false);
  const cur = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let out = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const from = cur.current;
      cur.current = (from + 1) % HERO_LINES.length;
      setPrev(from);
      setI(cur.current);
      setTurned(true);
      window.clearTimeout(out);
      out = window.setTimeout(() => setPrev(null), SWAP_MS + 100);
    }, ROTATE_MS);
    // every pose up front (13 small images, about 130 KB), so the tile never swaps to an empty frame
    for (const pose of new Set(HERO_LINES.map((l) => l.pose)))
      new Image().src = `/Home/mox-tile/${pose}.webp`;
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(out);
    };
  }, []);

  const line = HERO_LINES[i];
  const old = prev !== null ? HERO_LINES[prev] : null;

  return (
    <h1 className="hero-h1 hr">
      <span className="sr-only">
        Mellox, your AI marketing team, helps you make posts, reply to customers and get recommended
        by AI.
      </span>

      <span className="hr-l1" aria-hidden="true">
        Mox
        <span className="hr-tile">
          {old && old.pose !== line.pose && (
            <img
              key={`o${prev}`}
              className="hr-pose is-out"
              src={`/Home/mox-tile/${old.pose}.webp`}
              alt=""
              width={256}
              height={256}
            />
          )}
          <img
            key={`p${i}`}
            className={`hr-pose${old && old.pose !== line.pose ? " is-in" : ""}`}
            src={`/Home/mox-tile/${line.pose}.webp`}
            alt=""
            width={256}
            height={256}
            fetchPriority={i === 0 ? "high" : undefined}
          />
        </span>
        helps you
      </span>

      <span className="hr-l2" aria-hidden="true">
        <span className="hr-slot">
          {old && (
            <span key={`ot${prev}`} className="hr-text is-out">
              <Letters text={old.text} />
            </span>
          )}
          {/* every line after the first keeps "is-in" until it is replaced, so its letter animations run to the end */}
          <span key={`t${i}`} className={`hr-text${turned ? " is-in" : ""}`}>
            <Letters text={line.text} />
          </span>
        </span>
      </span>
    </h1>
  );
}

/** The line, one letter per span, so each letter can roll into place a beat after the one before (hero-rotator.css). */
function Letters({ text }: { text: string }) {
  return (
    <span
      className="hr-words"
      style={{ "--len": Math.max(1, Array.from(text).length - 1) } as CSSProperties}
    >
      {Array.from(text).map((ch, n) => (
        <span key={n} className="hr-ch" style={{ "--n": n } as CSSProperties}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </span>
  );
}
