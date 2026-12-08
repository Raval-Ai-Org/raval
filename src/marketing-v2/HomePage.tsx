import Link from "next/link";
import GlassFilter from "@/marketing-v2/components/GlassFilter";
import Clients from "@/marketing-v2/components/Clients";
import BeforeAfter from "@/marketing-v2/components/BeforeAfter";
import HeroStart from "@/marketing-v2/components/HeroStart";
import HeroSceneMotion from "@/marketing-v2/components/HeroSceneMotion";
import HeroDash from "@/marketing-v2/components/HeroDash";
import WhatIs from "@/marketing-v2/components/WhatIs";
import Integrations from "@/marketing-v2/components/Integrations";
import ToolsRise from "@/marketing-v2/components/ToolsRise";
import FeatureCards from "@/marketing-v2/components/FeatureCards";
import AudienceToggle from "@/marketing-v2/components/AudienceToggle";
import ProductTabs from "@/marketing-v2/components/ProductTabs";
import CommandCenter from "@/marketing-v2/components/CommandCenter";
import FourBrains from "@/marketing-v2/components/FourBrains";
import GlobalMap from "@/marketing-v2/components/global/GlobalMap";
import StatsReveal from "@/marketing-v2/components/StatsReveal";
import Footer from "@/marketing-v2/components/Footer";
import FaqSplit from "@/marketing-v2/components/FaqSplit";
import Testimonials from "@/marketing-v2/components/Testimonials";
import ButtonMotion from "@/marketing-v2/components/ButtonMotion";
import VisitorCursor from "@/marketing-v2/components/VisitorCursor";
import JsonLd from "@/marketing-v2/components/JsonLd";
import Navbar from "@/marketing-v2/components/Navbar";
import { HOME_FAQS } from "@/marketing-v2/lib/faqs";
import { faqJsonLd } from "@/marketing/lib/seo";
import PricingReveal from "@/marketing-v2/components/pricing/PricingReveal";
import "@/marketing-v2/components/pricing/pricing.css";
import "@/marketing-v2/components/hero-clean.css";
import "@/marketing-v2/components/hero-scene.css";
import "./home.css";
import "./theme.css";

export default function Home() {
  return (
    <div
      className="marketing-v2 relative flex min-h-screen flex-1 flex-col overflow-x-clip bg-[var(--mx-bg)] text-white"
      data-theme="light"
    >
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <ButtonMotion />
      <VisitorCursor />
      <main className="flex flex-1 flex-col">
        {/* Hero: one scroll-driven shot (see hero-scene.css). The copy lifts away, the clouds part, the hills sink
            away, the meadow rises and the app window grows to centre stage. */}
        <section className="sky-scene" aria-label="Mellox AI">
          <div className="sky-stage hero-sky">
            <div className="sky-meadow" aria-hidden="true" />
            <div className="sky-sun" aria-hidden="true" />
            <div className="sky-cloud sky-cloud-1" aria-hidden="true">
              <img src="/Home/scene/cloud-1.webp" alt="" width={1185} height={689} />
            </div>
            <div className="sky-cloud sky-cloud-2" aria-hidden="true">
              <img src="/Home/scene/cloud-3.webp" alt="" width={1192} height={714} />
            </div>
            <div className="sky-cloud sky-cloud-3" aria-hidden="true">
              <img src="/Home/scene/cloud-1.webp" alt="" width={1185} height={689} />
            </div>
            <div className="sky-cloud sky-cloud-4" aria-hidden="true">
              <img src="/Home/scene/cloud-3.webp" alt="" width={1192} height={714} />
            </div>
            {/* live cursors: Mox and the team wandering the sky, hovering the clouds */}
            <div className="sky-curs" aria-hidden="true">
              {(
                [
                  ["a", "Mox"],
                  ["b", "Maya"],
                  ["c", "Sam"],
                ] as const
              ).map(([k, name]) => (
                <span key={k} className={`sky-cur sky-cur-${k}`}>
                  <i />
                  <svg viewBox="0 0 20 22">
                    <path
                      d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z"
                      fill="none"
                      stroke="#fff"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z"
                      fill="var(--c)"
                      stroke="var(--c)"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <em>{name}</em>
                </span>
              ))}
            </div>
            <GlassFilter />
            <Navbar />

            <div className="sky-copy">
              <Link href="/features/brand-dna" className="hero-ann">
                <b>MEET MOX</b>
                Mox does your marketing work <span aria-hidden="true">→</span>
              </Link>

              <h1 className="hero-h1">
                Your whole brand’s growth,
                <span className="hero-headline-accent"> in one place.</span>
              </h1>

              <p className="hero-sub">
                Mellox is the AI that runs your AEO, marketing and social interactions, all from one
                place.
              </p>

              <HeroStart />
              <p className="hero-note">
                <Link href="/demo" className="hero-demo-link">
                  Watch a live demo
                </Link>
              </p>

              <div className="hero-proof">
                <span className="hero-proof-faces" aria-hidden="true">
                  <img src="/Home/avatar-1.webp" alt="" width={44} height={44} />
                  <img src="/Home/avatar-2.webp" alt="" width={44} height={44} />
                  <img src="/Home/avatar-3.webp" alt="" width={44} height={44} />
                </span>
                <span className="hero-proof-text">3,500+ brands growing with Mellox</span>
              </div>
            </div>

            <div className="sky-mist" aria-hidden="true" />

            <div className="sky-dash">
              <div className="sky-dash-in">
                <HeroDash />
              </div>
            </div>

            <div className="sky-hills-in" aria-hidden="true">
              <div className="sky-hills" />
            </div>
          </div>
          <HeroSceneMotion />
        </section>

        <Clients />

        <BeforeAfter />

        <WhatIs />

        <FeatureCards />

        {/* pinned: types in, Mox flips the audience, then daylight returns */}
        <AudienceToggle />

        <Integrations />

        <ToolsRise />

        <ProductTabs />

        <CommandCenter />

        <FourBrains />

        <StatsReveal />

        {/* Dotted world map: Mellox work flowing between cities in real time */}
        <GlobalMap />

        {/* New capabilities: reuses the pricing page design tokens through the .px wrapper */}
        <div className="px">
          <PricingReveal />
        </div>

        <Testimonials />

        <FaqSplit />
      </main>

      <Footer />
    </div>
  );
}
