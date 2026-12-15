import { ArrowRight } from "lucide-react";
import ZenHead from "@/marketing/components/pricing/ZenHead";
import { GROUPS, STEPS } from "@/marketing/lib/integrations";
import { NEW_CONNECTORS } from "@/marketing/lib/mellox2";

/* No card grids here: each part of the page shows its connections in a different way. */

type Mark = { name: string; src: string };

const llm = (name: string, file: string): Mark => ({ name, src: `/llms/${file}.svg` });
const logo = (name: string, file: string): Mark => ({ name, src: `/logos/${file}` });

const NETWORKS = [
  llm("Instagram", "instagram"),
  llm("Facebook", "facebook"),
  llm("LinkedIn", "linkedin"),
  llm("YouTube", "youtube"),
  llm("Pinterest", "pinterest"),
  llm("X", "x"),
  llm("Threads", "threads"),
  llm("TikTok", "tiktok"),
];

/** The two rings around the Mellox mark. */
const INNER = [
  llm("Claude", "claude"),
  llm("ChatGPT", "openai"),
  llm("Gemini", "gemini"),
  llm("Perplexity", "perplexity"),
  logo("Slack", "slack.webp"),
  logo("Notion", "notion.webp"),
  logo("Canva", "canva.webp"),
];
const OUTER = [
  ...NETWORKS,
  logo("Google Drive", "google-drive.svg"),
  logo("Gmail", "gmail.svg"),
  logo("Google Analytics", "google-analytics.svg"),
  logo("HubSpot", "hubspot.svg"),
  logo("Mailchimp", "mailchimp.svg"),
  logo("WordPress", "wordpress.webp"),
  logo("GitHub", "github.webp"),
  logo("Webflow", "webflow.webp"),
];

const textOf = (name: string) =>
  NEW_CONNECTORS.find((c) => c.name === name)?.text ??
  GROUPS.flatMap((g) => g.items).find((i) => i.name === name)?.text ??
  "";

const TOOLS = [
  logo("Slack", "slack.webp"),
  logo("Notion", "notion.webp"),
  logo("Canva", "canva.webp"),
  logo("Google Drive", "google-drive.svg"),
  logo("Gmail", "gmail.svg"),
  logo("Google Sheets", "google-sheets.svg"),
  logo("Google Ads", "google-ads.webp"),
  logo("HubSpot", "hubspot.svg"),
  logo("Mailchimp", "mailchimp.svg"),
  logo("Wix", "wix.webp"),
];

const LOOP = [
  {
    title: "Track the answers",
    text: "Weekly checks on how AI assistants describe your brand.",
    marks: [llm("ChatGPT", "openai"), llm("Gemini", "gemini"), llm("Perplexity", "perplexity")],
  },
  {
    title: "Read the results",
    text: "Traffic and search performance beside your audits. Starter and above.",
    marks: [
      logo("Google Analytics", "google-analytics.svg"),
      logo("Search Console", "google-search-console.svg"),
    ],
  },
  {
    title: "Fix your site",
    text: "WordPress and Webflow on Growth and above, GitHub pull requests on Agency and above.",
    marks: [
      logo("WordPress", "wordpress.webp"),
      logo("Webflow", "webflow.webp"),
      logo("GitHub", "github.webp"),
    ],
  },
];

const SOON = [
  llm("Reddit account", "reddit"),
  logo("Shopify", "shopify.webp"),
  logo("Klaviyo", "klaviyo.webp"),
  llm("TikTok Ads", "tiktok"),
];

function Img({ m, size = 30 }: { m: Mark; size?: number }) {
  return <img loading="lazy" decoding="async" src={m.src} alt="" width={size} height={size} />;
}

function Ring({ marks, className }: { marks: Mark[]; className: string }) {
  return (
    <ul className={`io-ring ${className}`}>
      {marks.map((m, i) => (
        <li key={m.name} style={{ ["--a" as string]: `${(360 / marks.length) * i}deg` }}>
          <span title={m.name}>
            <Img m={m} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function IntegrationSections() {
  return (
    <>
      <section className="io-sec" aria-label="Everything Mellox connects to">
        <ZenHead
          label="One hub"
          title="Everything plugs into one place."
          blurb="Your channels, your tools and the AI assistants, all around one workspace."
        />
        <div className="io-orbit" data-reveal aria-hidden="true">
          <Ring marks={OUTER} className="io-outer" />
          <Ring marks={INNER} className="io-inner" />
          <span className="io-core">
            <img loading="lazy" decoding="async" src="/brand/mark-green.svg" alt="" width={76} height={40} />
          </span>
        </div>
      </section>

      <section id="social" className="io-sec">
        <ZenHead
          label="Publishing"
          title="One calendar, every network."
          blurb="Publish natively on paid plans, after you approve."
        />
        <ul className="io-dock" data-reveal>
          {NETWORKS.map((m) => (
            <li key={m.name}>
              <span>
                <Img m={m} size={36} />
              </span>
              {m.name}
            </li>
          ))}
        </ul>
        <ol className="io-line">
          {STEPS.map((s, i) => (
            <li key={s.title} data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
              <b>{i + 1}</b>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="assistants" className="io-sec">
        <ZenHead
          label="Claude and ChatGPT"
          title="Use Mellox where you already chat."
          blurb="Connect over MCP and work with your brand, content and AI visibility from inside the assistant. Paid plans."
        />
        <div className="io-bridge" data-reveal>
          <figure>
            <span>
              <Img m={llm("Claude", "claude")} size={52} />
            </span>
            <figcaption>Claude</figcaption>
          </figure>
          <i>
            <em>MCP</em>
          </i>
          <figure className="io-me">
            <span>
              <img loading="lazy" decoding="async" src="/brand/mark-green.svg" alt="" width={62} height={33} />
            </span>
            <figcaption>Mellox</figcaption>
          </figure>
          <i className="io-back">
            <em>MCP</em>
          </i>
          <figure>
            <span>
              <Img m={llm("ChatGPT", "openai")} size={52} />
            </span>
            <figcaption>ChatGPT</figcaption>
          </figure>
        </div>
      </section>

      <section id="workapps" className="io-sec">
        <ZenHead
          label="Your tools"
          title="Works with what your team uses."
          blurb="Save, edit, send and track without copying things across."
        />
        <ul className="io-list">
          {TOOLS.map((m) => (
            <li key={m.name} data-reveal>
              <Img m={m} size={34} />
              <b>{m.name}</b>
              <p>{textOf(m.name)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="web" className="io-sec">
        <ZenHead
          label="Visibility and website"
          title="From a finding to a fix."
          blurb="See where you stand, check what worked, then change your site once you approve."
        />
        <ol className="io-flow">
          {LOOP.map((s, i) => (
            <li key={s.title} data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="io-stack">
                {s.marks.map((m) => (
                  <span key={m.name} title={m.name}>
                    <Img m={m} />
                  </span>
                ))}
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              {i < LOOP.length - 1 && (
                <ArrowRight className="io-arrow" size={26} aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
        <div className="io-soon" data-reveal>
          <b>Coming soon</b>
          <ul>
            {SOON.map((m) => (
              <li key={m.name}>
                <Img m={m} size={24} />
                {m.name}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
