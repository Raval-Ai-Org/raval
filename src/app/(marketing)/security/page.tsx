import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { CONTROL, DOCS, ENTERPRISE, FAQS, PROTECT, type TrustItem } from "@/marketing/lib/security";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/features/features.css";
import "@/marketing/components/security/security.css";

export const metadata: Metadata = {
  title: "Security and trust: how Mellox protects your data",
  description:
    "How Mellox keeps your brand data private, what you control, how approvals work, and where to ask your security questions.",
  alternates: { canonical: "/security" },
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

function Cards({ items }: { items: TrustItem[] }) {
  return (
    <div className="ft-grid">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <div key={it.title} className="ft-item" data-reveal>
            <span className="ft-icon">
              <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function SecurityPage() {
  return (
    <div className="px mx ft relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />

      <PageHero
        icon={<ShieldCheck aria-hidden="true" />}
        pill="Security and trust"
        title="Your brand data, in your hands."
        lede="What stays private, what you control, and how to reach us with security questions. Plain language, no marketing fog."
        scene="brains"
      />

      <main id="main-content" tabIndex={-1}>
        <section className="px-section" style={{ paddingTop: 0 }}>
          <div className="px-inner">
            <p className="mx-label">
              <span className="pz-sec-pill">What you control</span>
            </p>
            <div className="ft-head" data-reveal>
              <h2>You decide who sees what, and what goes live.</h2>
              <p>The controls built into every workspace.</p>
            </div>
            <Cards items={CONTROL} />
          </div>
        </section>

        <section className="px-section">
          <div className="px-inner">
            <p className="mx-label">
              <span className="pz-sec-pill">How we protect data</span>
            </p>
            <div className="ft-head" data-reveal>
              <h2>How we handle your information.</h2>
              <p>
                The measures below are the ones described in our{" "}
                <Link href="/privacy#security">Privacy Policy</Link>.
              </p>
            </div>
            <Cards items={PROTECT} />
            <p className="sc-note" data-reveal>
              No system is perfectly secure, so we do not promise the impossible. If you suspect a
              problem with your account, tell us straight away at{" "}
              <a href="mailto:support@mellox.ai">support@mellox.ai</a>.
            </p>
          </div>
        </section>

        <section className="px-section">
          <div className="px-inner">
            <p className="mx-label">
              <span className="pz-sec-pill">For larger teams</span>
            </p>
            <div className="px-card sc-ent" data-reveal>
              <div>
                <h2>Bigger roster, more controls.</h2>
                <ul>
                  {ENTERPRISE.map((e) => (
                    <li key={e}>
                      <Check size={18} aria-hidden="true" />
                      {e}
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/contact" className="px-cta px-cta-lime">
                Talk to us
              </Link>
            </div>
            <p className="sc-note" data-reveal>
              This page does not list third-party certifications or audit reports. If your security
              team needs a questionnaire answered, or details such as hosting and subprocessors,
              email <a href="mailto:support@mellox.ai">support@mellox.ai</a> and tell us what you
              need.
            </p>
          </div>
        </section>

        <section className="px-section">
          <div className="px-inner">
            <p className="mx-label">
              <span className="pz-sec-pill">Read the details</span>
            </p>
            <div className="sc-docs">
              {DOCS.map((d) => (
                <Link key={d.href} href={d.href} className="ft-more-card" data-reveal>
                  <h3>{d.label}</h3>
                  <p>{d.text}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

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
      </main>

      <Footer />
    </div>
  );
}
