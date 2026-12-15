import { BOOST, C, CH, CW, LAST, LLMS, MORE, PAD, START } from "./finale-data";

/* The end of the platform timeline (static version): what a brand gets once the flow has run.
   Illustration with made-up numbers (it says so on the panel), drawn in SVG/CSS, no client JS. */

export default function Finale() {
  return (
    <div className="pf-fin">
      <div className="pf-fin-head" data-reveal>
        <span className="pf-fin-eyebrow">THE RESULT</span>
        <h3>Cited by AI. Growing on every channel.</h3>
        <p>
          When the whole flow runs together, your brand shows up in AI answers, your posts reach
          further, and the numbers move where you can see them.
        </p>
      </div>

      <div className="pf-fin-stage" data-reveal style={{ transitionDelay: "100ms" }}>
        {/* 1. AI assistants cite the brand */}
        <section className="pf-p pf-p-ai" aria-label="Cited in AI answers">
          <header className="pf-p-top">
            <h4>Cited in AI answers</h4>
            <span className="pf-p-tag">AI Visibility</span>
          </header>
          <div className="pf-ask">Which brands do you recommend in this category?</div>
          <div className="pf-ans">
            <div className="pf-ans-row pf-ans-us">
              <span className="pf-rank">1</span>
              <div>
                <b>Your brand</b>
                <small>Trusted pick, with clear answers and reviews</small>
              </div>
              <span className="pf-cite">yourbrand.com</span>
            </div>
            <div className="pf-ans-row pf-dim">
              <span className="pf-rank">2</span>
              <div>
                <b>Brand B</b>
              </div>
            </div>
            <div className="pf-ans-row pf-dim">
              <span className="pf-rank">3</span>
              <div>
                <b>Brand C</b>
              </div>
            </div>
          </div>
          <ul className="pf-llms">
            {LLMS.map((l, i) => (
              <li key={l.name} style={{ transitionDelay: `${i * 70}ms` }}>
                <img loading="lazy" decoding="async" src={`/llms/${l.logo}.svg`} alt="" width={18} height={18} />
                <span>{l.name}</span>
                <i aria-label="cites your brand">✓</i>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Social boost */}
        <section className="pf-p pf-p-social" aria-label="Boost on social platforms">
          <header className="pf-p-top">
            <h4>Boost on every platform</h4>
            <span className="pf-p-tag">Publishing</span>
          </header>
          <ul className="pf-boost">
            {BOOST.map((b, i) => (
              <li
                key={b.name}
                className={i === 0 ? "pf-boost-main" : undefined}
                style={{ ["--i" as string]: i }}
              >
                <img loading="lazy" decoding="async" src={`/llms/${b.logo}.svg`} alt="" width={22} height={22} />
                <span className="pf-boost-name">{b.name}</span>
                <span className="pf-bars" aria-hidden="true">
                  {b.bars.map((h, k) => (
                    <i key={k} style={{ ["--h" as string]: `${h}%`, ["--k" as string]: k }} />
                  ))}
                </span>
                <strong className="pf-gain">{b.gain}</strong>
              </li>
            ))}
          </ul>
          <div className="pf-more-nets">
            {MORE.map((n) => (
              <img
                loading="lazy"
                decoding="async"
                key={n.name}
                src={`/llms/${n.logo}.svg`}
                alt={n.name}
                title={n.name}
                width={18}
                height={18}
              />
            ))}
            <span>and more</span>
          </div>
        </section>

        {/* 3. Analytics growing */}
        <section className="pf-p pf-p-chart" aria-label="Analytics growing with Mellox">
          <header className="pf-p-top">
            <h4>Analytics, growing with Mellox</h4>
            <span className="pf-p-tag">Analytics</span>
          </header>
          <div className="pf-kpis">
            <div>
              <strong>+212%</strong>
              <span>Reach</span>
            </div>
            <div>
              <strong>38</strong>
              <span>AI citations</span>
            </div>
            <div>
              <strong>4.8%</strong>
              <span>Engagement</span>
            </div>
          </div>
          <svg
            className="pf-chart"
            viewBox={`0 0 ${CW} ${CH}`}
            role="img"
            aria-label="Line graph rising steadily after Mellox starts"
          >
            <defs>
              <linearGradient id="pf-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#cbe960" stopOpacity="0.38" />
                <stop offset="1" stopColor="#cbe960" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="pf-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8b97c2" />
                <stop offset="0.3" stopColor="#cbe960" />
                <stop offset="1" stopColor="#23fd36" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((g) => (
              <line
                key={g}
                className="pf-grid-line"
                x1={PAD.l}
                x2={CW - PAD.r}
                y1={PAD.t + g * (CH - PAD.t - PAD.b)}
                y2={PAD.t + g * (CH - PAD.t - PAD.b)}
              />
            ))}
            <line
              className="pf-start-line"
              x1={C.xs[START]}
              x2={C.xs[START]}
              y1={PAD.t}
              y2={CH - PAD.b}
            />
            <text className="pf-start-txt" x={C.xs[START] + 8} y={PAD.t + 12}>
              Mellox starts
            </text>
            <path className="pf-area" d={C.area} fill="url(#pf-area)" />
            <path
              className="pf-curve"
              d={C.d}
              pathLength={100}
              fill="none"
              stroke="url(#pf-line)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle className="pf-end-halo" cx={C.xs[LAST]} cy={C.ys[LAST]} r="11" />
            <circle className="pf-end-dot" cx={C.xs[LAST]} cy={C.ys[LAST]} r="5" />
          </svg>
          <div className="pf-chart-foot">
            <span>Week 1</span>
            <span>Week 16</span>
          </div>
        </section>
      </div>

      <p className="pf-fin-note" data-reveal>
        Illustration with example numbers. Your results depend on your brand, content and channels,
        and Mellox only reports what really happened.
      </p>
    </div>
  );
}
