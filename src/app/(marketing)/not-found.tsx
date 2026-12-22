import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { Compass } from "lucide-react";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/legal/not-found.css";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/pricing", label: "Pricing", hint: "Plans and credits" },
  { href: "/compare", label: "Compare", hint: "How Mellox stacks up" },
  { href: "/docs", label: "Docs and FAQ", hint: "Guides and answers" },
  { href: "/contact", label: "Contact", hint: "Talk to the team" },
];

export default function NotFound() {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PageHero
        icon={<Compass aria-hidden="true" />}
        pill="Error 404"
        title="This page got lost"
        lede="The page you are looking for does not exist, or it has moved. Let's get you back on track."
        scene="path"
      >
        <div className="ph-actions">
          <Link href="/" className="px-cta px-cta-lime">
            Back to home
          </Link>
          <Link href="/contact" className="ft-ghost">
            Contact support
          </Link>
        </div>
      </PageHero>


      <main id="main-content" tabIndex={-1}>
        <section className="px-section">
          <div className="px-inner">
            <ul className="nf-links">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="px-card nf-link">
                    <b>{l.label}</b>
                    <span>{l.hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
