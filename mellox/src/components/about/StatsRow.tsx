"use client";

import { Layers, LayoutGrid, Sparkles, Users, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const TICKS = 41;

type StatData = { to: number; suffix: string; label: string; Icon: LucideIcon; color: string };

// each number sits under its own dial: an icon in its colour, ringed by ticks that light up as the number counts, all of them at the full number
const STATS: StatData[] = [
  { to: 3500, suffix: "+", label: "Brands on Mellox", Icon: Users, color: "#b489d1" },
  { to: 4, suffix: "", label: "Marketing brains", Icon: Layers, color: "#0756e7" },
  { to: 3, suffix: "", label: "AI engines tracked", Icon: Sparkles, color: "#fe7032" },
  { to: 1, suffix: "", label: "Workspace", Icon: LayoutGrid, color: "#22c55e" },
];

/**
 * One big number. Scroll down and it counts up from zero; scroll back up and it counts down. Slide the cursor across it and it follows
 * your position from 0 to its full value; leave and it eases back.
 */
function Stat({ to, suffix, label, Icon, color }: StatData) {
  const root = useRef<HTMLLIElement>(null);
  const goal = useRef(to);
  const cur = useRef(0);
  const raf = useRef(0);
  const live = useRef(false);
  const base = useRef(0);
  const hover = useRef(false);
  const [v, setV] = useState(to);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    live.current = true;
    cur.current = 0;
    goal.current = 0;
    setV(0);
    const tick = () => {
      const d = goal.current - cur.current;
      if (Math.abs(d) < 0.01) {
        cur.current = goal.current;
        setV(goal.current);
        raf.current = 0;
        return;
      }
      cur.current += d * 0.09;
      setV(cur.current);
      raf.current = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf.current) raf.current = requestAnimationFrame(tick);
    };
    (el as HTMLLIElement & { _kick?: () => void })._kick = kick;
    // scrolling down counts the number up, scrolling back up counts it down; leaving off the bottom resets it so it can count up again
    let inView = false;
    let lastY = window.scrollY;
    const setBase = (n: number) => {
      base.current = n;
      if (!hover.current) {
        goal.current = n;
        kick();
      }
    };
    const io = new IntersectionObserver(
      (es) => {
        inView = es[0].isIntersecting;
        if (inView) {
          if (window.scrollY >= lastY) setBase(to);
        } else {
          const r = es[0].boundingClientRect;
          setBase(r.top > 0 ? 0 : to);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (!inView || Math.abs(dy) < 2) return;
      setBase(dy > 0 ? to : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [to]);

  const kick = () => (root.current as (HTMLLIElement & { _kick?: () => void }) | null)?._kick?.();
  const move = (e: React.PointerEvent<HTMLLIElement>) => {
    if (!live.current || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    hover.current = true;
    goal.current = to * p;
    setActive(true);
    kick();
  };
  const leave = () => {
    if (!live.current) return;
    hover.current = false;
    goal.current = base.current;
    setActive(false);
    kick();
  };

  return (
    <li ref={root} data-reveal data-active={active ? "" : undefined} onPointerMove={move} onPointerLeave={leave}>
      <i className="ab-knob" style={{ ["--c" as string]: color }} aria-hidden="true">
        <svg viewBox="0 0 92 92">
          {Array.from({ length: TICKS }, (_, k) => (
            <line key={k} x1="46" y1="2" x2="46" y2={k % 5 === 0 ? 13 : 10} transform={`rotate(${-135 + k * 6.75} 46 46)`} className={k < (v / to) * TICKS ? "on" : ""} />
          ))}
        </svg>
        <span className="ab-knob-face">
          <Icon size={24} strokeWidth={2} />
        </span>
      </i>
      <b aria-label={`${to.toLocaleString("en-US")}${suffix}`}>
        <span aria-hidden="true">
          {Math.round(v).toLocaleString("en-US")}
          {suffix}
        </span>
      </b>
      <span>{label}</span>
    </li>
  );
}

export default function StatsRow() {
  return (
    <section className="ab-nums" aria-label="Mellox in numbers">
      <ul>
        {STATS.map((s) => (
          <Stat key={s.label} {...s} />
        ))}
      </ul>
    </section>
  );
}
