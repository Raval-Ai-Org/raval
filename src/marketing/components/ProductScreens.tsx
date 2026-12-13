import {
  ArrowLeft,
  BarChart3,
  Check,
  ChevronDown,
  Download,
  Globe,
  Lightbulb,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Wand2,
} from "lucide-react";

/* Five screens of the Mellox app, drawn in code (no screenshots). Each is 760 px wide and scaled to fit by ProductTabs.
   Sample content only. Animations play while the panel is on show (.pt-panel.is-on). */

/* ---------------------------------------------------------------- Calendar */
type Chip = { t: string; k?: "ig" | "li" | "blog" };
const POSTS: Record<number, Chip[]> = {
  5: [
    { t: "Lead Ownership Checklist" },
    { t: "Stop Renting Your Pipeline" },
    { t: "The 30 Seconds After a Missed Call", k: "blog" },
  ],
  9: [{ t: "What 799 a Month Buys" }],
  10: [{ t: "Real bookings over rented clicks" }],
  11: [{ t: "How to test your website enquiries" }],
  13: [{ t: "Who owns your booking list?" }],
  14: [{ t: "Ads off, phone still ringing?" }, { t: "What a website audit shows" }],
};
const HOLI: Record<number, string> = {
  31: "Halloween",
  8: "Diwali",
  27: "Black Friday",
  28: "Small Business Saturday",
  30: "Cyber Monday",
};

export function CalendarScreen() {
  // Mon 26 Oct 2026 -> Sun 6 Dec: 6 weeks, 42 cells, but we show 5
  const cells: { d: number; out?: boolean }[] = [];
  [26, 27, 28, 29, 30, 31].forEach((d) => cells.push({ d, out: true }));
  for (let d = 1; d <= 30; d++) cells.push({ d });
  [1, 2, 3, 4, 5, 6].forEach((d) => cells.push({ d, out: true }));
  let n = 0;
  return (
    <div className="ps ps-cal">
      <div className="ps-cal-top">
        <span className="ps-btn">
          <ArrowLeft size={12} /> Back
        </span>
        <b className="ps-title">Content Calendar</b>
        <span className="ps-btn">
          <Download size={12} /> Export
        </span>
      </div>
      <div className="ps-cal-wrap">
        <div className="ps-cal-main">
          <div className="ps-cal-bar">
            <b>November 2026</b>
            <span className="ps-btn">Today</span>
            <span className="ps-seg ml">
              <i className="on">Month</i>
              <i>Week</i>
              <i>List</i>
            </span>
            <span className="ps-btn">
              <Plus size={12} /> New post
            </span>
          </div>
          <div className="ps-cal-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
              <h5 key={w}>{w}</h5>
            ))}
            {cells.slice(0, 35).map((c, i) => {
              const posts = !c.out ? POSTS[c.d] : undefined;
              return (
                <div
                  key={i}
                  className={`ps-day${c.out ? " out" : ""}${c.d === 5 && !c.out ? " hot" : ""}`}
                >
                  <span>
                    {c.d}
                    {HOLI[c.d] && (!c.out || c.d === 31) && (
                      <em>
                        <Star size={8} /> {HOLI[c.d]}
                      </em>
                    )}
                  </span>
                  {posts?.map((p) => (
                    <u key={p.t} style={{ "--d": `${0.3 + n++ * 0.18}s` } as React.CSSProperties}>
                      {p.t}
                    </u>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <aside className="ps-cal-plan">
          <span className="ps-seg wide">
            <i>Day</i>
            <i className="on">Plan</i>
          </span>
          <h5>How long</h5>
          <span className="ps-seg wide">
            <i>1 week</i>
            <i>2 weeks</i>
            <i className="on">4 weeks</i>
            <i>6 weeks</i>
          </span>
          <div className="ps-step">
            <b>Posts each week</b>
            <span>
              <i>−</i>4<i>+</i>
            </span>
          </div>
          <h5>Where</h5>
          <div className="ps-where">
            <u className="ig">Instagram</u>
            <u>Facebook</u>
            <u className="li">LinkedIn</u>
            <u>X</u>
            <u>Threads</u>
            <u>TikTok</u>
            <u>YouTube</u>
            <u>Blog</u>
            <u>Email</u>
          </div>
          <h5>Anything to include? (optional)</h5>
          <div className="ps-area">e.g. Autumn sale starts 15 October</div>
          <div className="ps-more">
            More options <ChevronDown size={12} />
          </div>
          <span className="ps-go">
            <Sparkles size={12} /> Plan 16 posts
          </span>
          <small>They arrive as drafts. Nothing goes out until you approve it.</small>
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Campaigns */
// The pictures are the ones the app's Campaigns cards use (public/campaigns, src/lib/campaigns/theme.ts), credited
// under the grid (CC BY 2.0, see public/campaigns/CREDITS.md). Product and goal ideas show Mellox's own posts.
const IDEAS: [string, string, string, string, string][] = [
  [
    "Cyber Monday campaign",
    "Online-only offers and last-chance urgency.",
    "Coming up",
    "/campaigns/cyber-monday.webp",
    "#6f63f2",
  ],
  [
    "Giving Tuesday campaign",
    "Causes you support and how customers can help.",
    "Coming up",
    "/campaigns/giving-tuesday.webp",
    "#ff7e8f",
  ],
  [
    "Holiday season campaign",
    "Gift guides, shipping cut-offs, and year-end thanks.",
    "Coming up",
    "/campaigns/christmas.webp",
    "#2f7d4f",
  ],
  [
    "Year in review campaign",
    "What you learned, shipped, and what is next.",
    "Coming up",
    "/campaigns/year-in-review.webp",
    "#4a7bf0",
  ],
  [
    "Launch your latest product",
    "It has not had its own moment on your channels yet.",
    "Your products",
    "/Home/wall/sunscreen-2.webp",
    "#5b6cf0",
  ],
  [
    "Brand showcase",
    "It works straight towards your goal.",
    "Your goal",
    "/Home/wall/marketing-that-moves.webp",
    "#c26be0",
  ],
];
const IDEA_CREDITS = "Photos: acnatta, USDAgov, zaimoku_woodpile, Andy Graulund (CC BY 2.0)";

export function CampaignsScreen() {
  return (
    <div className="ps ps-camp">
      <div className="ps-camp-head">
        <div>
          <h3>Campaigns</h3>
          <p>Launches, events, seasons and sales.</p>
        </div>
        <span className="ps-btn">Calendar</span>
        <span className="ps-btn go">
          <Plus size={12} /> New campaign
        </span>
      </div>
      <span className="ps-seg pill">
        <i className="on">Overview</i>
        <i>Running</i>
        <i>Drafts</i>
        <i>Finished</i>
      </span>
      <h4 className="ps-h4">Next 8 weeks</h4>
      <div className="ps-card ps-tl">
        <div className="ps-tl-head">
          {["This week", "7 Dec", "14 Dec", "21 Dec", "28 Dec", "4 Jan", "11 Jan", "18 Jan"].map(
            (d) => (
              <small key={d}>{d}</small>
            ),
          )}
        </div>
        <div className="ps-tl-row">
          <span>
            <i>∞</i> Everyday posts
          </span>
          <div className="ps-tl-bar">
            <b />
            Autopilot is off
          </div>
        </div>
      </div>
      <div className="ps-ideas-h">
        <h4 className="ps-h4">Ideas for you</h4>
        <small>From your calendar, products and goal.</small>
      </div>
      <small className="ps-credit">{IDEA_CREDITS}</small>
      <div className="ps-ideas">
        {IDEAS.map(([t, s, tag, bg, c], i) => (
          <div
            key={t}
            className="ps-idea"
            style={{ "--d": `${0.2 + i * 0.12}s` } as React.CSSProperties}
          >
            <div className="ps-idea-img">
              <img src={bg} alt="" loading="lazy" decoding="async" />
              <em>{tag}</em>
              <i style={{ background: c }}>
                <Wand2 size={13} />
              </i>
            </div>
            <b>{t}</b>
            <p>{s}</p>
            <span className="ps-btn">
              <Lightbulb size={11} /> Plan this
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Analytics */
const KPIS: [string, string, string, string][] = [
  ["Visitors", "1,240", "+18.2%", "up"],
  ["Engaged sessions", "2,061", "+24.6%", "up"],
  ["Conversions", "38", "+9 new", "up"],
  ["Engaged visits", "62%", "+5.4 pts", "up"],
  ["Avg. visit length", "7m 11s", "+108%", "up"],
  ["Times shown", "9,860", "+31%", "up"],
  ["Click rate", "4.2%", "+0.6 pts", "up"],
  ["Avg. position", "12.6", "−3.1", "up"],
];

export function AnalyticsScreen() {
  return (
    <div className="ps ps-ana">
      <span className="ps-seg pill center">
        <i className="on">Overview</i>
        <i>Social</i>
        <i>Ads &amp; leads</i>
        <i>Website</i>
        <i>Search</i>
        <i>Content</i>
        <i>Insights</i>
      </span>
      <div className="ps-ana-head">
        <h3>Overview</h3>
        <span className="ps-seg">
          <i>7 days</i>
          <i>28 days</i>
          <i className="on lime">90 days</i>
        </span>
      </div>
      <div className="ps-ana-top">
        <div className="ps-card ps-connect">
          <i>
            <BarChart3 size={16} />
          </i>
          <b>Connect your social accounts</b>
          <p>See views, likes, comments and new followers for every post.</p>
          <span className="ps-btn go">Connect accounts</span>
        </div>
        <div className="ps-card ps-big">
          <small>Visits</small>
          <strong>4,812</strong>
          <em>↑ 22.4% vs the period before</em>
          <svg viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
            <path
              className="ln"
              d="M0 40 L20 38 L40 36 L60 30 L80 32 L100 24 L120 26 L140 16 L160 18 L180 8 L200 12"
            />
          </svg>
        </div>
        <div className="ps-card ps-big">
          <small>Google clicks</small>
          <strong>1,309</strong>
          <em>↑ 31.0% vs the period before</em>
          <svg viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
            <path
              className="ln"
              d="M0 44 L20 40 L40 42 L60 34 L80 36 L100 28 L120 30 L140 20 L160 22 L180 12 L200 10"
            />
          </svg>
        </div>
      </div>
      <div className="ps-kpis">
        {KPIS.map(([l, v, d], i) => (
          <div
            key={l}
            className="ps-card ps-kpi"
            style={{ "--d": `${0.2 + i * 0.07}s` } as React.CSSProperties}
          >
            <small>{l}</small>
            <strong>{v}</strong>
            <em>{d}</em>
          </div>
        ))}
      </div>
      <div className="ps-card ps-chart">
        <b>Visits over time</b>
        <span className="ps-seg tiny">
          <i className="on lime">Visits</i>
          <i>Visitors</i>
          <i>Conversions</i>
        </span>
        <svg viewBox="0 0 700 150" preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3].map((g) => (
            <line key={g} x1="0" x2="700" y1={10 + g * 42} y2={10 + g * 42} />
          ))}
          <path
            className="ln"
            d="M0 135 L60 133 L120 130 L180 128 L240 118 L300 122 L360 100 L420 84 L480 90 L540 52 L600 40 L660 18 L700 28"
          />
        </svg>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Inspo (video look) */
// each style shows the same real post the app's Video look shows for it (KIND_ART in src/components/app/inspo/VideoLook.tsx)
const STYLES: [string, string][] = [
  ["Bring a post to life", "burger-1"],
  ["Animate the product", "sunscreen-5"],
  ["Motion post", "reel-4"],
  ["Product showcase", "burger-2"],
  ["Short story", "milk-4"],
  ["How it works", "wallet-3"],
  ["Mood", "build-3"],
  ["Product demo", "wallet-1"],
  ["One line", "finance-1"], // reel-2 opens on a black frame
  ["Offer", "reel-1"],
];

export function InspoScreen() {
  return (
    <div className="ps ps-ins">
      <span className="ps-seg pill center">
        <i>Board</i>
        <i>Post look</i>
        <i className="on">Video look</i>
        <i>Voice</i>
        <i>Media</i>
      </span>
      <div className="ps-str">
        <span className="ring">
          <b>44%</b>
        </span>
        <div>
          <b>Style strength</b>
          <small>Getting started</small>
        </div>
      </div>
      <h3 className="ps-vh">Video look</h3>
      <div className="ps-ins-grid">
        <div className="ps-card ps-styles">
          <div className="ps-styles-h">
            <b>Video styles</b>
            <small>Up to 4</small>
          </div>
          <p>
            Every video plan Mellox writes leans on these. None picked: Mellox chooses per video.
          </p>
          <div className="ps-tiles">
            {STYLES.map(([t, bg], i) => (
              <div
                key={t}
                className={`ps-tile${i < 3 && i !== 1 ? " picked" : ""}`}
                style={{ "--d": `${0.15 + i * 0.07}s` } as React.CSSProperties}
              >
                <img
                  className="ps-tile-art"
                  src={`/Home/wall/${bg}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <i>
                  <Play size={9} fill="currentColor" />
                </i>
                <b>{t}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="ps-phone" aria-hidden="true">
          {/* a real Motion post Mellox made, playing like the preview in the app */}
          <video
            className="ps-phone-art"
            src="/Home/wall/reel-4.mp4"
            poster="/Home/wall/reel-4.webp"
            muted
            loop
            playsInline
            autoPlay
            preload="none"
          />
          <span>This is how it looks</span>
        </div>
      </div>
      <div className="ps-ins-row">
        <div className="ps-card ps-pace">
          <b>Pace and voice</b>
          <div className="bars">
            {[
              ["Slow", [10, 18, 12, 6]],
              ["Steady", [8, 16, 12, 14]],
              ["Fast", [8, 12, 18, 22]],
            ].map(([l, hs]) => (
              <div key={l as string}>
                <span>
                  {(hs as number[]).map((h, i) => (
                    <u key={i} style={{ height: h }} />
                  ))}
                </span>
                {l as string}
              </div>
            ))}
          </div>
        </div>
        <div className="ps-card ps-caps">
          <div className="ps-caps-h">
            <b>Captions</b>
            <i className="tog" />
          </div>
          <div className="opts">
            <u>Bold pop-up words</u>
            <u>Clean subtitles</u>
            <u>Word by word</u>
            <u>Boxed captions</u>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- AI search */
const ENGINES: [string, string][] = [
  ["ChatGPT", "/llms/openai.svg"],
  ["Claude", "/llms/claude.svg"],
  ["Google AI", "/llms/gemini.svg"],
  ["Perplexity", "/llms/perplexity.svg"],
  ["Copilot", "/llms/copilot.svg"],
];
const AREAS: [string, number][] = [
  ["AI access", 100],
  ["Technical", 99],
  ["Schema", 99],
  ["Content", 90],
  ["Trust", 90],
  ["Rendering", 90],
];

export function VisibilityScreen() {
  return (
    <div className="ps ps-vis">
      <span className="ps-seg pill center">
        <i className="on">Overview</i>
        <i>Issues</i>
        <i>Pages</i>
        <i>Prompts</i>
        <i>History</i>
        <i>Monitoring</i>
      </span>
      <div className="ps-vis-url">
        <Globe size={13} />
        <b>yourcompany.com</b>
        <span className="ps-seg tiny">
          <i className="on">Full site</i>
          <i>Homepage</i>
        </span>
        <span className="ps-btn go">
          <RefreshCw size={11} /> Scan again
        </span>
      </div>
      <div className="ps-vis-two">
        <div className="ps-card ps-score">
          <div className="ps-score-top">
            <span className="big">
              <b>95</b>
              <small>/100</small>
            </span>
            <div>
              <small>AI visibility score</small>
              <strong>Strong</strong>
            </div>
          </div>
          <div className="ps-score-stats">
            <div>
              <b className="g">63</b>
              <small>Passing</small>
            </div>
            <div>
              <b className="o">22</b>
              <small>To improve</small>
            </div>
            <div>
              <b className="r">1</b>
              <small>Failing</small>
            </div>
          </div>
          <span className="ps-btn go wide">
            <Wand2 size={12} /> Fix 948 automatically
          </span>
        </div>
        <div className="ps-card ps-eng">
          <div className="ps-eng-h">
            <b>AI engines</b>
            <small>5 of 5 can read you</small>
          </div>
          {ENGINES.map(([n, icon], i) => (
            <div
              key={n}
              className="ps-eng-row"
              style={{ "--d": `${0.3 + i * 0.15}s` } as React.CSSProperties}
            >
              <img decoding="async" src={icon} alt="" width={16} height={16} />
              <span>{n}</span>
              <em>
                <Check size={9} /> Allowed
              </em>
            </div>
          ))}
        </div>
      </div>
      <h4 className="ps-h4">Score by area</h4>
      <div className="ps-areas">
        {AREAS.map(([l, v], i) => (
          <div
            key={l}
            className="ps-card ps-area"
            style={{ "--v": v, "--d": `${0.2 + i * 0.1}s` } as React.CSSProperties}
          >
            <span className="ring">
              <b>{v}</b>
            </span>
            <small>{l}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
