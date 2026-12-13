"use client";

import { useEffect, useRef, useState } from "react";

// Every visit starts here and climbs while the meter is on screen (the owner's choice, 2026-12-12). It is a display,
// not a count read from the app: replace it with a real figure when one is available.
const START = 575_802;

const fmt = (n: number) => n.toLocaleString("en-US");

export default function ContentMeter() {
  const root = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState({ now: START, before: START });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let timer = 0;
    // uneven steps at uneven times, the way real work arrives
    const next = () => {
      timer = window.setTimeout(
        () => {
          const step = 1 + Math.floor(Math.random() * 6);
          setCount((c) => ({ now: c.now + step, before: c.now }));
          next();
        },
        900 + Math.random() * 1500,
      );
    };
    const io = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting) next();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const now = fmt(count.now);
  const before = fmt(count.before);

  return (
    <div ref={root} className="cm">
      <p className="cm-num">
        <span className="cm-sr">{`Over ${fmt(START)}`}</span>
        <span aria-hidden="true" className="cm-digits">
          <span>+</span>
          {[...now].map((ch, i) =>
            // only a digit that changed rolls: the old one leaves upwards as the new one arrives
            ch === before[i] ? (
              <span key={i}>{ch}</span>
            ) : (
              <span key={`${i}-${count.now}`} className="cm-slot">
                <span className="cm-roll" style={{ animationDelay: `${(now.length - 1 - i) * 45}ms` }}>
                  <span>{before[i]}</span>
                  <span>{ch}</span>
                </span>
              </span>
            ),
          )}
        </span>
      </p>
      <p className="cm-label">content created</p>
    </div>
  );
}
