import type { Metadata } from "next";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero, { type Scene } from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { LanguageFlag } from "@/marketing/components/solutions/Flag";
import {
  MONTHS,
  PLACES,
  PLACE_GROUPS,
  nearbyPlaces,
  placeAnswer,
  placeBySlug,
  placeFaqs,
  placeLanguages,
  placePath,
  placeRules,
  placeTitle,
  tradeHeading,
} from "@/marketing/lib/locations";
import { marketBySlug, marketPath } from "@/marketing/lib/markets";
import { SITE_NAME, SITE_URL, faqJsonLd } from "@/marketing/lib/seo";
import { solutionPath } from "@/marketing/lib/solutions";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

// a landscape per part of the world, so neighbouring pages don't all look the same
const SCENES: Scene[] = ["sunset", "valley", "agency", "blooms", "path", "brains", "soft"];
const SCHEMA_TYPE = { city: "City", state: "State", area: "Place" } as const;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PLACES.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = placeBySlug((await params).slug);
  if (!p) return {};
  const title = placeTitle(p);
  // the share picture comes from ./opengraph-image.tsx
  return {
    title,
    description: p.lede,
    alternates: { canonical: placePath(p.slug) },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${placePath(p.slug)}`,
      title: `${title} | ${SITE_NAME}`,
      description: p.lede,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description: p.lede,
    },
  };
}

export default async function LocationPage({ params }: Props) {
  const p = placeBySlug((await params).slug);
  if (!p) notFound();
  const market = marketBySlug(p.country);
  const group = PLACE_GROUPS.findIndex((g) => g.places.includes(p));
  const questions = placeFaqs(p);
  const rules = placeRules(p);
  const languages = placeLanguages(p);
  const url = `${SITE_URL}${placePath(p.slug)}`;
  const { "@context": _, ...faq } = faqJsonLd(questions);

  return (
    <div className="px mx ft sl lo relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              "@id": `${url}#service`,
              name: placeTitle(p),
              serviceType: "Social media marketing and AI search visibility",
              description: placeAnswer(p),
              url,
              provider: { "@id": `${SITE_URL}/#organization` },
              areaServed: {
                "@type": SCHEMA_TYPE[p.kind],
                name: p.name,
                ...(market && { containedInPlace: { "@type": "Country", name: market.name } }),
              },
              availableLanguage: languages,
            },
            { ...faq, "@id": `${url}#faq` },
          ],
        }}
      />
      <PricingReveal />
      <PageHero
        icon={market && <LanguageFlag country={market.flag} />}
        pill={p.region}
        title={placeTitle(p)}
        lede={p.lede}
        scene={SCENES[group % SCENES.length]}
      >
        <div className="ft-actions">
          <Link href="/signup" className="px-cta px-cta-lime">
            Get started
          </Link>
          <Link href="/pricing" className="ft-ghost">
            See pricing
          </Link>
        </div>
      </PageHero>

      <main id="main-content" tabIndex={-1}>
        <section className="sl-sec" aria-labelledby="lo-how">
          <div className="sl-answer">
            <img
              src="/Home/mox-tile/magnifier.webp"
              alt="The Mellox mascot with a magnifying glass"
              width={220}
              height={220}
            />
            <div>
              <h2 id="lo-how">What sells in {p.name}</h2>
              <p>{p.intro}</p>
            </div>
          </div>
        </section>

        <section className="sl-sec" aria-labelledby="lo-areas">
          <header className="sl-head">
            <h2 id="lo-areas">
              {p.kind === "state" ? `Different parts of ${p.name}` : `Around ${p.name}`}
            </h2>
            <p>Who you find there, and what to talk about.</p>
          </header>
          <ul className="sl-grid is-wide">
            {p.areas.map(([name, idea]) => (
              <li key={name} className="sl-card">
                <MapPin className="lo-pin" size={20} aria-hidden="true" />
                <h3>{name}</h3>
                <p>{idea}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="sl-sec" aria-labelledby="lo-year">
          <header className="sl-head">
            <h2 id="lo-year">The {p.name} content calendar</h2>
            <p>Local dates worth planning for, and what to post for each.</p>
          </header>
          <ol className="lo-year">
            {p.year.map(([month, event, idea]) => (
              <li key={event} className="sl-card">
                <span className="lo-month">{month ? MONTHS[month - 1] : "Moves"}</span>
                <div>
                  <h3>{event}</h3>
                  <p>{idea}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="sl-sec" aria-labelledby="lo-trades">
          <header className="sl-head">
            <h2 id="lo-trades">Post ideas by business</h2>
          </header>
          <ul className="sl-grid is-wide">
            {p.trades.map(([industry, idea]) => {
              const heading = tradeHeading(industry, p);
              return (
                heading && (
                  <li key={industry} className="sl-card">
                    <h3>
                      <Link href={solutionPath(industry)}>{heading.text}</Link>
                    </h3>
                    <p>{idea}</p>
                  </li>
                )
              );
            })}
          </ul>
        </section>

        <section className="sl-sec" aria-labelledby="lo-asks">
          <header className="sl-head">
            <h2 id="lo-asks">How people here ask</h2>
            <p>
              Examples of what a customer might type into Google or ChatGPT. If your website answers
              questions like these in plain text, you are easier to find and to recommend.
            </p>
          </header>
          <ul className="lo-asks">
            {p.asks.map((ask) => (
              <li key={ask} dir="auto">
                <Search size={17} aria-hidden="true" />
                {ask}
              </li>
            ))}
          </ul>
        </section>

        <section className="sl-sec" aria-labelledby="lo-mellox">
          <div className="sl-answer">
            <img
              src="/Home/mox-tile/calendar.webp"
              alt="The Mellox mascot holding a content calendar"
              width={220}
              height={220}
              loading="lazy"
            />
            <div>
              <h2 id="lo-mellox">Where Mellox comes in</h2>
              <p>{placeAnswer(p)}</p>
              <ul className="sl-chips" aria-label={`Languages for ${p.name}`}>
                {languages.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {rules.length > 0 && (
          <section className="sl-sec" aria-labelledby="lo-rules">
            <header className="sl-head">
              <h2 id="lo-rules">
                {rules.length > 1 ? "Advertising rules" : "An advertising rule"} to know
              </h2>
            </header>
            <div className="lo-rules">
              {rules.map((r) => (
                <div key={r.href} className="sl-card">
                  <p>{r.text}</p>
                  <a href={r.href} target="_blank" rel="noopener noreferrer">
                    {r.source}
                    <ArrowUpRight size={15} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              ))}
              <p className="lo-small">General information, not legal advice. Rules change.</p>
            </div>
          </section>
        )}

        <section className="sl-sec" aria-labelledby="lo-faq">
          <header className="sl-head">
            <h2 id="lo-faq">Questions from {p.name}</h2>
          </header>
          <div className="sl-faq">
            {questions.map((f) => (
              <details key={f.q} className="sl-card">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <nav className="sl-sec" aria-labelledby="lo-more">
          <header className="sl-head">
            <h2 id="lo-more">More places</h2>
          </header>
          <ul className="sl-links">
            {market && (
              <li>
                <Link href={marketPath(market.slug)}>
                  <LanguageFlag country={market.flag} />
                  {market.name}
                </Link>
              </li>
            )}
            {nearbyPlaces(p).map((x) => (
              <li key={x.slug}>
                <Link href={placePath(x.slug)}>
                  {x.name}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/locations" className="is-all">
                All places
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </nav>
      </main>

      <Footer />
    </div>
  );
}
