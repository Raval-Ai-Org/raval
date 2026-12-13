"use client";

import { useEffect, useRef } from "react";
import Mox from "@/marketing/components/mox/Mox";
import { PILLARS, type MoxPose, type Pillar } from "@/marketing/lib/platform";
import "@/marketing/components/skip-link.css";
import { A, CHARTS, GrowthDash, SocialDash } from "./Dashboards";
import { KX, WEEKS, at, fmtK, xAt, yAt } from "./dash-data";
import GptScene, { GPT_QUESTION } from "./GptScene";
import { STAGES } from "./Stages";

/* Scroll-driven version of the platform section, built like the "We help enterprises…" intro:
   a tall section with a pinned stage, and one rAF-throttled scroll handler that writes transforms.

   Sequence (p = scroll progress through the section, 0..1):
     A  0.02–0.60  a horizontal timeline pans across ten live product windows, one per area of Mellox. Each window builds
                   itself (types, scans, schedules, counts) as it travels across the screen. A small Mellox orb at the top
                   right fills one segment per area.
     B  0.62–0.68  the timeline fades out
     C1 0.68–0.80  an AI assistant window: the question types itself, the answer streams in, Mellox is ranked #1
     C2 0.80–0.905 full-screen social analytics (no Mellox): KPIs, platform lines drawn by the scroll, a cursor reading them
     C3 0.905–1.00 full-screen growth overview: the Mellox logo marks the start, reach and AI citations climb

   Phones, touch devices, reduced motion and narrow screens never run this: CSS hides it and shows the static
   timeline instead (same media query as MOTION_QUERY below). Light and dark follow the site theme. */

export const MOTION_QUERY =
  "(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

const FLOW = [
  "brain",
  "studio",
  "campaigns",
  "autopilot",
  "chat",
  "publishing",
  "team",
  "experiments",
  "visibility",
  "analytics",
];
const STEPS = FLOW.map((id) => PILLARS.find((p) => p.id === id)).filter((p): p is Pillar =>
  Boolean(p),
);
const N = STEPS.length;

const T0 = 0.02; // the timeline starts moving
const T1 = 0.6; // and has fully arrived
const B0 = 0.62;
const B1 = 0.68;
const PS = [0.68, 0.8, 0.905, 1]; // start of each result scene
const MOX_STACK: MoxPose[] = ["wave", "think", "search"];

/* compact labels for the nodes on the timeline */
const LABEL: Record<string, string> = {
  brain: "Brain",
  studio: "Studio",
  campaigns: "Campaigns",
  autopilot: "Autopilot",
  chat: "Chat",
  publishing: "Publishing",
  team: "Team",
  experiments: "Experiments",
  visibility: "AI Visibility",
  analytics: "Analytics",
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** arc path for orb segment i of N, radius 92 in a 200 box */
function seg(i: number) {
  const gap = 5;
  const a0 = ((i * 360) / N - 90 + gap / 2) * (Math.PI / 180);
  const a1 = (((i + 1) * 360) / N - 90 - gap / 2) * (Math.PI / 180);
  const r = 92;
  const pt = (a: number) =>
    `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  return `M${pt(a0)}A${r} ${r} 0 0 1 ${pt(a1)}`;
}

/* ---- generic scroll animation: every [data-t] element plays between data-a and data-b of the given progress d ---- */
type Anim = {
  el: HTMLElement | SVGElement;
  t: string;
  a: number;
  b: number;
  to: number;
  pre: string;
  suf: string;
  dec: number;
  len: number;
  max: number;
};
const num = (el: Element, k: string, d = 0) => {
  const v = el.getAttribute(`data-${k}`);
  return v === null ? d : parseFloat(v);
};
function collect(root: Element): Anim[] {
  return Array.from(root.querySelectorAll<HTMLElement | SVGElement>("[data-t]")).map((el) => ({
    el,
    t: el.getAttribute("data-t") || "",
    a: num(el, "a"),
    b: num(el, "b", 1),
    to: num(el, "to"),
    pre: el.getAttribute("data-pre") || "",
    suf: el.getAttribute("data-suf") || "",
    dec: num(el, "dec"),
    len: num(el, "len"),
    max: num(el, "max", 1),
  }));
}
function play(
  list: Anim[],
  d: number,
  setText: (el: Element, key: string, v: string) => void,
  prefix: string,
) {
  list.forEach((m, i) => {
    const t = ease(clamp((d - m.a) / (m.b - m.a)));
    const s = (m.el as HTMLElement).style;
    switch (m.t) {
      case "fade":
        s.opacity = String(t);
        s.transform = `translate3d(0,${(1 - t) * 14}px,0)`;
        break;
      case "pop":
        s.opacity = String(t);
        s.transform = `scale(${0.6 + 0.4 * t})`;
        break;
      case "on":
        m.el.classList.toggle("is-on", d >= m.a);
        break;
      case "op":
        s.opacity = String(t * m.max);
        break;
      case "reveal":
        s.clipPath = `inset(-30% ${((1 - t) * 100).toFixed(2)}% -30% 0)`;
        break;
      case "draw":
        s.strokeDasharray = "1";
        s.strokeDashoffset = String(1 - t);
        break;
      case "arc":
        s.strokeDasharray = `${(m.len * t).toFixed(2)} 100`;
        break;
      case "sx":
        s.transform = `scaleX(${t})`;
        break;
      case "sy":
        s.transform = `scaleY(${t})`;
        break;
      case "count": {
        const v = m.to * t;
        const txt = m.dec ? v.toFixed(m.dec) : Math.round(v).toLocaleString("en-US");
        setText(m.el, `${prefix}${i}`, `${m.pre}${txt}${m.suf}`);
        break;
      }
    }
  });
}

export default function PlatformFlow() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage || !window.matchMedia(MOTION_QUERY).matches) return;

    const $ = <T extends Element>(sel: string, from: ParentNode = stage) =>
      Array.from(from.querySelectorAll<T>(sel));
    const one = <T extends Element>(sel: string, from: ParentNode = stage) =>
      from.querySelector<T>(sel)!;

    // act 1: the timeline of live windows, and the orb
    const track = one<HTMLElement>(".pfx-track");
    const cols = $<HTMLElement>(".pfx-col");
    const colAnims = cols.map((c) => collect(c));
    const arcs = $<SVGPathElement>(".pfx-arc");
    const ripples = $<HTMLElement>(".pfx-ripple");
    const hub = one<HTMLElement>(".pfx-hub");
    const hubGlow = one<HTMLElement>(".pfx-hub-glow");
    const hubMox = $<HTMLElement>(".pfx-hubmox");
    const intro = one<HTMLElement>(".pfx-intro");
    const eyebrow = one<HTMLElement>(".pfx-eyebrow");
    const hud = one<HTMLElement>(".pfx-hud");
    const hudNum = one<HTMLElement>(".pfx-hud strong");
    const bar = one<HTMLElement>(".pfx-prog i");
    const res = one<HTMLElement>(".pfx-res");

    // scene 1: the assistant window
    const gpt = one<HTMLElement>(".pfx-gpt");
    const gScroll = one<HTMLElement>("[data-scroll]", gpt);
    const gFlow = one<HTMLElement>("[data-flow]", gpt);
    const typed = one<HTMLElement>("[data-typed]", gpt);
    const ph = one<HTMLElement>("[data-ph]", gpt);
    const caret = one<HTMLElement>(".gpt-caret", gpt);
    const composer = one<HTMLElement>("[data-composer]", gpt);
    const bubble = one<HTMLElement>("[data-bubble]", gpt);
    const think = one<HTMLElement>("[data-think]", gpt);
    const newChat = one<HTMLElement>("[data-newchat]", gpt);
    const seqs = $<HTMLElement>("[data-seq]", gpt).map((el) => ({
      el,
      words: $<HTMLElement>("[data-w]", el),
      a: num(el, "a"),
      b: num(el, "b", 1),
      bottom: 0,
    }));
    const items = $<HTMLElement>("[data-item]", gpt).map((el) => ({
      el,
      a: num(el, "a"),
      tile: one<HTMLElement>("[data-tile]", el),
      bottom: 0,
    }));
    const fades = $<HTMLElement>("[data-fade]", gpt).map((el) => ({
      el,
      a: num(el, "a"),
      b: num(el, "b", 1),
    }));

    // scenes 2 and 3: the dashboards
    const dash1 = one<HTMLElement>(".pfx-d1");
    const dash2 = one<HTMLElement>(".pfx-d2");
    const anim1 = collect(dash1);
    const anim2 = collect(dash2);
    const clip = one<SVGRectElement>(".dg-clip", dash2);
    const charts = $<HTMLElement>(".dc[data-chart]").map((el) => ({
      el,
      cfg: CHARTS[(el.getAttribute("data-chart") as keyof typeof CHARTS) || "social"],
      x: one<HTMLElement>(".dc-x", el),
      dots: $<HTMLElement>(".dc-dot", el),
      cur: one<SVGElement>(".dc-cur", el),
      tip: one<HTMLElement>(".dc-tip", el),
      title: one<HTMLElement>("[data-tip='title']", el),
      vals: $<HTMLElement>("[data-tip]:not([data-tip='title'])", el),
    }));

    let L = 0;
    let raf = 0;
    let sizeKey = "";
    const last: Record<string, string> = {};
    const setText = (el: Element, key: string, v: string) => {
      if (last[key] !== v) {
        last[key] = v;
        el.textContent = v;
      }
    };

    // geometry of the timeline, measured once per size
    let base: number[] = []; // each window's centre when the track is not moved
    let travel = 0;
    const hubR = 100; // the orb is drawn 200px wide and scaled down to a small counter
    const lastK: number[] = cols.map(() => -1);
    let lastAct = -1;

    /** y of an element's bottom edge inside the chat flow (layout position, ignoring the scroll transform) */
    const bottomIn = (el: HTMLElement) => {
      let y = el.offsetHeight;
      let e: HTMLElement | null = el;
      while (e && e !== gFlow) {
        y += e.offsetTop;
        e = e.offsetParent as HTMLElement | null;
      }
      return y;
    };

    const layout = () => {
      const w = stage.clientWidth;
      base = cols.map((c) => c.offsetLeft + c.offsetWidth / 2);
      travel = Math.max(1, base[base.length - 1] - w * 0.3);
      lastK.fill(-1);
    };

    const measure = () => {
      const vh = window.innerHeight;
      sizeKey = `${window.innerWidth}x${vh}`;
      L = vh * 14;
      root.style.height = `${vh + L}px`;
      layout();
      seqs.forEach((s) => (s.bottom = bottomIn(s.el)));
      items.forEach((s) => (s.bottom = bottomIn(s.el)));
    };

    /** the cursor on a chart: follows the drawing line, then scrubs back through the data like a viewer would */
    const cursor = (c: (typeof charts)[number], d: number) => {
      const { drawA, drawB, series } = c.cfg;
      const head = ease(clamp((d - drawA) / (drawB - drawA)));
      const pos =
        d < drawB
          ? head
          : d < 0.74
            ? lerp(1, 0.52, ease((d - drawB) / (0.74 - drawB)))
            : lerp(0.52, 0.9, ease(clamp((d - 0.74) / 0.22)));
      const f = pos * (WEEKS - 1);
      const x = xAt(f);
      const show = String(ease(clamp((d - drawA) / 0.04)));
      c.x.style.opacity = show;
      c.x.style.left = `${x}%`;
      c.dots.forEach((dot, i) => {
        const s = series[i];
        dot.style.opacity = show;
        dot.style.left = `${x}%`;
        dot.style.top = `${yAt(at(s.v, f), s.max)}%`;
      });
      const top = series[0];
      c.cur.style.opacity = show;
      c.cur.style.left = `${x}%`;
      c.cur.style.top = `${yAt(at(top.v, f), top.max) + 3}%`;
      c.tip.style.opacity = show;
      c.tip.style.left = `${x}%`;
      c.tip.classList.toggle("is-flip", x > 62);
      setText(c.title, `${c.el.dataset.chart}-t`, `Week ${Math.round(f) + 1}`);
      c.vals.forEach((v, i) => {
        const s = series[i];
        const val = at(s.v, f);
        setText(
          v,
          `${c.el.dataset.chart}-v${i}`,
          s.unit === "k" ? fmtK(val) : String(Math.round(val)),
        );
      });
      return head;
    };

    const update = () => {
      raf = 0;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (sizeKey !== `${window.innerWidth}x${window.innerHeight}`) measure();
      const p = clamp(-root.getBoundingClientRect().top / L);

      /* ---- act 1: the timeline pans, every window builds as it travels across the screen ---- */
      const tp = clamp((p - T0) / (T1 - T0));
      const tx = -tp * travel;
      const b = ease(clamp((p - B0) / (B1 - B0)));
      const flow = 1 - b; // all of act 1 fades with this
      track.style.transform = `translate3d(${tx.toFixed(1)}px,0,0)`;
      track.style.opacity = String(flow);
      stage.style.setProperty("--gx", `${(-tx * 0.22).toFixed(1)}px`);

      let passed = 0;
      let act = 0;
      let actD = Infinity;
      cols.forEach((col, i) => {
        const x = base[i] + tx;
        const k = ease(clamp((w * 0.8 - x) / (w * 0.4)));
        if (k !== lastK[i]) {
          play(colAnims[i], k, setText, `c${i}`);
          lastK[i] = k;
        }
        const dist = Math.abs(x - w * 0.36);
        if (dist < actD) {
          actD = dist;
          act = i;
        }
        if (k >= 0.9) passed++;
        arcs[i].style.opacity = String(0.16 + 0.84 * ease(clamp((k - 0.8) / 0.2)));
        // a ripple on the orb as each window finishes
        const landAt = (base[i] - w * 0.4) / travel;
        const land = clamp((tp - landAt) / 0.045);
        ripples[i].style.opacity = land > 0 && land < 1 ? String((1 - land) * 0.8) : "0";
        ripples[i].style.transform = `scale(${0.7 + 1.5 * land})`;
      });
      if (act !== lastAct) {
        lastAct = act;
        stage.style.setProperty("--act", STEPS[act].color);
      }

      /* ---- the orb: a small live counter at the top right, one segment per finished window ---- */
      const small = { x: w * 0.945 - 165, y: h * 0.098 };
      hub.style.transform = `translate3d(${small.x - hubR}px,${small.y - hubR}px,0) scale(0.42)`;
      hub.style.width = hub.style.height = `${hubR * 2}px`;
      hub.style.opacity = String(flow);
      const pulse =
        Math.max(0, Math.sin((tp * N - Math.floor(tp * N)) * Math.PI)) * (tp > 0 && tp < 1 ? 1 : 0);
      hubGlow.style.transform = `scale(${1 + 0.06 * pulse})`;
      hubGlow.style.opacity = String(0.4 + 0.6 * clamp(passed / N));
      setText(hudNum, "hud", String(Math.min(passed, N)).padStart(2, "0"));
      hubMox.forEach((m, i) => (m.style.opacity = i === 1 ? "1" : "0"));

      // the headline the section opens with makes way for the windows
      intro.style.opacity = String(1 - ease(clamp(tp / 0.08)));
      intro.style.transform = `translate3d(${(-tp * 160).toFixed(1)}px,0,0)`;

      eyebrow.style.opacity = String(flow);
      hud.style.opacity = String(flow);
      bar.style.transform = `scaleX(${p})`;

      /* ---- scene 1: the assistant window ---- */
      const u1 = clamp((p - PS[0] - 0.012) / (PS[1] - PS[0] - 0.034));
      const gin = ease(clamp((p - (B0 + 0.03)) / 0.05));
      res.style.opacity = String(gin);
      res.style.visibility = p < PS[1] + 0.02 ? "visible" : "hidden";
      gpt.style.opacity = String(gin);
      gpt.style.transform = `translate3d(${(1 - gin) * 70}px,0,0)`;

      const sent = u1 >= 0.22;
      const typing = clamp(u1 / 0.2);
      const n = sent ? 0 : Math.ceil(typing * GPT_QUESTION.length);
      setText(typed, "typed", GPT_QUESTION.slice(0, n));
      ph.style.display = n === 0 && !(typing > 0 && !sent) ? "" : "none";
      caret.style.display = typing > 0 && !sent ? "" : "none";
      const bIn = ease(clamp((u1 - 0.22) / 0.03));
      bubble.style.opacity = String(bIn);
      bubble.style.transform = `translate3d(0,${(1 - bIn) * 16}px,0)`;
      newChat.style.opacity = String(bIn);
      composer.classList.toggle("is-busy", sent && u1 < 0.97);
      const th = ease(clamp((u1 - 0.26) / 0.02)) * (1 - ease(clamp((u1 - 0.34) / 0.02)));
      think.style.opacity = String(th);

      let bottom = sent ? bubble.offsetTop + bubble.offsetHeight : 0;
      seqs.forEach((s) => {
        const t = clamp((u1 - s.a) / (s.b - s.a));
        const shown = Math.ceil(t * s.words.length - 1e-6);
        s.words.forEach((wd, i) => (wd.style.opacity = i < shown ? "1" : "0"));
        if (t > 0) bottom = Math.max(bottom, s.bottom);
      });
      items.forEach((it) => {
        const t = ease(clamp((u1 - it.a) / 0.03));
        it.el.style.opacity = String(t);
        it.tile.style.transform = `scale(${0.6 + 0.4 * t})`;
        if (t > 0) bottom = Math.max(bottom, it.bottom);
      });
      fades.forEach((f) => (f.el.style.opacity = String(ease(clamp((u1 - f.a) / (f.b - f.a))))));
      // like the real thing, the conversation scrolls to keep the newest line in view
      gFlow.style.transform = `translate3d(0,${-Math.max(0, bottom + 28 - gScroll.clientHeight).toFixed(1)}px,0)`;

      /* ---- scenes 2 and 3: full-screen dashboards ---- */
      const in1 = ease(clamp((p - PS[1]) / 0.02));
      const in2 = ease(clamp((p - PS[2]) / 0.02));
      dash1.style.opacity = String(in1);
      dash1.style.visibility = in1 > 0.01 && p < PS[2] + 0.03 ? "visible" : "hidden";
      dash2.style.opacity = String(in2);
      dash2.style.visibility = in2 > 0.01 ? "visible" : "hidden";
      dash1.style.transform = `scale(${0.985 + 0.015 * in1})`;
      dash2.style.transform = `scale(${0.985 + 0.015 * in2})`;
      const d1 = clamp((p - PS[1] - 0.012) / (PS[2] - PS[1] - 0.034));
      const d2 = clamp((p - PS[2] - 0.012) / 0.07);
      if (dash1.style.visibility === "visible") play(anim1, d1, setText, "a");
      if (dash2.style.visibility === "visible") play(anim2, d2, setText, "b");
      charts.forEach((c) => {
        const inDash1 = dash1.contains(c.el);
        if ((inDash1 ? dash1 : dash2).style.visibility !== "visible") return;
        const head = cursor(c, inDash1 ? d1 : d2);
        if (!inDash1) clip.setAttribute("width", (xAt(head * (WEEKS - 1)) * KX).toFixed(2));
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={rootRef} className="pf-motion" aria-label="Everything in one platform">
      <a href="#after-platform" className="skip-link">
        Skip this animated section
      </a>
      <div ref={stageRef} className="pfx-stage">
        {/* a clean control-room backdrop: a fine grid that drifts, and one soft glow in the colour of the area on show */}
        <div className="pfx-bg" aria-hidden="true">
          <span className="pfx-grid" />
          <span className="pfx-glow" />
        </div>

        <header className="pfx-eyebrow">
          <Mox pose="visor" height={34} decorative />
          <span>EVERYTHING IN ONE PLATFORM</span>
        </header>
        <div className="pfx-intro">
          <h2 id="pf-title-motion">
            Ten tools. <em>One Mellox.</em>
          </h2>
          <p className="pfx-intro-lead">
            Most teams juggle a dozen apps to research, create, publish and measure. Mellox puts the
            whole loop in one place, guided by what it learns about your brand.
          </p>
          <p>
            From your first website scan to your first AI citation, every step feeds the next: what
            Mellox understands shapes what it creates, what it publishes is measured, and what works
            comes back around.
          </p>
          <ul className="pfx-intro-list" aria-label="What is inside">
            {STEPS.map((p) => (
              <li key={p.id}>{LABEL[p.id]}</li>
            ))}
          </ul>
          <span className="pfx-intro-cue">
            Scroll to watch it all work together <i aria-hidden="true">→</i>
          </span>
        </div>
        <div className="pfx-hud" aria-hidden="true">
          <strong>00</strong>
          <span>
            / {N}
            <br />
            in Mellox
          </span>
        </div>

        {/* the timeline: one live product window per area, panning right to left */}
        <div className="pfx-track">
          {STEPS.map((p, i) => {
            const Icon = p.icon;
            return (
              <section key={p.id} className="pfx-col" style={{ ["--pc" as string]: p.color }}>
                <header className="pfx-col-head">
                  <span className="pfx-verb" {...A("fade", -0.4, 0.1)}>
                    {String(i + 1).padStart(2, "0")} · {STAGES[i].verb}
                  </span>
                  <h3 {...A("fade", -0.35, 0.12)}>{p.title}</h3>
                  <p {...A("fade", -0.3, 0.15)}>{p.tagline}</p>
                </header>
                {STAGES[i].ui}
                <div className="pfx-snode">
                  <span className="pfx-seg">
                    <i {...A("sx", 0.15, 1)} />
                  </span>
                  <span className="pfx-ndot" {...A("pop", 0.82, 0.96)}>
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <b>{LABEL[p.id]}</b>
                </div>
              </section>
            );
          })}
        </div>

        {/* the Mellox orb: a small counter */}
        <div className="pfx-hub" aria-hidden="true">
          <span className="pfx-hub-glow" />
          {STEPS.map((p) => (
            <span
              key={p.id}
              className="pfx-ripple"
              style={{ ["--pc" as string]: p.color, opacity: 0 }}
            />
          ))}
          <span className="pfx-orb-ring" />
          <span className="pfx-orb-core" />
          <svg viewBox="0 0 200 200" className="pfx-ring">
            {STEPS.map((p, i) => (
              <path
                key={p.id}
                d={seg(i)}
                className="pfx-arc"
                stroke={p.color}
                style={{ opacity: 0.16 }}
              />
            ))}
          </svg>
          {MOX_STACK.map((pose, i) => (
            <Mox
              key={pose}
              pose={pose}
              height={pose === "wave" ? 210 : 180}
              decorative
              className="pfx-hubmox"
              style={{ opacity: i === 0 ? 1 : 0 }}
            />
          ))}
        </div>

        {/* scene 1: an AI assistant recommends Mellox */}
        <div className="pfx-res" style={{ opacity: 0, visibility: "hidden" }}>
          <GptScene />
        </div>

        {/* scenes 2 and 3 take the whole screen */}
        <SocialDash />
        <GrowthDash />

        <div className="pfx-prog" aria-hidden="true">
          <i />
        </div>
      </div>
    </div>
  );
}
