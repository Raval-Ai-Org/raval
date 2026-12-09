import PageHero from "@/components/page/PageHero";
import type { Metadata } from "next";
import { Plug } from "lucide-react";
import Link from "next/link";
import Footer from "@/components/Footer";
import PricingReveal from "@/components/pricing/PricingReveal";
import IntegrationSections from "@/components/integrations/IntegrationSections";
import { FAQS } from "@/lib/integrations";
import "@/components/pricing/pricing.css";
import "@/components/features/features.css";
import "@/components/integrations/hub.css";

export const metadata: Metadata = {
  title: "Integrations for Claude, ChatGPT, Slack and Canva",
  description:
    "Connect Google Analytics and Search Console, Meta, LinkedIn, X, TikTok, YouTube, Pinterest, WordPress, Webflow and GitHub to Mellox.",
  alternates: { canonical: "/integrations" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function IntegrationsPage() {
  return (
    <div className="px mx ft relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />

      <PageHero
        icon={<Plug aria-hidden="true" />}
        pill="Integrations"
        title="Connect the channels that matter."
        lede="Claude and ChatGPT over MCP, Slack, Notion and Canva, plus Google, Meta and every social platform your audience uses, working together in one workspace."
        scene="valley"
      >
        <div className="ft-actions">
          <a href="https://app.mellox.ai" className="px-cta px-cta-lime">
            Get started
          </a>
          <Link href="/pricing" className="ft-ghost">
            See pricing
          </Link>
        </div>
      </PageHero>


      <main>
        <IntegrationSections />

        <section className="px-section">
          <div className="px-inner">
            <p className="mx-label">
              <span className="pz-sec-pill">Questions</span>
            </p>
            <div className="ft-faq">
              {FAQS.map((q) => (
                <details key={q.q} className="ft-q" data-reveal>
                  <summary>{q.q}</summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="io-end">
          <span>Missing a channel you need? Tell us what you would like to connect.</span>
          <Link href="/contact" className="ft-ghost">
            Contact us
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
