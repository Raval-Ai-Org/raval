import "./integrations-hub.css";

// A 1873 x 660 stage with the hub in the middle and twelve tiles either side and two on the middle line. The right half is the exact mirror of the left,
// so the picture stays balanced. The work-tool logos taken off earlier are saved in lib/integration-tools.ts.
const STAGE = { w: 1873, h: 660 };
const HUB = { x: 936, y: 330 };

type Tile = { name: string; src: string; x: number; y: number; tone?: "dark" | "invert" };

// outer to inner: [x of the column, [apps with their y]]. Twelve tiles either side in five staggered columns.
const LEFT: [number, Omit<Tile, "x">[]][] = [
  [
    170,
    [
      { name: "GitHub", src: "/logos/github.webp", y: 230 },
      { name: "Wix", src: "/logos/wix.webp", y: 430 },
    ],
  ],
  [
    310,
    [
      { name: "LinkedIn", src: "/llms/linkedin.svg", y: 130 },
      { name: "Google", src: "/llms/google.svg", y: 330 },
      { name: "Google Analytics", src: "/logos/google-analytics.svg", y: 530 },
    ],
  ],
  [
    450,
    [
      { name: "Gemini", src: "/llms/gemini.svg", y: 230 },
      { name: "Pinterest", src: "/llms/pinterest.svg", y: 430 },
    ],
  ],
  [
    590,
    [
      { name: "Claude", src: "/llms/claude.svg", y: 130 },
      { name: "ChatGPT", src: "/llms/openai.svg", y: 330 },
      { name: "Perplexity", src: "/llms/perplexity.svg", y: 530 },
    ],
  ],
  [
    730,
    [
      { name: "Microsoft Copilot", src: "/llms/copilot.svg", y: 230 },
      { name: "Grok", src: "/llms/grok.svg", y: 430, tone: "invert" },
    ],
  ],
];

const RIGHT: [number, Omit<Tile, "x">[]][] = [
  [
    170,
    [
      { name: "WordPress", src: "/logos/wordpress.webp", y: 230 },
      { name: "Webflow", src: "/logos/webflow.webp", y: 430 },
    ],
  ],
  [
    310,
    [
      { name: "Facebook", src: "/llms/facebook.svg", y: 130 },
      { name: "X (Twitter)", src: "/llms/x.svg", y: 330, tone: "invert" },
      { name: "Instagram", src: "/llms/instagram.svg", y: 530 },
    ],
  ],
  [
    450,
    [
      { name: "Threads", src: "/llms/threads.svg", y: 230, tone: "invert" },
      { name: "Meta AI", src: "/llms/meta.svg", y: 430 },
    ],
  ],
  [
    590,
    [
      { name: "Reddit", src: "/llms/reddit.svg", y: 130 },
      { name: "Google Sheets", src: "/logos/google-sheets.svg", y: 330 },
      { name: "Pi", src: "/llms/inflection.svg", y: 530 },
    ],
  ],
  [
    730,
    [
      { name: "DeepSeek", src: "/llms/deepseek.svg", y: 230 },
      { name: "YouTube", src: "/llms/youtube.svg", y: 430 },
    ],
  ],
];

// two on the middle line, one above the hub and one below it
const CENTER: Tile[] = [
  { name: "Google Ads", src: "/logos/google-ads.webp", x: HUB.x, y: 90 },
  { name: "Google Search Console", src: "/logos/google-search-console.svg", x: HUB.x, y: 570 },
];

const tiles: Tile[] = [
  ...LEFT.flatMap(([x, apps]) => apps.map((a) => ({ ...a, x }))),
  ...RIGHT.flatMap(([x, apps]) => apps.map((a) => ({ ...a, x: STAGE.w - x }))),
  ...CENTER,
];

/** A smooth curve from a tile into the hub, flattening out as it arrives. */
function curve(x: number, y: number) {
  const dx = HUB.x - x;
  return `M${x} ${y} C${x + dx * 0.5} ${y} ${HUB.x - dx * 0.3} ${HUB.y} ${HUB.x} ${HUB.y}`;
}

/** "Works with the tools you already use": the Mellox mark in the middle, the apps it connects to around it. */
export default function Integrations() {
  return (
    <section id="integrations" aria-labelledby="ih-title" className="ih relative z-[1]">
      <div className="ih-head">
        <span className="ih-pill">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0V7zM12 17v5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          All of them, in one place
        </span>
        <h2 id="ih-title">Mellox works across all of these, for you.</h2>
        <p>
          Publish to every social channel, track how ChatGPT, Claude and Gemini talk about your
          brand, and keep your site in sync, all from one place.
        </p>
      </div>

      <div className="ih-stage">
        <div className="ih-rings" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <svg
          className="ih-lines"
          viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {tiles.map((a, i) => (
            <g key={a.name}>
              <path d={curve(a.x, a.y)} className="ih-line" />
              <path
                d={curve(a.x, a.y)}
                className="ih-flow"
                pathLength={100}
                style={{ animationDelay: `${(i % 9) * -0.62}s` }}
              />
            </g>
          ))}
        </svg>

        <div className="ih-hub" aria-hidden="true">
          <div className="ih-hub-in">
            <img src="/brand/mark-lime.svg" alt="" width={46} height={24} />
          </div>
        </div>

        <ul className="ih-tiles">
          {tiles.map((a, i) => (
            <li
              key={a.name}
              className={`ih-tile${a.tone ? ` is-${a.tone}` : ""}`}
              style={
                {
                  left: `${(a.x / STAGE.w) * 100}%`,
                  top: `${(a.y / STAGE.h) * 100}%`,
                  "--d": `${(i % 7) * -0.8}s`,
                } as React.CSSProperties
              }
              title={a.name}
            >
              <span>
                <img src={a.src} alt={a.name} width={32} height={32} loading="lazy" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
