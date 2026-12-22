"use client";

import { PackageOpen } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { ADDONS, CREDIT_PACKS, PACK_MAKES, PACK_MONTHS } from "@/marketing/lib/pricing";
import ZenHead from "./ZenHead";

const APP_URL = "/signup";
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
          title="Need more? Top up once."
          blurb={`Credit packs stay valid for ${PACK_MONTHS} months. Monthly add-ons scale one thing at a time.`}
        />

        <div className="px-packs">
          <article className="px-card" data-reveal>
            <div className="px-pack-kicker">Credit packs</div>
            <h3 className="px-h3">Slide to pick your pack</h3>
            <p className="px-sub">
              Bigger packs cost less per credit. One credit makes one image post, and video uses the
              same credits.
            </p>

            <div className="px-pack-top">
              <div>
                <div className="px-pack-credits">
                  {fmt(d.credits)}
                  <small>credits</small>
                </div>
                {d.bonus > 0 && <span className="px-bonus">{`+${d.bonus}% BONUS`}</span>}
              </div>
              <div className="px-pack-price">
                <div className="p">${d.price}</div>
                <div className="r">
                  ${(Math.ceil((d.price / d.credits) * 100) / 100).toFixed(2)} a credit
                </div>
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

            <a href={APP_URL} className="px-cta px-cta-lime" style={{ marginTop: 32 }}>
              Buy credits
            </a>
            <p className="px-foot">One time purchase. Valid for {PACK_MONTHS} months.</p>
          </article>

          <article className="px-card" data-reveal style={{ transitionDelay: "90ms" }}>
            <div className="px-pack-kicker">What it makes</div>
            <h3 className="px-h3">What {fmt(d.credits)} credits make</h3>
            <p className="px-sub">
              Any one of these, or a mix. Text posts, captions and scripts are free on every plan.
            </p>
            <div className="pz-makes">
              {PACK_MAKES.map(([label, each]) => (
                <div key={label} className="px-m-row">
                  <span>{label}</span>
                  <b>{fmt(Math.floor(d.credits / each))}</b>
                </div>
              ))}
            </div>
          </article>
        </div>

        <h3 className="px-addons-title" data-reveal>
          Monthly add-ons
        </h3>
        <div className="px-ad-grid">
          {ADDONS.map((a, i) => (
            <div
              key={a.name}
              className="px-ad"
              data-reveal
              style={{ transitionDelay: `${(i % 2) * 80}ms` }}
            >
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
