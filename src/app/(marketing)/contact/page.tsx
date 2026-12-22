import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import ContactForm from "@/marketing/components/contact/ContactForm";
import Faq from "@/marketing/components/Faq";
import ContactPaths from "@/marketing/components/contact/ContactPaths";
import { CONTACT_FAQS, SUPPORT_FORM } from "@/marketing/lib/contact";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Contact Mellox: support, billing and sales",
  description:
    "Talk to a human, or just send us a message. Reach the Mellox team for support, billing, agency onboarding and Scale plan pricing.",
  alternates: { canonical: "/contact" },
};

const CHANNELS = [
  {
    t: "Email support",
    d: "Starter gets email support, Growth gets 24 hour replies, Agency gets priority support and an onboarding call.",
    a: "support@mellox.ai",
    h: "mailto:support@mellox.ai",
  },
  {
    t: "Scale and volume pricing",
    d: "Networks and large teams get a dedicated success manager and pricing built around the roster.",
    a: "Talk to us",
    h: "mailto:support@mellox.ai?subject=Mellox%20Scale%20plan",
  },
  {
    t: "Look it up first",
    d: "Guides and quick answers on audits, approvals, clients and billing.",
    a: "Docs and FAQ",
    h: "/docs",
  },
];

export default function ContactPage() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />
      <PageHero
        icon={<MessageCircle aria-hidden="true" />}
        pill="Contact and support"
        title="Talk to a human, or just send us a message."
        lede="Questions about plans, billing or getting set up? The Mellox team reads every message."
        scene="valley"
      />

      <main id="main-content" tabIndex={-1}>
        <h2 className="sr-only">Ways to contact Mellox</h2>
        <ContactPaths />
        <section id="contact" className="px-section">
          <div className="px-inner ct-grid">
            <ContactForm config={SUPPORT_FORM} />
            <aside className="px-card ct-side" data-reveal style={{ transitionDelay: "90ms" }}>
              <h3>Other ways to reach us</h3>
              {CHANNELS.map((c) => (
                <div key={c.t} className="ct-ch">
                  <b>{c.t}</b>
                  <span>{c.d}</span>
                  <span>
                    <a href={c.h}>{c.a}</a>
                  </span>
                </div>
              ))}
            </aside>
          </div>
        </section>
        <Faq
          items={CONTACT_FAQS}
          title="Contact questions, answered."
          blurb="Who to reach, how fast we reply and where to start."
        />
      </main>
      <Footer />
    </div>
  );
}
