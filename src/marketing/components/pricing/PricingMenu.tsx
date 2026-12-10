import { Coins } from "lucide-react";
import { CREDIT_MENU, VIDEO_MENU } from "@/marketing/lib/pricing";
import ZenHead from "./ZenHead";

export default function PricingMenu() {
  return (
    <section id="credits" className="px-section pz-sec">
      <div className="px-inner">
        <ZenHead
          icon={<Coins size={15} strokeWidth={1.8} aria-hidden="true" />}
          label="Transparent by design"
          title="What a credit actually buys."
          blurb="One credit is worth $0.01 at face value. The price of every job shows before you run it."
        />
        <div className="px-menu">
          <div className="px-card" data-reveal>
            <h3>Credits (everything except video)</h3>
            {CREDIT_MENU.map(([label, cost]) => (
              <div key={label} className="px-m-row">
                <span>{label}</span>
                <b>{cost}</b>
              </div>
            ))}
          </div>
          <div className="px-card" data-reveal style={{ transitionDelay: "90ms" }}>
            <h3>Video credits (VC)</h3>
            {VIDEO_MENU.map(([label, cost]) => (
              <div key={label} className="px-m-row">
                <span>{label}</span>
                <b>{cost}</b>
              </div>
            ))}
            <div className="pz-menu-note">
              <div>
                <b>$0.01</b>
                <span>per credit at face value</span>
              </div>
              <div>
                <b>8 sec</b>
                <span>in one Standard video credit</span>
              </div>
              <p>Video credits are separate, so renders never drain your posting credits. The price shows before you run any job.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
