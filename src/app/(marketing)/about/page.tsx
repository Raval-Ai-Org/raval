import type { Metadata } from "next";
import { Compass, Route, ListChecks } from "lucide-react";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import GlassFilter from "@/marketing/components/GlassFilter";
import Navbar from "@/marketing/components/Navbar";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { PRINCIPLES } from "@/marketing/lib/about";
import Founders from "@/marketing/components/about/Founders";
import MissionVision from "@/marketing/components/about/MissionVision";
import StatsRow from "@/marketing/components/about/StatsRow";
import LoopVideo from "@/marketing/components/about/LoopVideo";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/pricing/pricing-zen.css";
import "@/marketing/components/about/about.css";

export const metadata: Metadata = {
  title: "About Mellox: the AI marketing team for your brand",
  description:
    "Mellox is the AI marketing team that learns your brand, creates and publishes on-brand content, and gets you recommended by ChatGPT, Gemini and Perplexity.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="px relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      <header className="relative z-50">
        <GlassFilter />
        <Navbar />
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="pz-sky pz-sky-about" aria-labelledby="ab-title">
          <div className="pz-clouds" aria-hidden="true" />
          <div className="pz-head">
            <p className="pz-pill">About</p>
            <h1 id="ab-title">Shaping the Future of AI Marketing</h1>
            <p className="pz-lede">
              The AI marketing team, built so you stop paying for ten tools to do one job.
            </p>
          </div>
          <div className="pz-about-video" data-reveal>
            <LoopVideo src="/Home/about-meadow.mp4" poster="/Home/about-meadow-poster.webp" />
          </div>
        </section>

        {/* Founders: the first thing after the opening, then the rest */}
        <section id="founders" aria-labelledby="fc-title">
          <Founders />
        </section>

        <StatsRow />

        <section className="ab-split" aria-label="Our values">
          <div className="ab-split-in">
            <div data-reveal>
              <h2>What we stand for</h2>
              <p>
                Four ideas we hold ourselves to, in how we build the product and how we treat the
                people who use it.
              </p>
              <Link href="/demo" className="ab-split-cta">
                Book a demo
                <i aria-hidden="true">→</i>
              </Link>
            </div>
            <div data-reveal style={{ transitionDelay: "90ms" }}>
              <h2>Our values</h2>
              <ul>
                {[
                  { Icon: Compass, t: PRINCIPLES[0] },
                  { Icon: Route, t: PRINCIPLES[1] },
                  { Icon: ListChecks, t: PRINCIPLES[2] },
                ].map(({ Icon, t }) => (
                  <li key={t.n}>
                    <span aria-hidden="true">
                      <Icon size={20} strokeWidth={1.8} />
                    </span>
                    <p>
                      <b>{t.title}:</b> {t.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <MissionVision />
      </main>

      <Footer />
    </div>
  );
}
