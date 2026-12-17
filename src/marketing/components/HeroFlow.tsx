"use client";

import { useEffect, useRef, useState } from "react";
import "./hero-flow.css";

/*
 * The hero's one picture of what Mellox does (after Wispr Flow's dictation strip):
 * the loose words of a brand's website curl in from the left, pass through Mox, and leave on the right
 * as a ribbon of finished work, each piece ready for a yes. Chips above Mox name what was just made.
 * Pure decoration: the same story is told in words by the headline and the line under it.
 */

// what Mox reads: the raw parts of a website, lower case and loose like notes
const IN = "yourbrand.com   about us   our products   prices   reviews   opening hours   photos   contact   ";
// what comes out: finished pieces, each waiting for an OK
const OUT = ["Instagram post ready", "Google ad ready", "Reply to @sara ready", "Carousel ready", "Blog post ready", "SEO fix ready"];
const COPIES = 6;

// the story in order: read, make, then hand it to the person
const CHIPS = ["Reading your site", "Post made", "Ad written", "Comment answered", "Waiting for your OK"];
const POSES = ["magnifier", "thumbs", "megaphone", "chat", "calendar"];
const CHIP_MS = 2200;

// px per second along each path
const SPEED_IN = 46;
const SPEED_OUT = 62;

export default function HeroFlow() {
  const svgRef = useRef<SVGSVGElement>(null);
  const inRef = useRef<SVGTextPathElement>(null);
  const outRef = useRef<SVGTextPathElement>(null);
  const [chip, setChip] = useState(0);

  // the two streams: each text is several copies of one run; moving by exactly one run's length loops without a seam
  useEffect(() => {
    const svg = svgRef.current;
    const tin = inRef.current;
    const tout = outRef.current;
    if (!svg || !tin || !tout) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const runOf = (el: SVGTextPathElement) => {
      const text = el.parentElement as unknown as SVGTextElement | null;
      const total = text?.getComputedTextLength?.() ?? 0;
      return total > 0 ? total / COPIES : 0;
    };
    let runIn = runOf(tin);
    let runOut = runOf(tout);
    // the fonts may land after the first measure
    document.fonts?.ready.then(() => {
      runIn = runOf(tin);
      runOut = runOf(tout);
    });

    const place = (t: number) => {
      if (runIn) tin.setAttribute("startOffset", String(-runIn + ((t * SPEED_IN) % runIn)));
      if (runOut) tout.setAttribute("startOffset", String(-runOut + ((t * SPEED_OUT) % runOut)));
    };
    place(0);
    if (still) return;

    let frame = 0;
    let visible = true;
    let last = performance.now();
    let clock = 0;
    const tick = (now: number) => {
      // a hidden tab or a scrolled-away hero doesn't move the clock, so nothing jumps on return
      clock += Math.min(now - last, 64) / 1000;
      last = now;
      place(clock);
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !document.hidden) start();
      else stop();
    });
    io.observe(svg);
    const onVis = () => (document.hidden || !visible ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // one chip at a time over Mox, with a matching pose
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const pose of POSES) new Image().src = `/Home/mox-tile/${pose}.webp`;
    const timer = window.setInterval(() => {
      if (!document.hidden) setChip((c) => (c + 1) % CHIPS.length);
    }, CHIP_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="hf" aria-hidden="true">
      <svg ref={svgRef} className="hf-svg" viewBox="0 0 1440 170" preserveAspectRatio="xMidYMid slice">
        <defs>
          {/* in: a loose curl hanging under the line, like a thought wandering in */}
          <path
            id="hf-in"
            d="M -80 112 C 120 138, 250 30, 380 46 C 478 58, 488 150, 420 150 C 350 150, 352 52, 476 50 C 566 50, 600 64, 660 64"
          />
          {/* out: a clean ribbon rising away to the right */}
          <path id="hf-out" d="M 780 64 C 900 64, 1000 58, 1120 46 C 1250 34, 1360 16, 1520 0" />
        </defs>

        <text className="hf-in">
          <textPath ref={inRef} href="#hf-in" startOffset="0">
            {IN.repeat(COPIES)}
          </textPath>
        </text>

        <use href="#hf-out" className="hf-ribbon" />
        <text className="hf-out" dy="5.5">
          <textPath ref={outRef} href="#hf-out" startOffset="0">
            {Array.from({ length: COPIES }, () => OUT)
              .flat()
              .map((item, i) => (
                <tspan key={i}>
                  <tspan className="hf-tick">✓</tspan> {item}
                  {"      "}
                </tspan>
              ))}
          </textPath>
        </text>
      </svg>

      {/* Mox in the middle, where the words turn into work */}
      <div className="hf-core">
        <span key={chip} className={chip === CHIPS.length - 1 ? "hf-chip is-ask" : "hf-chip"}>
          <i>{chip === 0 ? "…" : "✓"}</i>
          {CHIPS[chip]}
        </span>
        <span className="hf-pill">
          <span className="hf-mox">
            <img key={chip} src={`/Home/mox-tile/${POSES[chip]}.webp`} alt="" width={256} height={256} />
          </span>
          <span className="hf-bars">
            {Array.from({ length: 9 }, (_, i) => (
              <b key={i} style={{ animationDelay: `${(i * 137) % 900}ms` }} />
            ))}
          </span>
        </span>
      </div>

      {/* what each end is, so the strip reads at a glance */}
      <span className="hf-cap is-in">Your website</span>
      <span className="hf-cap is-out">
        Ready for your OK <i>✓</i>
      </span>

      {/* narrow screens cut the strip's sides (and its captions), so the same three steps sit under it */}
      <p className="hf-key">
        Your website <span>→</span> Mox <span>→</span> Ready for your OK
      </p>
    </div>
  );
}
