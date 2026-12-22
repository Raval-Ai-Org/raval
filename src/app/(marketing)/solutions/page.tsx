import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { SITE_URL } from "@/marketing/lib/seo";
import { INDUSTRIES, SOLUTION_GROUPS, solutionPath } from "@/marketing/lib/solutions";
import { MARKETS, marketPath } from "@/marketing/lib/markets";
import { LanguageFlag } from "@/marketing/components/solutions/Flag";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

const description = `Social media marketing, SEO and AI-search visibility for ${INDUSTRIES.length} kinds of business: cafés, plumbers, hotels, clinics, shops, agencies and more.`;

export const metadata: Metadata = {
  title: "AI marketing for your kind of business",
  description,
  alternates: { canonical: "/solutions" },
  openGraph: {
    title: "AI marketing for your kind of business | Mellox AI",
    description,
    images: ["/marketing/opengraph-image.png"],
  },
};

const ART = ["relax", "magnifier", "thumbs", "calendar", "thinking", "jump"];

export default function SolutionsPage() {
  return (
    <div className="px mx ft sl relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Mellox marketing by business type",
          itemListElement: INDUSTRIES.map((i, n) => ({
            "@type": "ListItem",
            position: n + 1,
            name: i.name,
            url: `${SITE_URL}${solutionPath(i.slug)}`,
          })),
        }}
      />
      <PricingReveal />
      <PageHero
        pill="Solutions"
        title="Marketing for your kind of business"
        lede="Mellox knows that a café, a plumber and a law firm don't post the same things. Pick yours."
        scene="soft"
      />
      <main id="main-content" tabIndex={-1}>
        {SOLUTION_GROUPS.map((group, g) => (
          <section key={group} className="sl-sec" aria-labelledby={`sl-g${g}`}>
            <div className="sl-group">
              <img
                src={`/Home/mox-tile/${ART[g % ART.length]}.webp`}
                alt=""
                width={120}
                height={120}
                loading="lazy"
              />
              <h2 id={`sl-g${g}`}>{group}</h2>
            </div>
            <ul className="sl-grid">
              {INDUSTRIES.filter((i) => i.group === group).map((i) => (
                <li key={i.slug}>
                  <Link href={solutionPath(i.slug)} className="sl-card">
                    <h3>{i.name}</h3>
                    <p>{i.angles.slice(0, 2).join(". ")}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="sl-sec" aria-labelledby="sl-countries">
          <header className="sl-head">
            <h2 id="sl-countries">By country</h2>
          </header>
          <ul className="sl-links">
            {MARKETS.map((m) => (
              <li key={m.slug}>
                <Link href={marketPath(m.slug)}>
                  <LanguageFlag country={m.flag} />
                  {m.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/locations" className="is-all">
                By city and region
              </Link>
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
