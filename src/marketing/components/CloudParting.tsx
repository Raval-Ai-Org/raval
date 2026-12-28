"use client";

import { useEffect } from "react";
import { isWeakDevice, STATIC_MOTION_QUERY } from "@/marketing/lib/motion";

/**
 * The hero clouds stir like smoke where the mouse passes.
 *
 * Each `.sky-cloud` picture gets a canvas twin of the same size that takes over its place and its CSS motion
 * (hero-scene.css). Where the pointer moves, the cloud thins (the cut fades back, so it heals) and the cloud that was
 * there comes off as soft wisps: they are carried along the pointer's direction, curl as they slow, spread out and
 * dissolve. The cloud is moved, not deleted.
 * All wisps are drawn on one layer as big as the whole stage (`.sky-wisps`), never on the cloud's own canvas: smoke
 * that flies further than its cloud would otherwise be cut off along that canvas's straight edges.
 * The loop only runs while something is moving, so a still mouse costs nothing.
 * Touch-first and reduced-motion visitors keep the plain pictures (STATIC_MOTION_QUERY): there is no hover there.
 */

type Cut = { x: number; y: number; r: number; life: number };
type Wisp = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  spin: number;
  a: number;
  life: number;
  ttl: number;
};
type Cloud = {
  box: HTMLElement;
  img: HTMLImageElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mirrored: boolean;
  alpha: Uint8ClampedArray | null; // the picture's own alpha, to know how much cloud each spot holds
  iw: number; // the canvas's size, which is the picture's
  ih: number;
  cuts: Cut[];
};

const WISP_SCALE = 0.5; // smoke is soft, so the stage-sized layer is drawn at half size
const HEAL_S = 2.6; // how long a stirred spot takes to fill back in
const CUT_R = 0.085; // stirred area radius, as a share of the picture's width
const CUT_STRENGTH = 0.5;
const WISP_S = 2.1; // how long a wisp lives
const MAX_WISPS = 520;

/** A soft white puff, drawn once and stamped for every wisp. */
function makeSprite() {
  const s = document.createElement("canvas");
  s.width = s.height = 96;
  const g = s.getContext("2d")!;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(250,252,255,0.75)");
  grad.addColorStop(0.7, "rgba(240,246,252,0.28)");
  grad.addColorStop(1, "rgba(240,246,252,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return s;
}

export default function CloudParting() {
  useEffect(() => {
    if (window.matchMedia(STATIC_MOTION_QUERY).matches || isWeakDevice()) return;

    const stage = document.querySelector<HTMLElement>(".sky-stage");
    if (!stage) return;
    const layer = document.createElement("canvas");
    layer.className = "sky-wisps";
    layer.setAttribute("aria-hidden", "true");
    const smoke = layer.getContext("2d");
    if (!smoke) return;

    const sprite = makeSprite();
    const clouds: Cloud[] = [];
    let wisps: Wisp[] = []; // in the stage's own css pixels
    let raf = 0;
    let last = 0;

    const size = (c: Cloud) => {
      const w = c.box.clientWidth;
      if (!w) return;
      const ratio = c.img.naturalHeight / c.img.naturalWidth || 0.58;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.iw = Math.min(c.img.naturalWidth || 1200, Math.round(w * dpr));
      c.ih = Math.round(c.iw * ratio);
      c.canvas.width = c.iw;
      c.canvas.height = c.ih;
      // the picture's alpha at canvas size, read once (same-origin picture)
      const off = document.createElement("canvas");
      off.width = c.iw;
      off.height = c.ih;
      const o = off.getContext("2d", { willReadFrequently: true });
      if (o) {
        o.drawImage(c.img, 0, 0, c.iw, c.ih);
        try {
          c.alpha = o.getImageData(0, 0, c.iw, c.ih).data;
        } catch {
          c.alpha = null;
        }
      }
      c.cuts = [];
    };

    const sizeLayer = () => {
      layer.width = Math.round(stage.clientWidth * WISP_SCALE);
      layer.height = Math.round(stage.clientHeight * WISP_SCALE);
      wisps = [];
    };

    /** How much cloud the picture holds at a canvas point, 0..1. */
    const density = (c: Cloud, x: number, y: number) => {
      if (!c.alpha) return 0.6;
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= c.iw || iy >= c.ih) return 0;
      return c.alpha[(iy * c.iw + ix) * 4 + 3] / 255;
    };

    const draw = (c: Cloud) => {
      const { ctx, canvas } = c;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(c.img, 0, 0, c.iw, c.ih);
      if (c.cuts.length) {
        ctx.globalCompositeOperation = "destination-out";
        for (const p of c.cuts) {
          const r = p.r;
          const a = CUT_STRENGTH * p.life * p.life;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, `rgba(0,0,0,${a})`);
          g.addColorStop(0.6, `rgba(0,0,0,${a * 0.4})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }
    };

    const drawWisps = () => {
      smoke.setTransform(1, 0, 0, 1, 0, 0);
      smoke.clearRect(0, 0, layer.width, layer.height);
      smoke.setTransform(WISP_SCALE, 0, 0, WISP_SCALE, 0, 0);
      for (const w of wisps) {
        const age = 1 - w.life / w.ttl; // 0 → 1
        const fadeIn = Math.min(1, age * 7);
        smoke.globalAlpha = w.a * fadeIn * Math.pow(w.life / w.ttl, 1.4);
        smoke.drawImage(sprite, w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
      }
      smoke.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      let alive = false;
      const t = now / 1000;
      for (const c of clouds) {
        if (!c.cuts.length) continue;
        for (const p of c.cuts) {
          p.life -= dt / HEAL_S;
          p.r *= 1 + dt * 0.18;
        }
        c.cuts = c.cuts.filter((p) => p.life > 0);
        draw(c);
        if (c.cuts.length) alive = true;
      }
      if (wisps.length) {
        const drag = Math.exp(-dt * 1.5);
        for (const w of wisps) {
          // curl: turn the velocity a little, with a slow wobble, so the wisps swirl like smoke
          const turn = (w.spin + Math.sin(t * 1.7 + w.x * 0.013) * 0.6) * dt;
          const cos = Math.cos(turn);
          const sin = Math.sin(turn);
          const vx = w.vx * cos - w.vy * sin;
          const vy = w.vx * sin + w.vy * cos;
          w.vx = vx * drag;
          w.vy = vy * drag - 6 * dt; // a slight lift, warm air
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.r += w.grow * dt;
          w.life -= dt;
        }
        wisps = wisps.filter((w) => w.life > 0);
        drawWisps();
        if (wisps.length) alive = true;
      }
      raf = alive ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    let lastX = -1;
    let lastY = -1;
    let lastT = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const { clientX: x, clientY: y } = e;
      const now = e.timeStamp || performance.now();
      const dtMs = Math.max(8, now - lastT);
      const hasLast = lastX >= 0 && now - lastT < 120;
      const mvx = hasLast ? ((x - lastX) / dtMs) * 1000 : 0; // css px per second
      const mvy = hasLast ? ((y - lastY) / dtMs) * 1000 : 0;
      const dist = hasLast ? Math.hypot(x - lastX, y - lastY) : 0;
      const steps = Math.min(8, Math.max(1, Math.round(dist / 18)));

      const s0 = stage.getBoundingClientRect();
      for (const c of clouds) {
        const r = c.canvas.getBoundingClientRect();
        if (!r.width || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
        const k = c.canvas.width / r.width; // css px → canvas px
        const faded = Number(getComputedStyle(c.box).opacity); // thinner once the cloud is leaving
        let touched = false;
        for (let step = 1; step <= steps; step++) {
          const px = hasLast ? lastX + ((x - lastX) * step) / steps : x;
          const py = hasLast ? lastY + ((y - lastY) * step) / steps : y;
          let cx = (px - r.left) * k;
          if (c.mirrored) cx = c.canvas.width - cx;
          const cy = (py - r.top) * k;
          const d = density(c, cx, cy);
          if (d < 0.06) continue;
          touched = true;
          c.cuts.push({ x: cx, y: cy, r: CUT_R * c.iw, life: 1 });
          // the cloud that was here comes off as wisps, carried by the pointer and spreading out
          const n = d > 0.5 ? 3 : 2;
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spread = 18 + Math.random() * 40;
            const carry = 0.22 + Math.random() * 0.2;
            const life = WISP_S * (0.7 + Math.random() * 0.5);
            wisps.push({
              x: px - s0.left + Math.cos(ang) * CUT_R * r.width * 0.4,
              y: py - s0.top + Math.sin(ang) * CUT_R * r.width * 0.4,
              vx: mvx * carry + Math.cos(ang) * spread,
              vy: mvy * carry + Math.sin(ang) * spread,
              r: r.width * (0.035 + Math.random() * 0.035),
              grow: r.width * (0.03 + Math.random() * 0.03),
              spin: (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 1.4),
              a: Math.min(0.5, 0.16 + d * 0.34) * faded,
              life,
              ttl: life,
            });
          }
        }
        if (!touched) continue;
        if (c.cuts.length > 80) c.cuts.splice(0, c.cuts.length - 80);
        if (wisps.length > MAX_WISPS) wisps.splice(0, wisps.length - MAX_WISPS);
        wake();
      }
      lastX = x;
      lastY = y;
      lastT = now;
    };
    const onLeave = () => {
      lastX = -1;
      lastY = -1;
    };

    const ready = (img: HTMLImageElement) =>
      img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => undefined);

    let cancelled = false;
    const boxes = Array.from(document.querySelectorAll<HTMLElement>(".sky-cloud"));
    Promise.all(
      boxes.map(async (box) => {
        const img = box.querySelector("img");
        if (!img) return;
        await ready(img);
        if (cancelled || !img.naturalWidth) return;
        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const mirrored = getComputedStyle(img).transform.startsWith("matrix(-1");
        const c: Cloud = { box, img, canvas, ctx, mirrored, alpha: null, iw: 0, ih: 0, cuts: [] };
        size(c);
        draw(c);
        box.appendChild(canvas);
        box.classList.add("is-parting");
        clouds.push(c);
      }),
    ).then(() => {
      if (cancelled) return;
      sizeLayer();
      stage.appendChild(layer);
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    });

    const onResize = () => {
      sizeLayer();
      drawWisps();
      for (const c of clouds) {
        size(c);
        draw(c);
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      layer.remove();
      for (const c of clouds) {
        c.canvas.remove();
        c.box.classList.remove("is-parting");
      }
    };
  }, []);

  return null;
}
