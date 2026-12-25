/* Reel engine: one paused GSAP timeline, drawn at any moment by window.seek(t).
   timing.js sets window.D (length) and window.T (lines of [word, start, end]). */
const D = window.D,
  T = window.T;
const $ = (s) => document.querySelector(s);
const tl = gsap.timeline({ paused: true });
const SFX = (window.SFX = []);

const w = (line, i) => T[line].words.at(i)[1]; // when a word starts
const we = (line, i) => T[line].words.at(i)[2]; // when it ends
const fx = (t, kind, gain = 1) => SFX.push([+Math.max(0, t).toFixed(3), kind, gain]);

function el(html, layer = "front") {
  const d = document.createElement("div");
  d.innerHTML = html.trim();
  const e = d.firstChild;
  e.classList.add("h");
  $("#" + layer).appendChild(e);
  return e;
}
// B: huge sans word. S: small serif italic lead-in.
const B = (t, x, y, size, layer = "front", cls = "") =>
  el(`<div class="b ${cls}" style="left:${x}px;top:${y}px;font-size:${size}px">${t}</div>`, layer);
const S = (t, x, y, size, layer = "front", cls = "") =>
  el(`<div class="s ${cls}" style="left:${x}px;top:${y}px;font-size:${size}px">${t}</div>`, layer);
const C = (e, cx = 540) => ((e.style.left = cx - e.offsetWidth / 2 + "px"), e); // centre it
const show = (e, t) => tl.set(e, { visibility: "visible" }, t);

// Entrances take 8-10 frames, exits 7-8 while drifting.
function big(e, t, o = {}) {
  show(e, t);
  tl.fromTo(
    e,
    { opacity: 0, y: o.y ?? 46, scale: o.s ?? 0.86 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: o.d ?? 0.3,
      ease: "power4.out",
      immediateRender: false,
    },
    t,
  );
  return e;
}
function small(e, t) {
  show(e, t);
  tl.fromTo(
    e,
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, duration: 0.2, ease: "power2.out", immediateRender: false },
    t,
  );
  return e;
}
function pop(e, t, o = {}) {
  show(e, t);
  tl.fromTo(
    e,
    {
      opacity: 0,
      scale: o.s ?? 0.45,
      y: o.y ?? 60,
      x: o.x ?? 0,
      rotation: (o.r ?? 0) + (o.dr ?? 0),
    },
    {
      opacity: 1,
      scale: 1,
      y: 0,
      x: 0,
      rotation: o.r ?? 0,
      duration: o.d ?? 0.42,
      ease: `back.out(${o.k ?? 1.9})`,
      immediateRender: false,
    },
    t,
  );
  tl.set(e, { opacity: 1 }, t + 0.12);
  return e;
}
function out(els, t, o = {}) {
  [].concat(els).forEach((e) => {
    tl.to(
      e,
      {
        opacity: 0,
        y: o.y ?? -50,
        x: o.x ?? 0,
        scale: o.s ?? 1,
        duration: 0.22,
        ease: "power2.in",
      },
      t,
    );
    tl.set(e, { visibility: "hidden" }, t + 0.24);
  });
}
// A word replaced by the next one is cut, not faded, or the two ghost.
const cutAt = (e, t) => tl.set(e, { visibility: "hidden" }, t);

// A real photo cut-out, only ever moved and scaled evenly.
// keys: [[time, centreX, topOfHead, scale, ease?], ...]; scale 1 = the photo's own pixels.
const SIZES = {};
function person(name, t0, t1, keys, o = {}) {
  const [W, H] = SIZES[name];
  const shadow = o.feet
    ? `<div style="position:absolute;left:${W * 0.02}px;top:${H - 62}px;width:${W * 0.96}px;height:70px;border-radius:50%;background:radial-gradient(closest-side,rgba(35,25,45,.42),rgba(35,25,45,0))"></div>`
    : "";
  const e = el(
    `<div class="p" style="width:${W}px;height:${H}px">${shadow}<img src="a/${name}.png" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"></div>`,
    "ppl",
  );
  const at = (k) => ({ x: k[1] - W * (o.hx ?? 0.5) * k[3], y: k[2], scale: k[3] });
  show(e, t0);
  tl.set(e, at(keys[0]), t0);
  for (let i = 1; i < keys.length; i++)
    tl.to(
      e,
      { ...at(keys[i]), duration: keys[i][0] - keys[i - 1][0], ease: keys[i][4] || "power3.inOut" },
      keys[i - 1][0],
    );
  const blow = o.blow ?? 0.22; // arrives over-exposed, then settles
  if (blow) {
    tl.fromTo(
      e,
      { filter: "brightness(7) saturate(.2)" },
      {
        filter: "brightness(1) saturate(1)",
        duration: blow,
        ease: "power2.out",
        immediateRender: false,
      },
      t0,
    );
    tl.set(e, { filter: "none" }, t0 + blow + 0.01);
  }
  if (t1 < D) tl.set(e, { visibility: "hidden" }, t1);
  return e;
}
const flash = (t, a = 0.9, d = 0.2) => {
  tl.set("#flash", { opacity: a }, t);
  tl.to("#flash", { opacity: 0, duration: d, ease: "power2.out" }, t + 0.02);
};
const dark = (t, on = true) => {
  tl.set("#dark", { visibility: "visible" }, t);
  tl.to("#dark", { opacity: on ? 1 : 0, duration: 0.12 }, t);
};

// reel(people, scenes): loads fonts and cut-outs, builds the timeline, adds the camera drift.
function reel(people, scenes) {
  window.seek = (t) => {
    tl.seek(Math.max(0, Math.min(t, D - 0.001)), false); // returns nothing: a timeline is too big to send back
  };
  (async () => {
    await Promise.all(
      ["700 50px IT", "600 50px IT", "italic 50px IS"].map((f) => document.fonts.load(f)),
    );
    for (const name of people) {
      const img = new Image();
      img.src = `a/${name}.png`;
      await img.decode();
      SIZES[name] = [img.width, img.height];
    }
    gsap.set("#cam", { transformOrigin: "50% 55%" });
    scenes(SIZES);
    for (let i = 0; i * 2.05 < D; i++)
      tl.to(
        "#cam",
        {
          x: i % 2 ? -6 : 7,
          y: i % 2 ? 5 : -6,
          rotation: i % 2 ? -0.1 : 0.12,
          duration: 2.05,
          ease: "sine.inOut",
        },
        i * 2.05,
      );
    tl.to({}, { duration: 0.01 }, D);
    tl.seek(D, false);
    tl.seek(0, false);
    await Promise.all([...document.images].map((i) => i.decode().catch(() => 0)));
    window.READY = 1;
  })().catch((e) => (window.ERR = String(e.stack || e)));
}
