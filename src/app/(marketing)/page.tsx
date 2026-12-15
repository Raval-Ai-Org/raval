import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ShieldCheck, Star, Headset, Play } from "lucide-react";
import GlassFilter from "@/marketing/components/GlassFilter";
import Clients from "@/marketing/components/Clients";
import MoxHQ from "@/marketing/components/MoxHQ";
import NightScene from "@/marketing/components/NightScene";
import ProofReel from "@/marketing/components/ProofReel";
import HeroStart from "@/marketing/components/HeroStart";
import Link from "next/link";
import HeroHeadline from "@/marketing/components/HeroHeadline";
import HeroSceneMotion from "@/marketing/components/HeroSceneMotion";
import CloudParting from "@/marketing/components/CloudParting";
import HeroDash from "@/marketing/components/HeroDash";
import Integrations from "@/marketing/components/Integrations";
import FeatureCards from "@/marketing/components/FeatureCards";
import AudienceToggle from "@/marketing/components/AudienceToggle";
import ProductTabs from "@/marketing/components/ProductTabs";
import ResultsShowcase from "@/marketing/components/ResultsShowcase";
import CommandCenter from "@/marketing/components/CommandCenter";
import FourBrains from "@/marketing/components/FourBrains";
import LanguagesWorld from "@/marketing/components/LanguagesWorld";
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
    <div className="relative flex min-h-screen flex-1 flex-col overflow-x-clip text-white">
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <main className="flex flex-1 flex-col">
        {/* Hero: one scroll-driven shot (see hero-scene.css). The copy lifts away, the clouds part, the hills sink
            away, the meadow rises and the app window grows to centre stage. */}
        <section className="sky-scene" aria-label="Mellox AI">
          <div className="sky-stage hero-sky">
            <div className="sky-meadow" aria-hidden="true" />
            <div className="sky-sun" aria-hidden="true" />
            <div className="sky-cloud sky-cloud-1" aria-hidden="true">
              <img
                src="/Home/scene/cloud-1.webp"
                alt=""
                width={1185}
                height={689}
                fetchPriority="high"
                decoding="async"
              />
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
                  ["a", "Mellox"],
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
              <Link href="/demo#watch" className="hero-ann">
                <b className="hero-ann-play">
                  <Play size={11} fill="currentColor" aria-hidden="true" />
                </b>
                Watch the video <span aria-hidden="true">→</span>
              </Link>

              <HeroHeadline />

              <p className="hero-sub">
                Paste your website. Mellox plans and publishes your social posts, makes your ads,
                answers comments and improves your SEO.{" "}
                <strong>Your posts wait for your OK.</strong>
              </p>

              <HeroStart />

              {/* three short trust points, after the one thing to do */}
              <ul className="hero-points" aria-label="Why brands pick Mellox">
                <li>
                  <ShieldCheck className="hero-point-icon is-secure" aria-hidden="true" />
                  Private &amp; secure
                </li>
                <li>
                  <Headset className="hero-point-icon is-support" aria-hidden="true" />
                  24/7 customer support
                </li>
              </ul>

              <div className="hero-proof">
                <span className="hero-proof-faces" aria-hidden="true">
                  <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces&w=120&h=120&q=80" alt="" width={44} height={44} />
                  <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=120&h=120&q=80" alt="" width={44} height={44} />
                  <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&crop=faces&w=120&h=120&q=80" alt="" width={44} height={44} />
                </span>
                {/* Five boxed stars; the fifth is 70% filled for 4.7. */}
                <span className="rate-stars" role="img" aria-label="Rated 4.7 out of 5">
                  {[100, 100, 100, 100, 70].map((fill, i) => (
                    <span
                      key={i}
                      className="rate-star"
                      style={{ "--fill": `${fill}%` } as CSSProperties}
                    >
                      <Star size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                    </span>
                  ))}
                </span>
                <span className="hero-proof-text" aria-hidden="true">
                  4.7/5
                </span>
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
          <CloudParting />
        </section>

        <NightScene />
        <MoxHQ />
        <Clients />

        <ProofReel />

        <FeatureCards />

        {/* pinned: types in, Mox flips the audience, then daylight returns */}
        <AudienceToggle />

        <ProductTabs />

        <ResultsShowcase />

        <CommandCenter />

        <FourBrains />

        {/* after the four brains: the tools they work with, just before the numbers that count them */}
        <Integrations />

        <LanguagesWorld />

        {/* Dotted world map: Mellox work flowing between cities in real time */}

        {/* New capabilities: reuses the pricing page design tokens through the .px wrapper */}
        <div className="px">
          <PricingReveal />
        </div>

        <Testimonials />

        <FaqSplit />
      </main>

      {/* the footer goes dark with the dark theme, like every other page's (night-pages.css) */}
      <div className="night-scope">
        <Footer />
      </div>
    </div>
  );
}
