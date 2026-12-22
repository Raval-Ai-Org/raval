import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import Faq from "@/marketing/components/Faq";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { faqs } from "@/marketing/lib/faqs";
import { faqJsonLd } from "@/marketing/lib/seo";

export const metadata: Metadata = {
  title: "FAQ: questions about Mellox AI marketing",
  description:
    "Answers to common questions about Mellox, the AI marketing platform: how it learns your brand, what it publishes, AI search visibility, pricing, security and support.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd data={faqJsonLd(faqs)} />
      <PricingReveal />
      <PageHero
        icon={<HelpCircle aria-hidden="true" />}
        pill="FAQ"
        title="All your questions, answered"
        lede="Everything you need to know about how Mellox works."
        scene="soft"
      />
      <main id="main-content" tabIndex={-1}>
        <h2 className="sr-only">Frequently asked questions about Mellox</h2>
        <Faq
          standalone
          items={faqs}
          title="All your questions, answered"
          blurb="Everything you need to know about how Mellox works."
        />
      </main>
      <Footer />
    </div>
  );
}
