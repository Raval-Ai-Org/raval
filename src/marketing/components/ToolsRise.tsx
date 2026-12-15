import Link from "next/link";
import { WORK_TOOLS } from "@/marketing/lib/integration-tools";
import "./tools-rise.css";

// GitHub, Reddit, Wix, WordPress, Webflow and the Google marketing tools now live on the hub in the section above
const MOVED = new Set([
  "GitHub",
  "Reddit",
  "Wix",
  "WordPress",
  "Webflow",
  "Google Ads",
  "Google Search Console",
  "Google Analytics",
  "Google Sheets",
]);
const TOOLS = WORK_TOOLS.filter((t) => !MOVED.has(t.name));

const DURATION = 56; // seconds for one logo to cross from the left hill to the right one

/**
 * The work tools Mellox plugs into. The logos rise from behind the hills on the left, arc across the sky and sink behind the
 * hills on the right. A cut-out of the hills sits above the logos so they pass behind it.
 */
export default function ToolsRise() {
  return (
    <section id="tools" aria-labelledby="tr-title" className="tr relative z-[1]">
      <div className="tr-card">
        <div className="tr-stage">
          <div className="tr-sky" aria-hidden="true" />

          <ul className="tr-logos" aria-label="Tools Mellox connects to">
            {TOOLS.map((t, i) => (
              <li
                key={t.name}
                className="tr-logo"
                style={
                  {
                    animationDelay: `${-(i / TOOLS.length) * DURATION}s`,
                    animationDuration: `${DURATION}s`,
                    "--a0": `${-62 + (i / (TOOLS.length - 1)) * 124}deg`,
                  } as React.CSSProperties
                }
                title={t.name}
              >
                <span>
                  <img loading="lazy" decoding="async" src={t.src} alt={t.name} width={32} height={32} />
                </span>
              </li>
            ))}
          </ul>

          <div className="tr-hills" aria-hidden="true" />

          <div className="tr-head">
            <span className="tr-pill">Integrations</span>
            <h2 id="tr-title">Connected to the tools your team lives in.</h2>
            <p>
              Connect Claude and ChatGPT over MCP, plus Slack, Notion, Canva, Shopify and more, so
              Mellox can pull from them and publish out.
            </p>
            <Link href="/integrations" className="tr-cta">
              Explore integrations
              <i aria-hidden="true">→</i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
