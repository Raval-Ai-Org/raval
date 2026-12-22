import type { Metadata } from "next";
import Link from "next/link";
import FeatureGroups, { GROUPS } from "@/marketing/components/features/FeatureGroups";
import HashScroll from "@/marketing/components/features/HashScroll";
import Footer from "@/marketing/components/Footer";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import ZenHead from "@/marketing/components/pricing/ZenHead";
import { FEATURES } from "@/marketing/lib/features";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/pricing/pricing-zen.css";
import "@/marketing/components/features/features.css";
import "@/marketing/components/features/all-features.css";
import "@/marketing/components/mellox2/mellox2.css";

export const metadata: Metadata = {
  title: "Features: everything Mellox does for your marketing",
  description:
    "Brand DNA, Studio, Autopilot, campaigns, AI visibility, analytics, publishing and Agency Mode: everything Mellox does for your marketing, on one page.",
  alternates: { canonical: "/features" },
};

/** One question per feature, six in all, shown at the foot of the page and described to search engines. */
const QUESTIONS = FEATURES.filter((f) => f.slug !== "four-brains").map((f) => f.faqs[0]);

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: QUESTIONS.map((q) => ({
    "@type": "Question",
    name: q.q,
    acceptedAnswer: { "@type": "Answer", text: q.a },
  })),
};

export default function FeaturesPage() {
  return (
    <div className="px mx ft af relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />
      <HashScroll />
      <PageHero
        pill="Features"
        title="Everything Mellox does for your marketing."
        lede="Understand your brand, make the content, publish it, and see what worked. Mellox does the work; you stay in charge."
        scene="valley"
      >
        <div className="ft-actions">
          <a href="/signup" className="px-cta px-cta-lime">
            Get started
          </a>
          <Link href="/pricing" className="ft-ghost">
            See pricing
          </Link>
        </div>
        <nav className="ig-jump" aria-label="Jump to a feature">
          {GROUPS.map((g) => (
            <a key={g.id} href={`#${g.id}`}>
              {g.label}
            </a>
          ))}
          <a href="#questions">Questions</a>
        </nav>
      </PageHero>

      <main id="main-content" tabIndex={-1}>
        <FeatureGroups />
        <section id="questions" className="af-group">
          <ZenHead
            label="Questions"
            title="Good to know."
            blurb="Short answers about how these features work."
          />
          <div className="af-faqs" data-reveal>
            {QUESTIONS.map((q) => (
              <details key={q.q} className="ft-q">
                <summary>{q.q}</summary>
                <p>{q.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
