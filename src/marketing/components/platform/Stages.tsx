import type { ReactNode } from "react";
import { A } from "./Dashboards";

/* The ten live product windows of the opening timeline. Each is a small, believable piece of the real product.
   Pure markup: PlatformFlow's scroll handler plays everything carrying data-t between data-a and data-b, using that
   window's own 0..1 progress (how far it has travelled across the screen). Example content only. */

function Win({ path, children, center }: { path: string; children: ReactNode; center?: boolean }) {
  return (
    <div className="sg-win">
      <div className="sg-bar">
        <i />
        <i />
        <i />
        <span>{path}</span>
        <em>
          <b /> Live
        </em>
      </div>
      <div className={`sg-body${center ? " sg-center" : ""}`}>{children}</div>
    </div>
  );
}

const Logo = ({ n, s = 18 }: { n: string; s?: number }) => (
  <img loading="lazy" decoding="async" src={`/llms/${n}.svg`} alt="" width={s} height={s} />
);

/* 01 Brand Brain: paste a site, Mellox reads it */
function Brain() {
  return (
    <Win path="app.mellox.ai / brand-brain">
      <div className="sg-url">
        <span className="sg-glass" />
        <span className="sg-type" {...A("reveal", 0.04, 0.28)}>
          yourbrand.com
        </span>
        <span className="sg-btn" {...A("fade", 0.26, 0.32)}>
          Scan site
        </span>
      </div>
      <div className="sg-prog">
        <i {...A("sx", 0.3, 0.52)} />
      </div>
      <div className="sg-cols">
        <div className="sg-stack">
          <div className="sg-card" {...A("fade", 0.5, 0.6)}>
            <h6>Palette</h6>
            <div className="sg-sw">
              {["#0756e7", "#cbe960", "#ee3445", "#111827", "#f5f5f0"].map((c, i) => (
                <i
                  key={c}
                  style={{ background: c }}
                  {...A("pop", 0.56 + i * 0.04, 0.66 + i * 0.04)}
                />
              ))}
            </div>
          </div>
          <div className="sg-card" {...A("fade", 0.62, 0.72)}>
            <h6>Voice</h6>
            <div className="sg-chips">
              {["Warm", "Confident", "Plain-spoken"].map((t, i) => (
                <span key={t} {...A("pop", 0.66 + i * 0.05, 0.76 + i * 0.05)}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="sg-stack">
          <div className="sg-card" {...A("fade", 0.54, 0.64)}>
            <h6>Audience</h6>
            {(
              [
                ["Founders", 92],
                ["Marketers", 78],
                ["Agencies", 64],
              ] as const
            ).map(([n, v], i) => (
              <div className="sg-meter" key={n} {...A("fade", 0.58 + i * 0.06, 0.68 + i * 0.06)}>
                <span>{n}</span>
                <span className="sg-track">
                  <i style={{ width: `${v}%` }} {...A("sx", 0.6 + i * 0.06, 0.82 + i * 0.06)} />
                </span>
                <b {...A("count", 0.6 + i * 0.06, 0.82 + i * 0.06, { to: v })}>0</b>
              </div>
            ))}
          </div>
          <div className="sg-card" {...A("fade", 0.7, 0.8)}>
            <h6>Competitors found</h6>
            <div className="sg-chips">
              {["Brand X", "Brand Y", "Brand Z"].map((t, i) => (
                <span key={t} {...A("pop", 0.74 + i * 0.05, 0.84 + i * 0.05)}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Win>
  );
}

/* 02 Studio: one prompt, a finished post */
function Studio() {
  return (
    <Win path="app.mellox.ai / studio">
      <div className="sg-cols">
        <div className="sg-stack">
          <div className="sg-card">
            <h6>Prompt</h6>
            <div className="sg-prompt">
              <span className="sg-type" {...A("reveal", 0.04, 0.34)}>
                Launch post for Instagram, playful tone
              </span>
            </div>
            <div className="sg-chips sg-tabs" {...A("fade", 0.34, 0.42)}>
              {["Post", "Carousel", "Reel", "Ad"].map((t, i) => (
                <span key={t} className={i === 0 ? "is-on" : undefined}>
                  {t}
                </span>
              ))}
            </div>
            <span className="sg-btn sg-wide" {...A("fade", 0.4, 0.48)}>
              ✦ Generate
            </span>
          </div>
          <div className="sg-card" {...A("fade", 0.82, 0.92)}>
            <h6>Make more from this</h6>
            <div className="sg-chips">
              {["Carousel", "Reel", "Story", "Ad"].map((t, i) => (
                <span key={t} {...A("pop", 0.84 + i * 0.03, 0.94 + i * 0.03)}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="sg-post" {...A("fade", 0.4, 0.5)}>
          <div className="sg-post-head">
            <i />
            <b>yourbrand</b>
            <em>Sponsored</em>
          </div>
          <div className="sg-post-img">
            <span className="sg-shimmer" {...A("op", 0.44, 0.6, { max: 1 })} />
            <span className="sg-spark" {...A("pop", 0.58, 0.7)}>
              ✦
            </span>
          </div>
          <div className="sg-lines">
            <span className="sg-type" {...A("reveal", 0.6, 0.76)}>
              Spring is here, and so is something new.
            </span>
            <span className="sg-type" {...A("reveal", 0.74, 0.88)}>
              Meet the drop everyone is asking about.
            </span>
            <span className="sg-type sg-tag" {...A("reveal", 0.86, 0.96)}>
              #newdrop #yourbrand
            </span>
          </div>
        </div>
      </div>
    </Win>
  );
}

/* 03 Campaigns: phases and posts planned around a date */
function Campaigns() {
  const phases = [
    ["Teaser", 0, 26, "#b489d1"],
    ["Launch", 22, 30, "#3b82f6"],
    ["Boost", 50, 28, "#fe7032"],
    ["Wrap-up", 76, 24, "#23c552"],
  ] as const;
  return (
    <Win path="app.mellox.ai / campaigns">
      <div className="sg-camp-head" {...A("fade", 0.03, 0.12)}>
        <b>Product launch</b>
        <span>Jun 12</span>
        <em>
          Goal <strong>500 sign-ups</strong>
        </em>
      </div>
      <div className="sg-card sg-gantt">
        {phases.map(([n, s, w, c], i) => (
          <div className="sg-gr" key={n} {...A("fade", 0.12 + i * 0.07, 0.22 + i * 0.07)}>
            <span>{n}</span>
            <div className="sg-gtrack">
              <i
                style={{ left: `${s}%`, width: `${w}%`, background: c }}
                {...A("sx", 0.18 + i * 0.07, 0.4 + i * 0.07)}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="sg-card">
        <h6>
          Posts planned <strong {...A("count", 0.5, 0.9, { to: 24 })}>0</strong>
        </h6>
        <div className="sg-dots">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              className={i % 5 === 2 ? "is-hot" : undefined}
              {...A("pop", 0.5 + i * 0.014, 0.58 + i * 0.014)}
            />
          ))}
        </div>
      </div>
    </Win>
  );
}

/* 04 Autopilot: a whole week, planned and scheduled */
function Autopilot() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const nets = ["instagram", "linkedin", "tiktok", "facebook", "youtube", "x", "threads"];
  return (
    <Win path="app.mellox.ai / autopilot">
      <div className="sg-auto-head">
        <span className="sg-switch" {...A("on", 0.12, 1)}>
          <i />
        </span>
        <b>Autopilot</b>
        <em {...A("fade", 0.14, 0.24)}>running</em>
        <span className="sg-seg" {...A("fade", 0.1, 0.2)}>
          <i className="is-on">Approve first</i>
          <i>Auto-publish</i>
        </span>
      </div>
      <div className="sg-week">
        {days.map((d, i) => (
          <div key={d} className="sg-day">
            <h6>{d}</h6>
            {[0, 1].map((r) => (
              <div
                className="sg-slot"
                key={r}
                {...A("pop", 0.22 + (i * 2 + r) * 0.038, 0.32 + (i * 2 + r) * 0.038)}
              >
                <Logo n={nets[(i + r * 3) % nets.length]} s={14} />
                <span />
                <span />
                <small>{r ? "6pm" : "9am"}</small>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="sg-foot" {...A("fade", 0.85, 0.95)}>
        <b>14 posts</b> scheduled · weekly report sent Monday 9:00
      </div>
    </Win>
  );
}

/* 05 Chat: ask anything about the brand */
function Chat() {
  return (
    <Win path="app.mellox.ai / chat">
      <div className="sg-bubble sg-me">
        <span className="sg-type" {...A("reveal", 0.04, 0.3)}>
          How did my posts do last week?
        </span>
      </div>
      <div className="sg-bubble sg-ai" {...A("fade", 0.32, 0.4)}>
        <p className="sg-type" {...A("reveal", 0.42, 0.68)}>
          Reach is up 34%. Reels beat carousels two to one.
        </p>
        <div className="sg-mini">
          {[34, 46, 41, 62, 78].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} {...A("sy", 0.62 + i * 0.04, 0.78 + i * 0.04)} />
          ))}
        </div>
        <div className="sg-chips" {...A("fade", 0.82, 0.92)}>
          <span className="sg-act">Open analytics</span>
          <span className="sg-act">Schedule top post</span>
        </div>
      </div>
    </Win>
  );
}

/* 06 Publishing: one click, every network */
const NETS = [
  "instagram",
  "facebook",
  "linkedin",
  "youtube",
  "pinterest",
  "x",
  "threads",
  "tiktok",
];
function Publishing() {
  return (
    <Win path="app.mellox.ai / publish" center>
      <div className="sg-orbit">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {NETS.map((n, i) => {
            const a = (i / NETS.length) * Math.PI * 2 - Math.PI / 2;
            return (
              <path
                key={n}
                d={`M50 50L${(50 + 36 * Math.cos(a)).toFixed(1)} ${(50 + 36 * Math.sin(a)).toFixed(1)}`}
                pathLength={1}
                className="sg-ray"
                {...A("draw", 0.1 + i * 0.07, 0.3 + i * 0.07)}
              />
            );
          })}
        </svg>
        <span className="sg-core">
          <img loading="lazy" decoding="async" src="/brand/mark-lime.svg" alt="" width={34} height={18} />
        </span>
        {NETS.map((n, i) => {
          const a = (i / NETS.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span
              key={n}
              className="sg-net"
              style={{ left: `${50 + 36 * Math.cos(a)}%`, top: `${50 + 36 * Math.sin(a)}%` }}
              {...A("pop", 0.2 + i * 0.07, 0.32 + i * 0.07)}
            >
              <Logo n={n} s={24} />
              <b {...A("pop", 0.32 + i * 0.07, 0.42 + i * 0.07)}>✓</b>
            </span>
          );
        })}
        <span className="sg-pub">
          Published to <strong {...A("count", 0.3, 0.9, { to: 8 })}>0</strong> networks
        </span>
      </div>
    </Win>
  );
}

/* 07 Team and clients: approvals */
function Team() {
  return (
    <Win path="app.mellox.ai / team">
      <div className="sg-cols">
        <div className="sg-card">
          <h6>Team</h6>
          {(
            [
              ["AK", "Admin", "#3b82f6"],
              ["MJ", "Editor", "#b489d1"],
              ["SR", "Client", "#fe7032"],
            ] as const
          ).map(([n, r, c], i) => (
            <div className="sg-person" key={n} {...A("fade", 0.08 + i * 0.1, 0.2 + i * 0.1)}>
              <i style={{ background: c }}>{n}</i>
              <b>{n === "AK" ? "Alex K." : n === "MJ" ? "Maya J." : "Sam R."}</b>
              <em>{r}</em>
            </div>
          ))}
        </div>
        <div className="sg-portal" {...A("fade", 0.3, 0.4)}>
          <div className="sg-portal-img" />
          <p>Spring launch post</p>
          <div className="sg-cmt" {...A("pop", 0.5, 0.62)}>
            “Love this one!”
          </div>
          <span className="sg-approve">
            <i {...A("op", 0.72, 0.8)}>Approve</i>
            <b {...A("op", 0.78, 0.88)}>✓ Approved</b>
          </span>
        </div>
      </div>
    </Win>
  );
}

/* 08 Experiments: prove what works */
function Experiments() {
  return (
    <Win path="app.mellox.ai / experiments">
      <div className="sg-card">
        <h6>Title test on 40 pages</h6>
        {[
          ["Control", 46, false],
          ["Variant", 58, true],
        ].map(([n, v, win], i) => (
          <div
            className="sg-meter sg-ab"
            key={n as string}
            {...A("fade", 0.06 + i * 0.08, 0.16 + i * 0.08)}
          >
            <span>{n}</span>
            <span className="sg-track">
              <i
                className={win ? "is-win" : "is-ctl"}
                style={{ width: `${(v as number) * 1.5}%` }}
                {...A("sx", 0.15 + i * 0.1, 0.62 + i * 0.1)}
              />
            </span>
            <b {...A("count", 0.15 + i * 0.1, 0.62 + i * 0.1, { to: v as number, suf: "%" })}>0%</b>
          </div>
        ))}
      </div>
      <div className="sg-lift" {...A("fade", 0.55, 0.65)}>
        <strong {...A("count", 0.55, 0.85, { to: 12.4, dec: 1, pre: "+", suf: "%" })}>+0%</strong>
        <span>more clicks from search</span>
      </div>
      <div className="sg-verdict" {...A("pop", 0.82, 0.92)}>
        ✓ Variant wins · 95% confidence
      </div>
    </Win>
  );
}

/* 09 AI Visibility: get recommended by AI */
function Visibility() {
  return (
    <Win path="app.mellox.ai / ai-visibility">
      <div className="sg-cols">
        <div className="sg-card sg-gaugebox">
          <h6>AI visibility score</h6>
          <div className="sg-gauge">
            <svg viewBox="0 0 100 60" aria-hidden="true">
              <path className="sg-g0" d="M10 54A40 40 0 0 1 90 54" pathLength={1} />
              <path
                className="sg-g1"
                d="M10 54A40 40 0 0 1 90 54"
                pathLength={1}
                {...A("draw", 0.1, 0.8)}
              />
            </svg>
            <strong {...A("count", 0.1, 0.8, { to: 87 })}>0</strong>
          </div>
        </div>
        <div className="sg-card">
          <h6>Fixes</h6>
          {["Add FAQ schema", "Publish llms.txt", "Fix heading structure", "Add a blog"].map(
            (t, i) => (
              <div className="sg-fix" key={t} {...A("fade", 0.14 + i * 0.12, 0.24 + i * 0.12)}>
                <b {...A("pop", 0.3 + i * 0.12, 0.4 + i * 0.12)}>✓</b>
                {t}
              </div>
            ),
          )}
          <div className="sg-chips sg-ais" {...A("fade", 0.72, 0.82)}>
            {["openai", "gemini", "perplexity", "claude"].map((n, i) => (
              <span key={n} {...A("pop", 0.74 + i * 0.05, 0.84 + i * 0.05)}>
                <Logo n={n} s={16} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </Win>
  );
}

/* 10 Analytics: see what is working */
function Analytics() {
  return (
    <Win path="app.mellox.ai / analytics">
      <div className="sg-kpis">
        {(
          [
            ["Reach", 212, "+", "%", 0],
            ["Engagement", 4.8, "", "%", 1],
            ["AI citations", 38, "", "", 0],
          ] as const
        ).map(([l, v, pre, suf, dec], i) => (
          <div key={l} className="sg-card" {...A("fade", 0.04 + i * 0.07, 0.14 + i * 0.07)}>
            <span>{l}</span>
            <strong {...A("count", 0.08 + i * 0.07, 0.6 + i * 0.07, { to: v, pre, suf, dec })}>
              0
            </strong>
          </div>
        ))}
      </div>
      <div className="sg-card sg-chart">
        <svg viewBox="0 0 200 70" preserveAspectRatio="none" aria-hidden="true">
          {[18, 36, 54].map((y) => (
            <line key={y} x1="0" x2="200" y1={y} y2={y} className="sg-grid" />
          ))}
          <path
            d="M0 58C20 56 34 52 52 50S84 44 100 38S140 26 160 18S190 8 200 5"
            className="sg-l1"
            {...A("reveal", 0.3, 0.85)}
          />
          <path
            d="M0 62C22 61 40 58 60 56S100 50 120 44S160 30 200 22"
            className="sg-l2"
            {...A("reveal", 0.34, 0.88)}
          />
        </svg>
      </div>
    </Win>
  );
}

export const STAGES: { id: string; verb: string; ui: ReactNode }[] = [
  { id: "brain", verb: "UNDERSTAND", ui: <Brain /> },
  { id: "studio", verb: "CREATE", ui: <Studio /> },
  { id: "campaigns", verb: "PLAN", ui: <Campaigns /> },
  { id: "autopilot", verb: "AUTOMATE", ui: <Autopilot /> },
  { id: "chat", verb: "ASK", ui: <Chat /> },
  { id: "publishing", verb: "PUBLISH", ui: <Publishing /> },
  { id: "team", verb: "COLLABORATE", ui: <Team /> },
  { id: "experiments", verb: "TEST", ui: <Experiments /> },
  { id: "visibility", verb: "GET CITED", ui: <Visibility /> },
  { id: "analytics", verb: "MEASURE", ui: <Analytics /> },
];
