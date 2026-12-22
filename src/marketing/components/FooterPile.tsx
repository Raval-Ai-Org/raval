"use client";

import { useEffect, useRef } from "react";

type Social = { label: string; href: string; icon: string };
type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  va: number;
  el: HTMLElement;
  drag: boolean;
  moved: boolean;
  tx: number;
  ty: number;
  dropped?: boolean;
};

const COLORS: Record<string, string> = {
  instagram: "#e1306c",
  linkedin: "#0a66c2",
  facebook: "#1877f2",
  youtube: "#ff0000",
  tiktok: "#0d1114",
  x: "#0d1114",
};
const WORDS = [
  "Mellox",
  "Autopilot",
  "Posts",
  "AEO",
  "Brand DNA",
  "Reels",
  "Replies",
  "Agency",
  "Stories",
  "Insights",
];
const SIZES = [30, 36, 42, 34, 46, 32, 40, 38, 44, 30];

/**
 * The social links as big round buttons that drop into the bottom of the footer and pile up. Grab one and throw it. A small hand-written circle physics: gravity, walls, a floor and circle-to-circle
 * bumps. It goes to sleep once everything has settled. Reduced-motion visitors just get the settled pile.
 */
export default function FooterPile({ socials }: { socials: Social[] }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    let W = root.clientWidth;
    let H = root.clientHeight;
    const bodies: Body[] = Array.from(root.querySelectorAll<HTMLElement>("[data-b]")).map(
      (el, i) => {
        let r = Number(el.dataset.r);
        // phones: the same pile, about half the size, so it doesn't take over the screen
        if (W < 640) {
          const word = el.classList.contains("ft-fill");
          r = Math.round(r * (word ? 0.64 : 0.5));
          el.style.setProperty("--r", `${r}px`);
          if (word) el.style.fontSize = `${Math.max(8, Math.round(r * 0.36))}px`;
        }
        return {
          x: r + Math.random() * Math.max(1, W - 2 * r),
          y: -r - i * 74 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 2,
          vy: 0,
          r,
          a: Math.random() * 6,
          va: 0,
          el,
          drag: false,
          moved: false,
          tx: 0,
          ty: 0,
        };
      },
    );
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let calm = 0;
    let started = false;

    const render = () => {
      for (const b of bodies)
        b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)`;
    };

    const step = () => {
      let fastest = 0;
      for (const b of bodies) {
        if (b.drag) {
          const tx = Math.min(W - b.r, Math.max(b.r, b.tx));
          const ty = Math.min(H - b.r, Math.max(b.r, b.ty));
          b.vx = Math.max(-40, Math.min(40, (tx - b.x) * 0.4));
          b.vy = Math.max(-40, Math.min(40, (ty - b.y) * 0.4));
        } else {
          b.vy += 0.55;
          b.vx *= 0.996;
          b.va *= 0.99;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.a += b.va;
        if (b.x < b.r) {
          b.x = b.r;
          b.vx = Math.abs(b.vx) * 0.4;
        } else if (b.x > W - b.r) {
          b.x = W - b.r;
          b.vx = -Math.abs(b.vx) * 0.4;
        }
        if (b.y > H - b.r) {
          b.y = H - b.r;
          b.vy = b.vy > 2 ? -b.vy * 0.38 : 0;
          b.vx *= 0.95;
          b.va = b.vx / b.r;
        }
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const p = bodies[i];
            const q = bodies[j];
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const min = p.r + q.r;
            if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
            const d = Math.hypot(dx, dy);
            if (d >= min || d === 0) continue;
            const nx = dx / d;
            const ny = dy / d;
            const over = min - d;
            const mp = p.r * p.r;
            const mq = q.r * q.r;
            const wp = p.drag ? 0 : q.drag ? 1 : mq / (mp + mq);
            const wq = q.drag ? 0 : p.drag ? 1 : mp / (mp + mq);
            p.x -= nx * over * wp;
            p.y -= ny * over * wp;
            q.x += nx * over * wq;
            q.y += ny * over * wq;
            const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (vn < 0) {
              const imp = (-(1 + 0.3) * vn) / (1 / mp + 1 / mq);
              if (!p.drag) {
                p.vx -= (imp * nx) / mp;
                p.vy -= (imp * ny) / mp;
              }
              if (!q.drag) {
                q.vx += (imp * nx) / mq;
                q.vy += (imp * ny) / mq;
              }
            }
          }
        }
      }
      for (const b of bodies) {
        if (b.y > H - b.r) b.y = H - b.r;
        fastest = Math.max(fastest, Math.abs(b.vx) + Math.abs(b.vy), b.y < 0 ? 9 : 0);
      }
      return fastest;
    };

    // the physics always advances 60 steps a second, whatever the screen draws: the pile falls at the same speed
    // on a slow laptop and on a 144 Hz screen
    const STEP = 1000 / 60;
    let last = 0;
    let owed = 0;
    const loop = (now: number) => {
      raf = 0;
      owed = last ? Math.min(owed + now - last, STEP * 4) : STEP;
      last = now;
      if (owed < STEP - 1) {
        raf = requestAnimationFrame(loop);
        return;
      }
      let f = 0;
      while (owed >= STEP - 1) {
        f = step();
        owed -= STEP;
      }
      render();
      calm = f < 0.45 && !bodies.some((b) => b.drag) ? calm + 1 : 0;
      if (calm > 40) {
        for (const b of bodies) {
          b.vx = 0;
          b.vy = 0;
          b.va = 0;
        }
        return; // asleep until someone touches the pile
      }
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      calm = 0;
      if (raf || !started) return;
      last = 0;
      owed = 0;
      raf = requestAnimationFrame(loop);
    };
    const begin = () => {
      if (started) return;
      started = true;
      if (still) {
        for (let k = 0; k < 900; k++) step();
        render();
      } else wake();
    };

    render();
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && begin(), {
      threshold: 0.25,
    });
    io.observe(root);

    const ro = new ResizeObserver(() => {
      W = root.clientWidth;
      H = root.clientHeight;
      for (const b of bodies) b.x = Math.min(W - b.r, Math.max(b.r, b.x));
      wake();
    });
    ro.observe(root);

    const local = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const cleanups: (() => void)[] = [];
    const grab = (b: Body) => {
      const el = b.el;
      let sx = 0;
      let sy = 0;
      const down = (e: PointerEvent) => {
        if (still) return;
        e.stopPropagation();
        const [x, y] = local(e);
        sx = x;
        sy = y;
        b.drag = true;
        b.moved = false;
        b.tx = x;
        b.ty = y;
        el.setPointerCapture(e.pointerId);
        el.classList.add("is-held");
        wake();
      };
      const move = (e: PointerEvent) => {
        if (!b.drag) return;
        const [x, y] = local(e);
        b.tx = x;
        b.ty = y;
        if (Math.hypot(x - sx, y - sy) > 6) b.moved = true;
      };
      const up = () => {
        if (!b.drag) return;
        b.drag = false;
        el.classList.remove("is-held");
        wake();
      };
      const click = (e: Event) => {
        if (b.moved) e.preventDefault();
        b.moved = false;
      };
      const noDrag = (e: Event) => e.preventDefault();
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("click", click);
      el.addEventListener("dragstart", noDrag);
      cleanups.push(() => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        el.removeEventListener("click", click);
        el.removeEventListener("dragstart", noDrag);
      });
    };
    bodies.forEach(grab);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      cleanups.forEach((c) => c());
    };
  }, []);

  // soft mix of links and filler words, so the pile is varied
  const filler = WORDS.map((w, i) => ({ w, r: SIZES[i], c: i % 4, k: i }));
  const items: (
    { kind: "s"; s: Social; extra: boolean } | { kind: "f"; f: (typeof filler)[number] }
  )[] = [];
  const all = socials;
  const max = Math.max(all.length, filler.length);
  for (let i = 0; i < max; i++) {
    if (filler[i]) items.push({ kind: "f", f: filler[i] });
    if (all[i]) items.push({ kind: "s", s: all[i], extra: i >= socials.length });
  }

  return (
    <div className="ft-pile" ref={box}>
      {items.map((it) =>
        it.kind === "s" ? (
          <a
            key={`${it.s.label}-${it.extra ? 2 : 1}`}
            data-b
            data-r="58"
            className="ft-ball ft-soc"
            href={it.s.href}
            target="_blank"
            rel="noopener noreferrer"
            {...(it.extra
              ? { "aria-hidden": true, tabIndex: -1 }
              : { "aria-label": `${it.s.label} (opens in a new tab)` })}
            draggable={false}
            style={{ "--r": "58px", "--c": COLORS[it.s.icon] ?? "#0d1114" } as React.CSSProperties}
          >
            <img
              loading="lazy"
              decoding="async"
              src={`/llms/${it.s.icon}.svg`}
              alt=""
              width={52}
              height={52}
              draggable={false}
            />
          </a>
        ) : (
          <span
            key={it.f.k}
            data-b
            data-r={it.f.r}
            aria-hidden="true"
            className={`ft-ball ft-fill c${it.f.c}`}
            style={
              { "--r": `${it.f.r}px`, fontSize: Math.round(it.f.r * 0.36) } as React.CSSProperties
            }
          >
            {it.f.w}
          </span>
        ),
      )}
    </div>
  );
}
