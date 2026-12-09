import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/page/PageHero";
import PricingReveal from "@/components/pricing/PricingReveal";
import { faqs } from "@/lib/faqs";
import { faqJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "FAQ: questions about Mellox AI marketing",
  description: "Answers to common questions about Mellox, the AI marketing platform: how it learns your brand, what it publishes, AI search visibility, pricing, security and support.",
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
      <main>
        <h2 className="sr-only">Frequently asked questions about Mellox</h2>
        <Faq standalone items={faqs} title="All your questions, answered" blurb="Everything you need to know about how Mellox works." />
      </main>
      <Footer />
    </div>
  );
}
