import Link from "next/link";
import Mox from "@/marketing/components/mox/Mox";
import { COMING_SOON, PILLARS, type Pillar } from "@/marketing/lib/platform";
import Finale from "./Finale";
import PlatformFlow from "./PlatformFlow";
import PlatformReveal from "./PlatformReveal";
import "./platform.css";

function Badge({ p }: { p: Pillar }) {
  return p.badge ? <span className="pf-badge">{p.badge}</span> : null;
}

/** The order a brand moves through Mellox: understand, create, run, publish, get cited, measure. */
const FLOW = ["brain", "studio", "campaigns", "autopilot", "chat", "publishing", "team", "experiments", "visibility", "analytics"];
const STEPS = FLOW.map((id) => PILLARS.find((p) => p.id === id)).filter((p): p is Pillar => Boolean(p));

/** Home page: every area of Mellox as one connected timeline, ending in what the brand gets out of it. */
export function PlatformGrid() {
  return (
    <section id="platform" className="pf" aria-labelledby="pf-title">
      <PlatformReveal />
      {/* Desktop with motion: the pinned, scroll-driven flow. Everyone else: the static timeline below. */}
      <PlatformFlow />
      <div className="pf-inner pf-static">
        <div className="pf-label" data-reveal>
          <Mox pose="visor" height={34} decorative className="pf-visor" />
          <span>EVERYTHING IN ONE PLATFORM</span>
        </div>
        <div className="pf-rule" data-reveal />
        <div className="pf-head">
          <h2 id="pf-title" data-reveal>
            One flow for your whole marketing.
          </h2>
          <p data-reveal style={{ transitionDelay: "120ms" }}>
            Understand your brand, make the content, publish it, get recommended by AI, and see what worked. Ten connected steps, no stitched-together tabs.
          </p>
        </div>

        <ol className="pf-line">
          {STEPS.map((p, i) => {
            const Icon = p.icon;
            const next = STEPS[i + 1];
            return (
              <li
                key={p.id}
                className={`pf-step${i % 2 ? " pf-step-l" : ""}`}
                style={{ ["--pc" as string]: p.color, ["--pn" as string]: next ? next.color : p.color }}
                data-reveal
              >
                <span className="pf-dot">
                  <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="pf-step-body">
                  <span className="pf-step-no">{String(i + 1).padStart(2, "0")}</span>
                  <h3>
                    {p.title} <Badge p={p} />
                  </h3>
                  <p className="pf-tag">{p.tagline}</p>
                  <p className="pf-step-text">{p.text}</p>
                  <p className="pf-step-feats">
                    {p.features.slice(0, 4).map((f) => (
                      <span key={f.title}>{f.title}</span>
                    ))}
                  </p>
                  <Link href={p.href} className="pf-link">
                    Explore {p.title} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </li>
            );
          })}
          <li className="pf-step pf-step-end" aria-hidden="true">
            <span className="pf-dot pf-dot-end" />
          </li>
        </ol>

        <Finale />

        <p className="pf-soon-line" data-reveal>
          <span className="pf-soon">
            <COMING_SOON.icon size={15} aria-hidden="true" /> Coming soon: {COMING_SOON.title}
          </span>
        </p>
      </div>
      <span id="after-platform" tabIndex={-1} />
    </section>
  );
}
