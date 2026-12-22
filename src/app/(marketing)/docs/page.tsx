import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import Footer from "@/marketing/components/Footer";
import DocsExplorer from "@/marketing/components/docs/DocsExplorer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { DOC_FAQS } from "@/marketing/lib/docs";
import "@/marketing/components/pricing/pricing.css";
import CtaBand from "@/marketing/components/cta/CtaBand";

export const metadata: Metadata = {
  title: "Docs: set up Brand DNA, GEO audits and publishing",
  description:
    "Guides and answers for setting up Brand DNA, running GEO and AEO audits, publishing content and managing agency clients in Mellox.",
  alternates: { canonical: "/docs" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: DOC_FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function DocsPage() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />

      <PageHero
        icon={<BookOpen aria-hidden="true" />}
        pill="Docs and FAQ"
        title="How to get the most out of Mellox"
        lede="Guides for setting up your brand, running audits, and managing clients."
        scene="soft"
      />


      <main id="main-content" tabIndex={-1}>
        <h2 className="sr-only">Mellox guides and documentation</h2>
        <DocsExplorer />

        <CtaBand
          title="Still stuck? We are one message away."
          text="Email the team and a human will get back to you. Paid plans get faster replies."
          primary={{ label: "Contact support", href: "mailto:support@mellox.ai" }}
          secondary={{ label: "Contact page", href: "/contact" }}
        />
      </main>

      <Footer />
    </div>
  );
}
