import PageHero from "@/components/page/PageHero";
import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import Link from "next/link";
import ContactForm from "@/components/contact/ContactForm";
import Footer from "@/components/Footer";
import PricingReveal from "@/components/pricing/PricingReveal";
import { PRESS_FORM } from "@/lib/contact";
import "@/components/pricing/pricing.css";
import "@/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Press and media inquiries",
  description: "Interview, article and media requests for the Mellox team.",
  alternates: { canonical: "/contact/press" },
};

export default function PressPage() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />
      <PageHero
        icon={<Newspaper aria-hidden="true" />}
        pill="Press and media"
        title="Press and media inquiries"
        lede="For interviews, articles, and media requests. Tell us about your story and deadline."
        scene="soft"
      />

      <main>
        <section className="px-section" style={{ paddingTop: 0 }}>
          <div className="px-inner ct-single">
            <p className="ct-back">
              <Link href="/contact">Back to contact</Link>
            </p>
            <ContactForm config={PRESS_FORM} id="press" />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
