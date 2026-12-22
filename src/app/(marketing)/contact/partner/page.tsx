import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { Handshake } from "lucide-react";
import Link from "next/link";
import ContactForm from "@/marketing/components/contact/ContactForm";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { PARTNER_FORM } from "@/marketing/lib/contact";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Partner with Mellox: agency and technology",
  description:
    "Partner with Mellox AI: integration, agency, technology and co-marketing partnerships. Tell the team what you want to build together and we will reply.",
  alternates: { canonical: "/contact/partner" },
};

export default function PartnerPage() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />
      <PageHero
        icon={<Handshake aria-hidden="true" />}
        pill="Partner and collaboration"
        title="Partner and collaboration"
        lede="Explore collaboration and integration opportunities with Mellox."
        scene="soft"
      />

      <main id="main-content" tabIndex={-1}>
        <h2 className="sr-only">Partner with Mellox</h2>
        <section className="px-section" style={{ paddingTop: 0 }}>
          <div className="px-inner ct-single">
            <p className="ct-back">
              <Link href="/contact">Back to contact</Link>
            </p>
            <ContactForm config={PARTNER_FORM} id="partner" />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
