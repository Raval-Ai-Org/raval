"use client";

import { PackageOpen } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { ADDONS, CREDIT_PACKS, VIDEO_EXAMPLES } from "@/lib/pricing";
import ZenHead from "./ZenHead";

const APP_URL = "https://app.mellox.ai";
const fmt = (n: number) => n.toLocaleString("en-US");

export default function PricingTopups() {
  const [k, setK] = useState(1);
  const d = CREDIT_PACKS[k];
  const pct = (k / (CREDIT_PACKS.length - 1)) * 100;

  return (
    <section id="topups" className="px-section pz-sec">
      <div className="px-inner">
        <ZenHead
          icon={<PackageOpen size={15} strokeWidth={1.8} aria-hidden="true" />}
          label="Top ups and add-ons"
          title="Need more? Top up whenever you like."
          blurb="Credit packs stay valid for 12 months. Add-ons bill monthly and scale one thing at a time."
        />

        <div className="px-packs">
          <article className="px-card" data-reveal>
            <div className="px-pack-kicker">Credit packs</div>
            <h3 className="px-h3">Slide to pick your pack</h3>
            <p className="px-sub">Bigger packs cost less per credit. Credits work on everything, video included.</p>

            <div className="px-pack-top">
              <div>
                <div className="px-pack-credits">
                  {fmt(d.credits)}
                  <small>credits</small>
                </div>
              </div>
              <div className="px-pack-price">
                <div className="p">${d.price}</div>
                <div className="r">${(d.price / d.credits).toFixed(2)} per credit</div>
              </div>
            </div>

            <input
              type="range"
              className="px-range"
              min={0}
              max={CREDIT_PACKS.length - 1}
              step={1}
              value={k}
              onChange={(e) => setK(Number(e.target.value))}
              style={{ "--pct": `${pct}%` } as CSSProperties}
              aria-label="Credit pack size"
              aria-valuetext={`$${d.price}, ${fmt(d.credits)} credits`}
            />
            <div className="px-stops" aria-hidden="true">
              {CREDIT_PACKS.map((p, i) => (
                <span key={p.price} className={i === k ? "on" : ""}>
                  ${p.price}
                </span>
              ))}
            </div>

            <div className="px-eq">
              <div>
                <b>{fmt(d.credits)}</b>image posts
              </div>
              <div>
                <b>{fmt(Math.floor(d.credits / 2))}</b>premium articles
              </div>
            </div>
            <a href={APP_URL} className="px-cta px-cta-lime" style={{ marginTop: 0 }}>
              Buy credits
            </a>
            <p className="px-foot">One time purchase. Valid for 12 months.</p>
          </article>

          <article className="px-card" data-reveal style={{ transitionDelay: "90ms" }}>
            <div className="px-pack-kicker">Video</div>
            <h3 className="px-h3">Same credits, priced per second</h3>
            <p className="px-sub">There is no separate video balance. Your plan credits and top ups both pay for video.</p>
            {VIDEO_EXAMPLES.map((v) => (
              <div key={v.title} className="px-vp">
                <div>
                  <b>{v.title}</b>
                  <span>{v.detail}</span>
                </div>
                <b>{v.cost}</b>
              </div>
            ))}
          </article>
        </div>

        <h3 className="px-addons-title" data-reveal>
          Monthly add-ons
        </h3>
        <div className="px-ad-grid">
          {ADDONS.map((a, i) => (
            <div key={a.name} className="px-ad" data-reveal style={{ transitionDelay: `${(i % 2) * 80}ms` }}>
              <div>
                <b>{a.name}</b>
                <span>{a.desc}</span>
              </div>
              <em>
                {a.price}
                <small>/mo</small>
              </em>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
