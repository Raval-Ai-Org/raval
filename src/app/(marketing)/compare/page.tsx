import type { Metadata } from "next";
import CompareHero from "@/marketing/components/compare/CompareHero";
import CompareReasons from "@/marketing/components/compare/CompareReasons";
import CompareTable from "@/marketing/components/compare/CompareTable";
import Faq from "@/marketing/components/Faq";
import Footer from "@/marketing/components/Footer";
import GlassFilter from "@/marketing/components/GlassFilter";
import Navbar from "@/marketing/components/Navbar";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { COMPARE_FAQS } from "@/marketing/lib/compare";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/compare/compare.css";
import "@/marketing/components/page/page.css";

export const metadata: Metadata = {
  title: "Compare Mellox AI with Pomelli, Profound and Jasper",
  description:
    "A feature by feature comparison of Mellox AI with 15 other AI marketing platforms: brand memory, content, AEO and GEO monitoring, and agency mode.",
  alternates: { canonical: "/compare" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: COMPARE_FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function ComparePage() {
  return (
    <div className="px relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />

      {/* the navigation floats over the sky, as on pricing */}
      <header className="relative z-50">
        <GlassFilter />
        <Navbar />
      </header>

      <main id="main-content" tabIndex={-1}>
        <CompareHero />
        <CompareTable />
        <CompareReasons />
        <div className="mx">
          <Faq
            items={COMPARE_FAQS}
            title="Comparison questions, answered."
            blurb="How we scored the platforms and what the table does and does not tell you."
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
