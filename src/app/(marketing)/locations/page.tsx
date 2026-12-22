import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { LanguageFlag } from "@/marketing/components/solutions/Flag";
import { PLACES, PLACE_GROUPS, placePath, placeTitle } from "@/marketing/lib/locations";
import { MARKETS, marketBySlug, marketPath } from "@/marketing/lib/markets";
import { SITE_URL } from "@/marketing/lib/seo";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

const title = "Social media marketing by city and region";
const description = `Local posting guides for ${PLACES.length} cities, states and areas: neighbourhoods, event calendars, post ideas and ad rules, from New York to Melbourne and Seoul.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/locations" },
  openGraph: {
    title: `${title} | Mellox AI`,
    description,
    url: `${SITE_URL}/locations`,
    images: ["/marketing/opengraph-image.png"],
  },
};

export default function LocationsPage() {
  return (
    <div className="px mx ft sl relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: title,
          itemListElement: PLACES.map((p, n) => ({
            "@type": "ListItem",
            position: n + 1,
            name: placeTitle(p),
            url: `${SITE_URL}${placePath(p.slug)}`,
          })),
        }}
      />
      <PricingReveal />
      <PageHero
        pill="Local guides"
        title="Marketing that knows where you are"
        lede="Neighbourhoods, local dates and post ideas for your city. Pick a place."
        scene="valley"
      />
      <main id="main-content" tabIndex={-1}>
        {PLACE_GROUPS.map((g) => (
          <section key={g.id} className="sl-sec" aria-labelledby={`lo-${g.id}`}>
            <div className="sl-group">
              <h2 id={`lo-${g.id}`}>{g.name}</h2>
            </div>
            <ul className="sl-grid">
              {g.places.map((p) => (
                <li key={p.slug}>
                  <Link href={placePath(p.slug)} className="sl-card">
                    <h3>
                      <LanguageFlag country={marketBySlug(p.country)?.flag ?? ""} />
                      {p.name}
                    </h3>
                    <p>
                      {p.areas
                        .slice(0, 3)
                        .map(([name]) => name)
                        .join(", ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="sl-sec" aria-labelledby="lo-countries">
          <header className="sl-head">
            <h2 id="lo-countries">By country</h2>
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
              <Link href="/solutions" className="is-all">
                By business type
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
