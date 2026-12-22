import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import { LanguageFlag } from "@/marketing/components/solutions/Flag";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import {
  MARKETS,
  marketAdvice,
  marketBySlug,
  marketDescription,
  marketFaqs,
  marketPath,
} from "@/marketing/lib/markets";
import { placePath, placesIn } from "@/marketing/lib/locations";
import { SITE_NAME, SITE_URL } from "@/marketing/lib/seo";
import { lower, solutionPath } from "@/marketing/lib/solutions";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return MARKETS.map((m) => ({ slug: m.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = marketBySlug((await params).slug);
  if (!m) return {};
  const title = `AI marketing for businesses ${m.in}`;
  const description = marketDescription(m);
  return {
    title,
    description,
    alternates: { canonical: marketPath(m.slug) },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${marketPath(m.slug)}`,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: ["/marketing/opengraph-image.png"],
    },
  };
}

export default async function MarketPage({ params }: Props) {
  const m = marketBySlug((await params).slug);
  if (!m) notFound();
  const advice = marketAdvice(m);
  const questions = marketFaqs(m);
  const places = placesIn(m.slug);

  return (
    <div className="px mx ft sl relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: `AI marketing for businesses ${m.in}`,
              serviceType: "Social media marketing and AI search visibility",
              url: `${SITE_URL}${marketPath(m.slug)}`,
              provider: { "@id": `${SITE_URL}/#organization` },
              areaServed: { "@type": "Country", name: m.name },
              availableLanguage: m.languages,
            },
            {
              "@type": "FAQPage",
              mainEntity: questions.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ],
        }}
      />
      <PricingReveal />
      <PageHero
        pill={m.name}
        title={`AI marketing for businesses ${m.in}`}
        lede={`Mellox writes in ${m.languages.join(" and ")}, plans around your holidays and publishes after your OK.`}
        scene="valley"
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
        <section className="sl-sec" aria-labelledby="mk-glance">
          <header className="sl-head">
            <h2 id="mk-glance">
              <LanguageFlag country={m.flag} /> {m.name} at a glance
            </h2>
            <p>{m.note}</p>
          </header>
          <dl className="sl-stats">
            <div className="sl-card">
              <dt>Mellox writes in</dt>
              <dd>{m.languages.join(", ")}</dd>
            </div>
            <div className="sl-card">
              <dt>Weekend</dt>
              <dd>{m.weekend}</dd>
            </div>
            <div className="sl-card">
              <dt>Your currency</dt>
              <dd>{m.currency}</dd>
            </div>
          </dl>
        </section>

        <section className="sl-sec" aria-labelledby="mk-dates">
          <header className="sl-head">
            <h2 id="mk-dates">Dates to plan for</h2>
          </header>
          <ul className="sl-grid">
            {m.moments.map((x) => (
              <li key={x.name} className="sl-card">
                <h3>{x.name}</h3>
                <p>{x.when}</p>
              </li>
            ))}
          </ul>
        </section>

        {advice.length > 0 && (
          <section className="sl-sec" aria-labelledby="mk-by">
            <header className="sl-head">
              <h2 id="mk-by">What works, by business type</h2>
              <p>
                What to show and what to avoid for this region, from the research Mellox works with.
              </p>
            </header>
            <ul className="sl-grid is-wide">
              {advice.map((a) => (
                <li key={a.slug} className="sl-card">
                  <h3>
                    <Link href={solutionPath(a.slug)}>{a.name}</Link>
                  </h3>
                  <p>
                    <strong>Show:</strong> {a.show}
                  </p>
                  {a.avoid && (
                    <p>
                      <strong>Avoid:</strong> {lower(a.avoid)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {places.length > 0 && (
          <section className="sl-sec" aria-labelledby="mk-places">
            <header className="sl-head">
              <h2 id="mk-places">Local guides</h2>
            </header>
            <ul className={places.length < 4 ? "sl-grid is-wide" : "sl-grid"}>
              {places.map((p) => (
                <li key={p.slug}>
                  <Link href={placePath(p.slug)} className="sl-card">
                    <h3>{p.name}</h3>
                    <p>{p.lede}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {m.rule && (
          <section className="sl-sec" aria-labelledby="mk-rule">
            <header className="sl-head">
              <h2 id="mk-rule">An advertising rule to know</h2>
            </header>
            <div className="lo-rules">
              <div className="sl-card">
                <p>{m.rule.text}</p>
                <a href={m.rule.href} target="_blank" rel="noopener noreferrer">
                  {m.rule.source}
                  <ArrowUpRight size={15} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
              <p className="lo-small">General information, not legal advice. Rules change.</p>
            </div>
          </section>
        )}

        <section className="sl-sec" aria-labelledby="mk-faq">
          <header className="sl-head">
            <h2 id="mk-faq">Questions from {m.name}</h2>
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

        <nav className="sl-sec" aria-label="Other countries">
          <ul className="sl-links">
            {MARKETS.filter((x) => x.slug !== m.slug).map((x) => (
              <li key={x.slug}>
                <Link href={marketPath(x.slug)}>
                  {x.name}
                  <ArrowUpRight size={15} aria-hidden="true" />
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
        </nav>
      </main>
      <Footer />
    </div>
  );
}
