import { Coins } from "lucide-react";
import { CREDIT_MENU, EXAMPLE_VIDEO, VIDEO_MENU } from "@/marketing/lib/pricing";
import ZenHead from "./ZenHead";

export default function PricingMenu() {
  return (
    <section id="credits" className="px-section pz-sec">
      <div className="px-inner">
        <ZenHead
          icon={<Coins size={15} strokeWidth={1.8} aria-hidden="true" />}
          label="Transparent by design"
          title="What a credit actually buys."
          blurb="One credit makes one image post. The price of every job shows before you run it."
        />
        <div className="px-menu">
          <div className="px-card" data-reveal>
            <h3>Posts, articles and tools, in credits</h3>
            {CREDIT_MENU.map(([label, cost]) => (
              <div key={label} className="px-m-row">
                <span>{label}</span>
                <b>{cost}</b>
              </div>
            ))}
          </div>
          <div className="px-card" data-reveal style={{ transitionDelay: "90ms" }}>
            <h3>Video, in credits</h3>
            {VIDEO_MENU.map(([label, cost]) => (
              <div key={label} className="px-m-row">
                <span>{label}</span>
                <b>{cost}</b>
              </div>
            ))}
            <div className="pz-menu-note">
              <div>
                <b>1</b>
                <span>credit for one image post</span>
              </div>
              <div>
                <b>{EXAMPLE_VIDEO.credits}</b>
                <span>credits for a {EXAMPLE_VIDEO.seconds}-second Standard video</span>
              </div>
              <p>Everything uses the same credits, and the price shows before you run any job.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
