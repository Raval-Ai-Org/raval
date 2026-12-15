import { Check, Link2, Pencil, RefreshCw, Search, Sparkles, Zap } from "lucide-react";
import "./brain-screens.css";
import "./brain-strategy.css";

/* The four brains, drawn in code (no screenshots). Each screen is 720 px wide and is scaled to fit by FourBrains.
   Sample content only. Every screen has a little "intelligence" animation that plays while it is on show. */

/** The four brain marks together: the Strategy icon. */
export function FourMark() {
  const m = [
    ["/brains/brand.svg", "#b489d1"],
    ["/brains/customer.svg", "#0756e7"],
    ["/brains/competitor.svg", "#ee3445"],
    ["/brains/market.svg", "#fe7032"],
  ];
  return (
    <span className="bs-four" aria-hidden="true">
      {m.map(([src, c]) => (
        <i
          key={src}
          style={{ background: c, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }}
        />
      ))}
    </span>
  );
}

/* ---------------------------------------------------------------- Brand */
export function BrandScreen() {
  return (
    <div className="bs bs-brand">
      <div className="bs-body">
        <p className="bs-kicker">
          <b /> Living brand memory
        </p>
        <h3 className="bs-h">Your brand</h3>
        <p className="bs-sub">Marketing that sounds like you, everywhere you post.</p>
        <div className="bs-chips">
          <span>
            <Link2 size={11} /> yourcompany.com
          </span>
          <span>Local businesses</span>
          <span>Client ownership</span>
          <span>6 colors</span>
        </div>

        <div className="bs-scan">
          <span>
            <Sparkles size={12} /> Learned from yourcompany.com
          </span>
          <em>24 pages read</em>
          <i />
        </div>

        <div className="bs-bgrid">
          <div className="bs-card bs-logo">
            <div>
              <img loading="lazy" decoding="async" src="/brand/mark-lime.svg" alt="" width={64} height={34} />
            </div>
          </div>
          <div className="bs-card bs-fonts">
            <div>
              <b>Aa</b>
              <small>DISPLAY FONT</small>
            </div>
            <div>
              <b>Aa</b>
              <small>BODY FONT</small>
            </div>
          </div>
          <div className="bs-card bs-voice">
            <h5>Brand voice</h5>
            {[
              ["Bold", 78],
              ["Warm", 62],
              ["Precise", 88],
            ].map(([l, v], i) => (
              <div
                key={l as string}
                className="bs-slider"
                style={{ "--v": `${v}%`, "--d": `${i * 0.25}s` } as React.CSSProperties}
              >
                <span>{l}</span>
                <i>
                  <b />
                </i>
              </div>
            ))}
          </div>
          <div className="bs-card bs-swatches">
            {["#14532d", "#cbe960", "#0d1114", "#fe7032", "#b489d1", "#0756e7"].map((h, i) => (
              <span key={h} style={{ background: h, "--d": `${i * 0.12}s` } as React.CSSProperties}>
                {h.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Customer */
const ROWS: [string, string[]][] = [
  [
    "Wants",
    [
      "Get found in local searches and turn visitors into enquiries",
      "Answer every call and message, day and night",
    ],
  ],
  [
    "Struggles with",
    ["Leads disappear when advertising stops", "Too many vendors, no one owning the result"],
  ],
  ["Holds back because", ["Unclear costs and how long projects take"]],
  ["Acts when", ["The website is slow or no longer converting", "Search visibility drops"]],
];

export function CustomerScreen() {
  let n = 0;
  return (
    <div className="bs bs-customer">
      <div className="bs-body">
        <div className="bs-card bs-top">
          <div>
            <h3 className="bs-h">Your audience</h3>
            <p className="bs-sub">
              Mellox writes for these people and checks your posts against them.
            </p>
          </div>
          <span className="bs-btn">
            <RefreshCw size={12} /> Refresh from Brand DNA
          </span>
        </div>
        <div className="bs-card bs-group">
          <h4>Small and local businesses</h4>
          <p className="bs-meta">
            Teams of 1-50 · New brands · New market entrants · about 100% of your audience
          </p>
          {ROWS.map(([title, lines]) => (
            <div key={title} className="bs-row">
              <h5>{title}</h5>
              {lines.map((l) => (
                <div
                  key={l}
                  className="bs-line"
                  style={{ "--d": `${0.3 + n++ * 0.28}s` } as React.CSSProperties}
                >
                  <span>{l}</span>
                  <em>From your Brand DNA</em>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Market */
const TRENDS: [string, string, number, number[]][] = [
  ["Short video beats static posts for local services", "+34%", 86, [30, 38, 36, 52, 61, 74, 86]],
  ["AI answers now shape how people shortlist providers", "+27%", 72, [22, 28, 35, 41, 52, 60, 72]],
  ["Review and booking proof drives more enquiries", "+18%", 58, [34, 36, 40, 44, 47, 53, 58]],
];

export function MarketScreen() {
  return (
    <div className="bs bs-market">
      <div className="bs-body">
        <div className="bs-card bs-mtop">
          <div>
            <p className="bs-brandtag">
              <Zap size={11} /> MARKET BRAIN
            </p>
            <h3 className="bs-h">What is changing in your market?</h3>
            <p className="bs-sub">
              Mellox reads recent web coverage of your market and turns it into your next marketing
              move.
            </p>
            <div className="bs-chips">
              <span className="live">
                <b /> Updated just now
              </span>
              <span>Auto-refresh in 7d</span>
            </div>
          </div>
          <span className="bs-btn dark">
            <RefreshCw size={12} /> Refresh
          </span>
        </div>

        <div className="bs-lens">
          <div>
            <small>Market</small>
            <span>United States</span>
          </div>
          <div className="wide">
            <small>Keywords</small>
            <span>
              <Search size={12} /> local marketing, web design, ai automation
            </span>
          </div>
          <span className="bs-btn dark scan">
            <Sparkles size={12} /> Scan
          </span>
        </div>

        <div className="bs-trends">
          {TRENDS.map(([t, d, w, bars], i) => (
            <div
              key={t}
              className="bs-trend"
              style={{ "--d": `${0.5 + i * 0.4}s` } as React.CSSProperties}
            >
              <div>
                <b>{t}</b>
                <small>Found in {14 - i * 3} recent articles</small>
              </div>
              <div className="bs-spark" aria-hidden="true">
                {bars.map((h, j) => (
                  <i key={j} style={{ height: `${h}%`, "--j": j } as React.CSSProperties} />
                ))}
              </div>
              <em>{d}</em>
              <span className="bs-move" style={{ "--w": `${w}%` } as React.CSSProperties}>
                Your move: <u>make a post about it</u>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Competitor */
const RIVALS: {
  name: string;
  tag: string;
  fresh?: boolean;
  text: string;
  fact: string;
  ago: string;
}[] = [
  {
    name: "northwind.co",
    tag: "Direct",
    text: "Marketing studio for local service brands. Publishes four posts a week and runs paid search.",
    fact: "Pricing page changed",
    ago: "Changed 2d ago",
    fresh: true,
  },
  {
    name: "brightloop.io",
    tag: "Indirect",
    text: "Self-serve content tool for small teams, with templates and a scheduler.",
    fact: "Company fact · Founded 2021",
    ago: "Checked 3d ago",
  },
  {
    name: "sparkline.ai",
    tag: "Indirect",
    text: "Analytics platform that reports on search and social performance.",
    fact: "Company fact · Raised a seed round",
    ago: "Checked 1w ago",
  },
];

export function CompetitorScreen() {
  return (
    <div className="bs bs-competitor">
      <div className="bs-body">
        <div className="bs-find">
          <span>
            <Search size={12} /> Find competitors
          </span>
          <small>
            <Zap size={10} /> 1 credit
          </small>
        </div>
        <div className="bs-stats">
          <div>
            <b>3</b>
            <small>Competitors found</small>
          </div>
          <div>
            <b>3</b>
            <small>Profiles researched</small>
          </div>
          <div>
            <b>0</b>
            <small>Researching now</small>
          </div>
        </div>
        <div className="bs-rivals">
          {RIVALS.map((r, i) => (
            <div
              key={r.name}
              className="bs-rival"
              style={{ "--d": `${0.3 + i * 0.35}s` } as React.CSSProperties}
            >
              <div className="bs-rtop">
                <span className="bs-fav">{r.name[0].toUpperCase()}</span>
                <div>
                  <b>
                    {r.name} {r.fresh && <em>1 new</em>}
                  </b>
                </div>
                <u className={r.tag === "Direct" ? "direct" : undefined}>{r.tag}</u>
              </div>
              <p>{r.text}</p>
              <div className="bs-fact">
                <b>{r.fact.split(" · ")[0]}</b>
                {r.fact.includes(" · ") && ` · ${r.fact.split(" · ")[1]}`}
              </div>
              <small>
                {r.ago} {r.fresh && <Check size={10} />}
              </small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Strategy */
const THEMES: [string, string, string, string][] = [
  [
    "Missed Enquiries",
    "30%",
    "#22e55a",
    "Show where calls, forms and follow-up break down, and how connected systems close the gaps.",
  ],
  [
    "Websites That Work",
    "30%",
    "#34d672",
    "Explain how local visibility, page speed and easy estimate requests help people find you.",
  ],
  [
    "Less Manual Work",
    "25%",
    "#7be08e",
    "Use clear examples to show how automation reduces copying and disconnected records.",
  ],
  [
    "Ownership And Proof",
    "15%",
    "#a8ecb4",
    "Share approved client work and clear explanations of ownership.",
  ],
];

const CHANNELS: [string, string, string, string[]][] = [
  [
    "Instagram",
    "/llms/instagram.svg",
    "Help new people discover your brand through recognisable problems and visual explanations.",
    ["Video", "Carousel", "Image"],
  ],
  [
    "LinkedIn",
    "/llms/linkedin.svg",
    "Adapt one weekly topic for owners and growing teams, adding practical detail and proof.",
    ["Post", "Carousel", "Video"],
  ],
  [
    "Facebook",
    "/llms/facebook.svg",
    "Establish a presence and adapt the three weekly Instagram posts for local audiences.",
    ["Video", "Carousel", "Image"],
  ],
];

export function StrategyScreen() {
  return (
    <div className="bs bs-strategy">
      <div className="bs-st-b">
        <div className="bs-st-scroll">
          <div className="bs-st-bar">
            <span className="draft">Draft</span>
            <FourMark />
            <div>
              <span className="bs-btn">
                <RefreshCw size={11} /> Rebuild
              </span>
              <span className="bs-btn">
                <Pencil size={11} /> Edit
              </span>
              <span className="bs-btn use">
                <Check size={12} /> Use this strategy
              </span>
            </div>
          </div>

          <div className="bs-card bs-pos">
            <small>
              <i /> Positioning
            </small>
            <h3>
              For local businesses, growing teams and new brands, your brand connects websites,
              marketing and AI automation through one accountable partner.
            </h3>
            <p>Bring customers in. Handle the work.</p>
            <div className="bs-chips">
              <span>Assets clients own</span>
              <span>One partner from enquiry to operations</span>
              <span>Written scope and success measures</span>
            </div>
          </div>

          <div className="bs-st-two">
            <div className="bs-card bs-goal">
              <small>Goal</small>
              <b>Reach new people</b>
              <p>
                Reach more people with three weekly posts on Instagram and Facebook, supported by
                LinkedIn.
              </p>
              <div>
                <small>Median views per post</small>
                <strong>—</strong>
              </div>
            </div>
            <div className="bs-card bs-about">
              <small>What to post about</small>
              <div className="bs-about-in">
                <div className="bs-donut" aria-hidden="true" />
                <ul>
                  {THEMES.map(([t, p, c, d]) => (
                    <li key={t}>
                      <b>
                        <i style={{ background: c }} /> {t} <em>{p}</em>
                      </b>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="bs-card bs-where">
            <small>Where and how often</small>
            {CHANNELS.map(([name, icon, text, fmt]) => (
              <div key={name} className="bs-chan">
                <b>
                  <img loading="lazy" decoding="async" src={icon} alt="" width={14} height={14} /> {name}
                </b>
                <span className="dots">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <em>1 a week</em>
                <p>{text}</p>
                <div>
                  {fmt.map((f) => (
                    <u key={f}>{f}</u>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
