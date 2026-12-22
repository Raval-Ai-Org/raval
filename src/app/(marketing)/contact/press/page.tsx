import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import Link from "next/link";
import ContactForm from "@/marketing/components/contact/ContactForm";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { PRESS_FORM } from "@/marketing/lib/contact";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Press and media inquiries",
  description:
    "Press and media inquiries for Mellox AI: interview, article and speaking requests for the founders and the team, answered by the Mellox communications contact.",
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

      <main id="main-content" tabIndex={-1}>
        <h2 className="sr-only">Press and media contact</h2>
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
