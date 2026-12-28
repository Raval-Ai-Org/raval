import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ShieldCheck, Star, Play } from "lucide-react";
import GlassFilter from "@/marketing/components/GlassFilter";
import Clients from "@/marketing/components/Clients";
import MoxHQ from "@/marketing/components/MoxHQ";
import NightScene from "@/marketing/components/NightScene";
import ProofReel from "@/marketing/components/ProofReel";
import HeroStart from "@/marketing/components/HeroStart";
import Image from "next/image";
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

/** The hills are the biggest thing on the first screen and live in CSS, where the browser finds them late. This asks for
    the right one (day, evening or night; phone or desktop) while the page is still being read. */
const PRELOAD_HILLS = `(function(){var d=document,s=d.documentElement.getAttribute('data-sky'),l=d.createElement('link');l.rel='preload';l.as='image';l.setAttribute('fetchpriority','high');l.href='/Home/scene/hills'+(s?'-'+s:'')+(matchMedia('(max-width: 760px)').matches?'-m':'')+'.avif';d.head.appendChild(l)})()`;

export default function Home() {
  return (
    <div className="mx-home relative flex min-h-screen flex-1 flex-col overflow-x-clip text-white">
      <script dangerouslySetInnerHTML={{ __html: PRELOAD_HILLS }} />
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col">
        {/* Hero: one scroll-driven shot (see hero-scene.css). The copy lifts away, the clouds part, the hills sink
            away, the meadow rises and the app window grows to centre stage. */}
        <section className="sky-scene" aria-label="Mellox AI">
          <div className="sky-stage hero-sky">
            <div className="sky-meadow" aria-hidden="true" />
            <div className="sky-sun" aria-hidden="true" />
            <div className="sky-cloud sky-cloud-1" aria-hidden="true">
              <img
                src="/Home/scene/cloud-1.webp"
                srcSet="/Home/scene/cloud-1-m.webp 560w, /Home/scene/cloud-1.webp 1185w"
                sizes="(max-width: 760px) 60vw, 38vw"
                alt=""
                width={1185}
                height={689}
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <div className="sky-cloud sky-cloud-2" aria-hidden="true">
              <img
                src="/Home/scene/cloud-3.webp"
                srcSet="/Home/scene/cloud-3-m.webp 560w, /Home/scene/cloud-3.webp 1192w"
                sizes="(max-width: 760px) 55vw, 33vw"
                alt=""
                width={1192}
                height={714}
                decoding="async"
              />
            </div>
            <div className="sky-cloud sky-cloud-3" aria-hidden="true">
              <img
                src="/Home/scene/cloud-1.webp"
                srcSet="/Home/scene/cloud-1-m.webp 560w, /Home/scene/cloud-1.webp 1185w"
                sizes="17vw"
                alt=""
                width={1185}
                height={689}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="sky-cloud sky-cloud-4" aria-hidden="true">
              <img
                src="/Home/scene/cloud-3.webp"
                srcSet="/Home/scene/cloud-3-m.webp 560w, /Home/scene/cloud-3.webp 1192w"
                sizes="15vw"
                alt=""
                width={1192}
                height={714}
                loading="lazy"
                decoding="async"
              />
            </div>
            <GlassFilter />
            <Navbar />

            <div className="sky-copy">
              <HeroHeadline />

              {/* two lines at most: what it is, and the promise behind the headline */}
              <p className="hero-sub">
                The AI marketing team that turns your website into posts, ads and replies.{" "}
                <strong>Nothing goes out until you say yes.</strong>
              </p>

              <HeroStart />

              {/* one small line of reassurance, like an app's "available on" note */}
              <ul className="hero-points" aria-label="Why brands pick Mellox">
                <li>
                  <ShieldCheck className="hero-point-icon is-secure" aria-hidden="true" />
                  Private &amp; secure
                </li>
                <li className="hero-rating">
                  <span className="hero-proof-faces" aria-hidden="true">
                    <Image
                      src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces&w=88&h=88&q=75"
                      alt=""
                      width={28}
                      height={28}
                    />
                    <Image
                      src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=88&h=88&q=75"
                      alt=""
                      width={28}
                      height={28}
                    />
                    <Image
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&crop=faces&w=88&h=88&q=75"
                      alt=""
                      width={28}
                      height={28}
                    />
                  </span>
                  {/* five boxed stars; the fifth is 70% filled for 4.7 */}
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
                  <b>4.7/5</b>
                </li>
              </ul>
            </div>

            <div className="sky-mist" aria-hidden="true" />
            <div className="sky-dusk" aria-hidden="true" />

            {/* the video badge rides with the app window (same place, same move) but sits above the mist, just under it */}
            <div className="sky-watch">
              <Link href="/demo#watch" className="hero-watch">
                <b className="hero-watch-play">
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                </b>
                Watch the video <span aria-hidden="true">→</span>
              </Link>
            </div>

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
        {/* always at night, in both themes (night.css) */}
        <div className="night-zone">
          <MoxHQ />
          <Clients />
          <ProofReel />
          <FeatureCards />
        </div>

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
