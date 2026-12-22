import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { CalendarCheck, Check } from "lucide-react";
import Link from "next/link";
import ContactForm from "@/marketing/components/contact/ContactForm";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import WatchVideo from "@/marketing/components/WatchVideo";
import { DEMO_FORM, DEMO_INTERESTS } from "@/marketing/lib/contact";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/contact/contact.css";
import "@/marketing/components/demo/demo.css";

export const metadata: Metadata = {
  title: "Book a demo of Mellox on your own brand",
  description:
    "See Mellox on your own brand. Book a demo with the team to learn how Brand DNA, AI visibility and publishing work for your agency or company.",
  alternates: { canonical: "/demo" },
};

// optional: a scheduling link (Calendly, Cal.com, HubSpot...) shown as a quick way to pick a time
const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL;

const STEPS = [
  {
    title: "Tell us about your team",
    text: "Share your website, how many brands you manage and what you want to solve.",
  },
  {
    title: "We reach out to arrange a time",
    text: "Someone from the Mellox team replies to your email to find a time that suits you.",
  },
  {
    title: "See it on your own brand",
    text: "We walk through Mellox using your website, then talk through the plan that fits.",
  },
];

const SEE = [
  "A Brand DNA built from your own website",
  "How AI assistants describe your brand, and the fixes that follow",
  "Content planning, approvals and native publishing",
  "Agency Mode: client workspaces, portals and pooled credits",
  "Pricing and the plan that fits your roster",
];

// ?interest=scale (or agency, startup, business) preselects the form
const INTEREST_MAP: Record<string, string> = {
  scale: DEMO_INTERESTS[3],
  agency: DEMO_INTERESTS[0],
  startup: DEMO_INTERESTS[1],
  business: DEMO_INTERESTS[2],
};

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ interest?: string }>;
}) {
  const { interest } = await searchParams;
  const defaults = { interest: INTEREST_MAP[(interest ?? "").toLowerCase()] ?? "" };

  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      <PageHero
        icon={<CalendarCheck aria-hidden="true" />}
        pill="Book a demo"
        title="See Mellox working on your brand."
        lede="Talk to the team, see it run on your own website, and find out which plan fits. Built for agencies and teams with more than one brand to look after."
        scene="agency"
      >
        {BOOKING_URL && (
          <div className="ph-actions">
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-cta px-cta-lime"
            >
              Pick a time now
            </a>
          </div>
        )}
      </PageHero>

      <main id="main-content" tabIndex={-1}>
        <WatchVideo />

        <h2 className="sr-only">Book your Mellox demo</h2>
        <section className="px-section mx-lifted">
          <div className="px-inner dm-grid">
            <div className="dm-left">
              <div data-reveal>
                <p className="mx-label">
                  <span className="pz-sec-pill">What happens next</span>
                </p>
                <ol className="dm-steps">
                  {STEPS.map((s, i) => (
                    <li key={s.title}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h3>{s.title}</h3>
                        <p>{s.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="px-card dm-see" data-reveal>
                <h3>What we will show you</h3>
                <ul>
                  {SEE.map((t) => (
                    <li key={t}>
                      <Check size={18} aria-hidden="true" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="dm-alt" data-reveal>
                Prefer to look around first? <a href="/signup">Get started</a>, or read the{" "}
                <Link href="/docs">docs</Link> and <Link href="/pricing">pricing</Link>.
              </p>
            </div>

            <div className="dm-form">
              <ContactForm config={DEMO_FORM} id="demo-form" defaults={defaults} />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
