import "./feature-cards.css";

/* Platform marks already in /public/llms (white tiles, so dark ones read on any card) */
const logo = (file: string, name: string) => ({ src: `/llms/${file}.svg`, name });
const POSTS = [
  { ...logo("instagram", "Instagram"), when: "Today, 9:00", what: "Carousel" },
  { ...logo("linkedin", "LinkedIn"), when: "Today, 12:30", what: "Thought post" },
  { ...logo("tiktok", "TikTok"), when: "Tomorrow, 18:00", what: "Short video" },
  { ...logo("youtube", "YouTube"), when: "Fri, 10:00", what: "Video" },
  { ...logo("x", "X"), when: "Fri, 15:20", what: "Thread" },
];
const ANSWER_AIS = [
  logo("openai", "ChatGPT"),
  logo("gemini", "Gemini"),
  logo("claude", "Claude"),
  logo("perplexity", "Perplexity"),
];
const BRAND_CHIPS = [
  "Brand voice",
  "Colours",
  "Fonts",
  "Tone",
  "Audience",
  "Offers",
  "Voice notes",
];
/* DNA helix: blue backbone spheres joined by coloured base-pair rungs, depth-sorted so the near strand overlaps the far one.
   It is three periods tall and scrolls by one, which reads as the helix turning. Numbers are rounded (same markup on server and browser). */
const r2 = (v: number) => Math.round(v * 100) / 100;
const HELIX_P = 80;
const BASES = ["#ef4444", "#22c55e", "#facc15", "#38bdf8"];
type HelixBit = {
  z: number;
  el: "rung" | "bead" | "link";
  x1: number;
  y1: number;
  x2?: number;
  y2?: number;
  r?: number;
  c?: string;
};
const HELIX: HelixBit[] = (() => {
  const bits: HelixBit[] = [];
  const step = 4;
  const n = (HELIX_P * 3) / step;
  for (let i = 0; i <= n; i++) {
    const y = i * step;
    const t = (y / HELIX_P) * Math.PI * 2;
    const sx = Math.sin(t) * 19;
    const z = Math.cos(t);
    const A = { x: r2(30 + sx), z };
    const B = { x: r2(30 - sx), z: -z };
    if (i % 2 === 0)
      bits.push({ z: 0, el: "rung", x1: A.x, y1: y, x2: B.x, y2: y, c: BASES[(i / 2) % 4] });
    for (const [P, pz, prev] of [
      [A, A.z, i - 1],
      [B, B.z, i - 1],
    ] as const) {
      const strandA = P === A;
      if (prev >= 0) {
        const pt = (prev * step * Math.PI * 2) / HELIX_P;
        const px = r2(30 + (strandA ? 1 : -1) * Math.sin(pt) * 19);
        bits.push({
          z: pz - 0.001,
          el: "link",
          x1: px,
          y1: prev * step,
          x2: P.x,
          y2: y,
          r: r2(2 + pz * 0.9),
        });
      }
      bits.push({ z: pz, el: "bead", x1: P.x, y1: y, r: r2(3.1 + pz * 1.5) });
    }
  }
  return bits.sort((a, b) => (a.el === "rung" ? -2 : a.z) - (b.el === "rung" ? -2 : b.z));
})();

const CHAT = [
  { who: "in", text: "Love this! Do you ship to Dubai?" },
  { who: "out", text: "Yes, we do! Free over $50. Want the link?" },
  { who: "in", text: "Yes please" },
  { who: "out", text: "Sent! Anything else?" },
];

function Mox({ n, w, h, className }: { n: string; w: number; h: number; className: string }) {
  return (
    <img
      className={`fc-mox ${className}`}
      src={`/Home/mox/${n}.webp`}
      alt=""
      width={w}
      height={h}
      loading="lazy"
    />
  );
}
function Mark({ src, name }: { src: string; name: string }) {
  return <img loading="lazy" decoding="async" src={src} alt={name} width={18} height={18} />;
}

/**
 * The product in six cards, laid out as a bento grid. Each card has its own illustration: Mox poses plus small
 * product scenes (brand chips, a post composer, a publishing queue, a reply thread, an AI answer, a day/night word loop).
 * Always a light section; the "Works while you sleep" card is the one dark tile.
 */
export default function FeatureCards() {
  return (
    <section id="features" aria-label="What Mellox does" className="fc relative z-[1]">
      <div className="fc-inner">
        <ul className="fc-bento">
          {/* 1: learns your brand */}
          <li className="bn bn-learn">
            <h3>Learns your brand</h3>
            <p>
              Brand DNA reads your site and socials once, then writes in your voice, colours and
              style every time.
            </p>
            <svg className="bn-helix" viewBox="2 24 56 96" aria-hidden="true">
              <defs>
                <radialGradient id="bn-bead" cx="35%" cy="30%" r="75%">
                  <stop offset="0" stopColor="#dbeafe" />
                  <stop offset="0.35" stopColor="#60a5fa" />
                  <stop offset="1" stopColor="#1e40af" />
                </radialGradient>
              </defs>
              <g className="bn-helix-run">
                {HELIX.map((h, i) =>
                  h.el === "rung" ? (
                    <line
                      key={i}
                      x1={h.x1}
                      y1={h.y1}
                      x2={h.x2}
                      y2={h.y2}
                      stroke={h.c}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      opacity="0.9"
                    />
                  ) : h.el === "link" ? (
                    <line
                      key={i}
                      x1={h.x1}
                      y1={h.y1}
                      x2={h.x2}
                      y2={h.y2}
                      stroke="#2563eb"
                      strokeWidth={h.r! * 1.7}
                      strokeLinecap="round"
                      opacity={0.65 + h.z * 0.3}
                    />
                  ) : (
                    <circle
                      key={i}
                      cx={h.x1}
                      cy={h.y1}
                      r={h.r}
                      fill="url(#bn-bead)"
                      opacity={0.7 + h.z * 0.3}
                    />
                  ),
                )}
              </g>
            </svg>
            <span className="bn-shadow" aria-hidden="true" />
            <Mox n="01" w={470} h={745} className="is-learn" />
            <div className="bn-chips" aria-hidden="true">
              <div className="bn-chips-track">
                {[...BRAND_CHIPS, ...BRAND_CHIPS].map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            </div>
          </li>

          {/* 2: creates every post */}
          <li className="bn bn-create">
            <h3>Creates every post</h3>
            <p>Drafted by Mellox, ready for you to approve.</p>
            <div className="bn-fan" aria-hidden="true">
              {/* real posts Mellox made (the old site's wall, /public/Home/wall) */}
              <div className="bn-tile t-pic">
                <img
                  className="bn-shot"
                  src="/Home/wall/burger-1.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span>Picture</span>
              </div>
              <div className="bn-tile t-vid">
                <img
                  className="bn-shot"
                  src="/Home/wall/skin-fix.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <i className="play" />
                <i className="bar" />
                <span>Video</span>
              </div>
              <div className="bn-tile t-car">
                <img
                  className="bn-shot c1"
                  src="/Home/wall/sunscreen-1.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <img
                  className="bn-shot c2"
                  src="/Home/wall/sunscreen-2.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <img
                  className="bn-shot c3"
                  src="/Home/wall/sunscreen-3.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <em>
                  <u />
                  <u />
                  <u />
                </em>
                <span>Carousel</span>
              </div>
              <div className="bn-tile t-blog">
                <img
                  className="bn-cover"
                  src="/Home/wall/see-the-product.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <i className="ln l1" />
                <i className="ln l2" />
                <i className="ln l3" />
                <span>Blog</span>
              </div>
              <span className="bn-spark sp1" />
              <span className="bn-spark sp2" />
              <span className="bn-spark sp3" />
            </div>
            <span className="bn-live bn-live-float">Draft ready</span>
          </li>

          {/* 3: works while you sleep (dark, tall) */}
          <li className="bn bn-night">
            <div className="bn-sky" aria-hidden="true">
              <span className="bn-star" style={{ left: "14%", top: "9%" }} />
              <span className="bn-star" style={{ left: "82%", top: "14%" }} />
              <span className="bn-star" style={{ left: "68%", top: "5%" }} />
              <span className="bn-star" style={{ left: "30%", top: "20%" }} />
              <div className="bn-plane">
                <i className="trail t1" />
                <i className="trail t2" />
                <i className="trail t3" />
                <img
                  className="bn-plane-img"
                  src="/Home/scene/plane.webp"
                  alt=""
                  width={432}
                  height={132}
                  loading="lazy"
                />
              </div>
              <img className="bn-cloud c1" src="/Home/scene/cloud-1.webp" alt="" loading="lazy" />
              <img className="bn-cloud c2" src="/Home/scene/cloud-3.webp" alt="" loading="lazy" />
            </div>
            <h3>Works while you sleep</h3>
            <div className="bn-loop" aria-hidden="true">
              {["PLAN", "MAKE", "POST"].map((w, i) => (
                <span key={w} style={{ "--i": i } as React.CSSProperties}>
                  {w}
                </span>
              ))}
            </div>
            <div className="bn-perch">
              <span className="bn-puff back" aria-hidden="true" />
              <Mox n="06" w={570} h={673} className="is-night" />
              <span className="bn-puff front" aria-hidden="true" />
            </div>
            <p>Autopilot plans, makes and posts every week. You just say yes.</p>
          </li>

          {/* 4: publishes natively (wide) */}
          <li className="bn bn-publish">
            <h3>Publishes natively</h3>
            <p>
              Posts go straight to Instagram, LinkedIn, TikTok, YouTube and X, scheduled on one
              calendar.
            </p>
            <div className="bn-queue">
              <div className="bn-ring">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="48" fill="none" stroke="#e6ece8" strokeWidth="14" />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray="236 302"
                    transform="rotate(-90 60 60)"
                  />
                </svg>
                <b>14</b>
                <span>posts this week</span>
              </div>
              <div className="bn-list">
                {POSTS.map((p) => (
                  <div key={p.name} className="bn-row">
                    <span className="bn-ico">
                      <Mark {...p} />
                    </span>
                    <span className="bn-what">
                      <b>{p.what}</b>
                      <small>{p.when}</small>
                    </span>
                    <span className="bn-chip">Scheduled</span>
                  </div>
                ))}
              </div>
            </div>
          </li>

          {/* 5: replies for you */}
          <li className="bn bn-reply">
            <h3>Replies for you</h3>
            <p>Every comment and message answered in your brand voice.</p>
            <div className="bn-thread">
              {CHAT.map((m, i) => (
                <div key={i} className={`bn-msg bn-msg-${m.who}`}>
                  {m.who === "out" && <small>Mellox</small>}
                  {m.text}
                </div>
              ))}
            </div>
            <div className="bn-done" aria-hidden="true">
              <span>✓ Replied</span>
              <span>✓ In your voice</span>
            </div>
            <svg className="bn-seal" viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id="bn-seal-path" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" />
              </defs>
              <circle cx="60" cy="60" r="58" fill="#ff5a36" />
              <g className="bn-seal-spin">
                <text fontSize="11.5" fontWeight="700" letterSpacing="3.3" fill="#fff">
                  <textPath href="#bn-seal-path">NEVER MISS A MESSAGE · </textPath>
                </text>
              </g>
              <path
                d="M44 74L80 40M80 40H52M80 40V68"
                stroke="#fff"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </li>

          {/* 6: gets you recommended (wide) */}
          <li className="bn bn-recommend">
            <h3>Gets you recommended</h3>
            <p>
              AI Visibility tracks how ChatGPT, Gemini, Claude and Perplexity talk about you, and
              what to fix.
            </p>
            <div className="bn-answer">
              <div className="bn-q">Best AI marketing assistant for a small brand?</div>
              <div className="bn-a">
                <span className="bn-rank">#1</span>
                <b>Mellox AI</b>
                <small>Learns your brand and posts for you on Autopilot.</small>
                <span className="bn-ais">
                  {ANSWER_AIS.map((a) => (
                    <span key={a.name} className="bn-ico">
                      <Mark {...a} />
                    </span>
                  ))}
                </span>
              </div>
            </div>
            <Mox n="05-jump" w={512} h={700} className="is-recommend" />
          </li>
        </ul>
      </div>
    </section>
  );
}
