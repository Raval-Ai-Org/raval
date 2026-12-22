"use client";

import { useEffect, useRef, useState } from "react";
import { appUrlFor } from "@/marketing/lib/app-url";
import "./footer-ending.css";

/** The things Mox looks after, as labelled cursors drifting around the headline. */
const CURSORS = ["Posts", "Ads", "SEO", "Replies"] as const;
const EXAMPLES = ["yourbrand.com", "your-shop.com", "youragency.com"];
const RESTING = "Enter your brand website";

/**
 * The page's last word: a headline, one website box, and Mox peeking over the footer's edge, waving.
 * Mox is a looping video on white; "multiply" lets the grip fingers overlap the light floor below.
 */
export default function FooterEnding() {
  const [url, setUrl] = useState("");
  const [hint, setHint] = useState(RESTING);
  const video = useRef<HTMLVideoElement>(null);

  // Play only while Mox is on screen, and type example websites into the empty box.
  // On a night page the same film plays on black instead of white (night-pages.css blends the black away). The home
  // page ends in daylight, so it keeps the white one.
  const [night, setNight] = useState(false);
  // until the right film is chosen the first paint would show the white one on a dark page: keep it hidden until then
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () =>
      setNight(
        document.documentElement.hasAttribute("data-sky") &&
          !!video.current?.closest(".px.min-h-screen, .night-scope"),
      );
    sync();
    setReady(true);
    window.addEventListener("mx-sky", sync);
    return () => window.removeEventListener("mx-sky", sync);
  }, []);
  // a new source loads by itself, but has to be told to play again
  useEffect(() => {
    void video.current?.play().catch(() => {});
  }, [night]);

  useEffect(() => {
    const el = video.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let word = 0;
    let length = 0;
    let erasing = false;
    const type = () => {
      const full = EXAMPLES[word];
      length += erasing ? -1 : 1;
      setHint(full.slice(0, length) || " ");
      let wait = erasing ? 40 : 85;
      if (!erasing && length === full.length) {
        erasing = true;
        wait = 1600;
      } else if (erasing && length === 0) {
        erasing = false;
        word = (word + 1) % EXAMPLES.length;
        wait = 350;
      }
      timer = window.setTimeout(type, wait);
    };
    el.muted = true;
    const seen = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (entry.isIntersecting) {
          void el.play().catch(() => {});
          type();
        } else {
          el.pause();
        }
      },
      { rootMargin: "900px 0px" },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="ft-end">
      <div className="ft-curs" aria-hidden="true">
        {CURSORS.map((name) => (
          <span key={name} className={`ft-cur ft-cur-${name.toLowerCase()}`}>
            <svg viewBox="0 0 20 22">
              <path
                d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
            <em>{name}</em>
          </span>
        ))}
      </div>

      <div className="ft-cta">
        <h2>Ready to put your marketing on autopilot?</h2>
        <p>
          Join 350+ brands letting Mellox plan, create and publish for them, all from one workspace.
        </p>
      </div>

      <form
        className="ft-box"
        onSubmit={(e) => {
          e.preventDefault();
          window.location.assign(appUrlFor(url));
        }}
      >
        <input
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={hint}
          aria-label="Your website"
        />
        <div className="ft-box-row">
          <a href="/demo" className="ft-box-demo">
            Book a demo
          </a>
          <button type="submit" className="ft-box-go">
            Get started <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>

      <video
        ref={video}
        className="ft-mox"
        style={{ opacity: ready ? 1 : 0, transition: "opacity 0.4s ease" }}
        src={night ? "/Home/ending/mox-peek-night.mp4" : "/Home/ending/mox-peek.mp4"}
        poster={night ? "/Home/ending/mox-peek-night.webp" : "/Home/ending/mox-peek.webp"}
        width={876}
        height={702}
        muted
        loop
        playsInline
        // played from script a screen before it is reached; until then the poster stands in, so nothing of the film is
        // downloaded while the top of the page is still loading
        preload="none"
        aria-hidden="true"
      />
    </div>
  );
}

/** The small website box under the logo in the floor. */
export function FooterStart() {
  const [url, setUrl] = useState("");
  return (
    <form
      className="ft-start"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.assign(appUrlFor(url));
      }}
    >
      <input
        type="text"
        inputMode="url"
        autoComplete="url"
        spellCheck={false}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Enter your website"
        aria-label="Your website"
      />
      <button type="submit" aria-label="Get started">
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
