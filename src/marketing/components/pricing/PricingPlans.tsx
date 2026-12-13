"use client";

import { Check, ChevronDown, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ANNUAL_SAVING_PCT, ENTERPRISE_PLAN, PLANS, type Plan } from "@/marketing/lib/pricing";
import "./pricing-zen.css";

const APP_URL = "/signup";
const money = (n: number) => `${Math.round(n).toLocaleString("en-US")}`;

/** How many features a card shows before "Show all": keeps the four cards short. */
const SHOWN = 4;
/** Annual billing is 10 months for the price of 12. */
const SAVE = ANNUAL_SAVING_PCT;

/** A price that counts to its new value when the billing period changes. */
function Count({ to }: { to: number }) {
  const [v, setV] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    if (from.current === to) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = to;
      setV(to);
      return;
    }
    const a = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 750);
      const cur = a + (to - a) * (1 - Math.pow(1 - p, 3));
      from.current = cur;
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{money(v)}</>;
}

function PlanCard({ plan, annual, index }: { plan: Plan; annual: boolean; index: number }) {
  const m = plan.monthly;
  const [all, setAll] = useState(false);
  const extra = Math.max(0, plan.features.length - SHOWN);
  const shown = all ? plan.features : plan.features.slice(0, SHOWN);
  return (
    <article className={`pz-card${plan.featured ? " is-featured" : ""}`} data-reveal style={{ transitionDelay: `${index * 90}ms` }}>
      <div className="pz-top">
        <h3>{plan.name}</h3>
        {plan.badge && m !== null && <span className="pz-badge">{plan.badge}</span>}
      </div>
      <p className="pz-tag">{plan.tagline}</p>

      {m === null ? (
        <div className="pz-price">
          <span className="pz-now pz-custom">Custom</span>
        </div>
      ) : (
        <div className="pz-price" aria-live="polite">
          <span className="pz-cur">$</span>
          <span className="pz-now">
            <Count to={annual && plan.annual !== null ? plan.annual / 12 : m} />
          </span>
          <span className="pz-per">/month</span>
          <span className={`pz-old${annual ? " is-on" : ""}`} aria-hidden={!annual}>
            ${money(m)}
          </span>
        </div>
      )}
      <p className="pz-note">
        {m === null ? "Volume pricing for networks and large teams" : annual ? `Billed annually, $${money(plan.annual ?? m * 12)} a year` : "Billed monthly"}
      </p>

      {m === null ? (
        <a href="/demo?interest=scale" className="pz-cta pz-cta-plain">
          Book a demo
        </a>
      ) : (
        <a href={APP_URL} className={plan.featured ? "px-cta pz-cta" : "pz-cta pz-cta-plain"}>
          Get started
        </a>
      )}

      <div className="pz-credits">
        <div className="pz-credits-main">
          <Sparkles size={16} aria-hidden="true" />
          <span>{plan.credits}</span>
        </div>
        <div>{plan.imagePosts}</div>
        <div>{plan.articles}</div>
        <div>{plan.video}</div>
        <div className="pz-chips">
          {plan.chips.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>

      <ul className="pz-feats" id={`feats-${plan.id}`}>
        {plan.featuresIntro && <li className="intro">{plan.featuresIntro}</li>}
        {shown.map((f) => (
          <li key={f}>
            <span className="pz-tick">
              <Check strokeWidth={2.6} aria-hidden="true" />
            </span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {extra > 0 && (
        <button type="button" className="pz-more" aria-expanded={all} aria-controls={`feats-${plan.id}`} onClick={() => setAll((v) => !v)}>
          {all ? "Show fewer" : `Show all features (+${extra})`}
          <ChevronDown size={15} aria-hidden="true" className={all ? "is-open" : undefined} />
        </button>
      )}
    </article>
  );
}

/** The top of the pricing page: a sky, the heading, the billing switch and the plans in one glass frame. */
export default function PricingPlans() {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="plans" className="pz-sky" aria-labelledby="pz-title">
      <div className="pz-clouds" aria-hidden="true" />
      <div className="pz-head">
        <p className="pz-pill">Pricing</p>
        <h1 id="pz-title">Flexible plans for every team</h1>
        <p className="pz-lede">From solo founders to global agencies, Mellox is an AI marketing team that plans, creates, publishes and gets your brand cited by AI.</p>

      </div>

      <div className="pz-stack">
        <div className="pz-switch pz-tab" role="group" aria-label="Billing period">
          <span className={annual ? undefined : "is-on"}>Monthly</span>
          <button type="button" role="switch" aria-checked={annual} aria-label="Bill yearly" className={annual ? "is-yearly" : undefined} onClick={() => setAnnual((v) => !v)}>
            <i />
          </button>
          <span className={annual ? "is-on" : undefined}>Yearly</span>
          <b>Save {SAVE}%</b>
        </div>
      <div className="pz-frame">
        <div className="pz-plans">
          {[...PLANS, ENTERPRISE_PLAN].map((p, i) => (
            <PlanCard key={p.id} plan={p} annual={annual} index={i} />
          ))}
        </div>
        <p className="pz-foot">
          <span>Book a demo before you buy</span>
          <i aria-hidden="true" />
          <span>Monthly plans cancel anytime</span>
          <i aria-hidden="true" />
          <span>All prices in USD</span>
        </p>
      </div>
      </div>
    </section>
  );
}
