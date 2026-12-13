"use client";

import { useEffect, useState } from "react";
import "./hero-headline.css";

// the jobs Mox does, one pose each
const POSES = ["thumbs", "wave", "jump", "thinking", "calendar", "relax", "chat", "magnifier", "hearts", "rocket", "bags", "megaphone", "mail"];
const CHANGE_MS = 2400;

/**
 * Home hero headline: two still lines, with Mox changing pose on a tile beside their name.
 * The server draws the first pose; reduced-motion visitors keep it.
 */
export default function HeroHeadline() {
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false); // the first pose doesn't fade in on load

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // every pose up front (small images), so the tile never changes to an empty frame
    for (const pose of POSES) new Image().src = `/Home/mox-tile/${pose}.webp`;
    let now = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      now = (now + 1) % POSES.length;
      setAt(now);
      setTurned(true);
    }, CHANGE_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <h1 className="hero-h1 hh">
      <span className="hh-line">Your marketing team.</span>{" "}
      <span className="hh-line is-accent">
        <span className="hh-band">
          All in one{" "}
          <span className="hh-mox">
            <span className="hh-tile" aria-hidden="true">
              {/* one pose at a time: the poses have no background, so two stacked would show double */}
              <img
                key={at}
                className={turned ? "is-in" : undefined}
                src={`/Home/mox-tile/${POSES[at]}.webp`}
                alt=""
                width={256}
                height={256}
                fetchPriority={at === 0 ? "high" : undefined}
              />
            </span>
            Mox.
          </span>
        </span>
      </span>
    </h1>
  );
}
