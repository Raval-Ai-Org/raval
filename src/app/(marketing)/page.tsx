import type { Metadata } from "next";
import Link from "next/link";
import GlassFilter from "@/marketing/components/GlassFilter";
import Clients from "@/marketing/components/Clients";
import BeforeAfter from "@/marketing/components/BeforeAfter";
import HeroStart from "@/marketing/components/HeroStart";
import HeroSceneMotion from "@/marketing/components/HeroSceneMotion";
import HeroDash from "@/marketing/components/HeroDash";
import WhatIs from "@/marketing/components/WhatIs";
import Integrations from "@/marketing/components/Integrations";
import ToolsRise from "@/marketing/components/ToolsRise";
import FeatureCards from "@/marketing/components/FeatureCards";
import AudienceToggle from "@/marketing/components/AudienceToggle";
import ProductTabs from "@/marketing/components/ProductTabs";
import CommandCenter from "@/marketing/components/CommandCenter";
import FourBrains from "@/marketing/components/FourBrains";
import GlobalMap from "@/marketing/components/global/GlobalMap";
import StatsReveal from "@/marketing/components/StatsReveal";
import Footer from "@/marketing/components/Footer";
import FaqSplit from "@/marketing/components/FaqSplit";
import Testimonials from "@/marketing/components/Testimonials";
import JsonLd from "@/marketing/components/JsonLd";
import Navbar from "@/marketing/components/Navbar";
import { HOME_FAQS } from "@/marketing/lib/faqs";
import { SITE_DESCRIPTION, faqJsonLd } from "@/marketing/lib/seo";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/hero-clean.css";
import "@/marketing/components/hero-scene.css";

export const metadata: Metadata = {
  title: { absolute: "Mellox AI: AI Marketing Assistant & AI CMO for Brands" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-1 flex-col overflow-x-clip bg-[var(--mx-bg)] text-white">
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <main className="flex flex-1 flex-col">
        {/* Hero: one scroll-driven shot (see hero-scene.css). The copy lifts away, the clouds part, the hills sink
            away, the meadow rises and the app window grows to centre stage. */}
        <section className="sky-scene" aria-label="Mellox AI">
          <div className="sky-stage hero-sky">
            <div className="sky-meadow" aria-hidden="true" />
            <div className="sky-sun" aria-hidden="true" />
            <div className="sky-cloud sky-cloud-1" aria-hidden="true">
              <img src="/Home/scene/cloud-1.webp" alt="" width={1185} height={689} fetchPriority="high" decoding="async" />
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
                    <path d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z" fill="var(--c)" stroke="var(--c)" strokeWidth="1" strokeLinejoin="round" />
                  </svg>
                  <em>{name}</em>
                </span>
              ))}
            </div>
            <GlassFilter />
            <Navbar />

            <div className="sky-copy">
              <Link href="/features#mox" className="hero-ann">
                <b>MEET MOX</b>
                Mox does your marketing work <span aria-hidden="true">→</span>
              </Link>

              <h1 className="hero-h1">
                Your whole brand’s growth,
                <span className="hero-headline-accent"> in one place.</span>
              </h1>

              <p className="hero-sub">Mellox is the AI that runs your AEO, marketing and social interactions, all from one place.</p>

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
