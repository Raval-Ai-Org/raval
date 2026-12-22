import type { Metadata } from "next";
import { ArrowUpRight, Check, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero, { type Scene } from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { SITE_NAME, SITE_URL } from "@/marketing/lib/seo";
import { ideasByPlace, placePath } from "@/marketing/lib/locations";
import { SITE_LANGUAGES } from "@/marketing/lib/languages";
import { MARKETS, marketPath } from "@/marketing/lib/markets";
import { PLANS } from "@/marketing/lib/pricing";
import {
  HOW_STEPS,
  INDUSTRIES,
  REGION_NAMES,
  SOLUTION_GROUPS,
  faqs,
  industryBySlug,
  lower,
  metaDescription,
  metaTitle,
  shortAnswer,
  solutionPath,
} from "@/marketing/lib/solutions";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

// one landscape per group, so neighbouring pages don't all look the same
const SCENES: Scene[] = ["sunset", "agency", "blooms", "valley", "brains", "path"];

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = industryBySlug((await params).slug);
  if (!i) return {};
  const title = metaTitle(i);
  const description = metaDescription(i);
  return {
    title,
    description,
    alternates: { canonical: solutionPath(i.slug) },
    openGraph: {
      type: "website",
      url: `${SITE_URL}${solutionPath(i.slug)}`,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: ["/marketing/opengraph-image.png"],
    },
    twitter: { card: "summary_large_image", title: `${title} | ${SITE_NAME}`, description },
  };
}

export default async function SolutionPage({ params }: Props) {
  const i = industryBySlug((await params).slug);
  if (!i) notFound();
  const questions = faqs(i);
  const name = lower(i.name);
  const related = INDUSTRIES.filter((x) => x.group === i.group && x.slug !== i.slug);
  const url = `${SITE_URL}${solutionPath(i.slug)}`;
  const starter = PLANS[0];
  const local = ideasByPlace(i.slug).slice(0, 9);

  return (
    <div className="px mx ft sl relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              "@id": `${url}#service`,
              name: `Social media marketing for ${name}`,
              serviceType: "Social media marketing and AI search visibility",
              description: shortAnswer(i),
              url,
              provider: { "@id": `${SITE_URL}/#organization` },
              audience: { "@type": "BusinessAudience", audienceType: i.label },
              areaServed: "Worldwide",
            },
            {
              "@type": "FAQPage",
              "@id": `${url}#faq`,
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
        pill={i.label}
        title={`Social media marketing for ${name}`}
        lede={`Mellox plans your week, makes the posts and publishes them for ${i.one}. Nothing goes out until you say so.`}
        scene={SCENES[SOLUTION_GROUPS.indexOf(i.group) % SCENES.length]}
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
        <section className="sl-sec" aria-labelledby="sl-answer">
          <div className="sl-answer">
            <img
              src="/Home/mox-tile/wave.webp"
              alt="The Mellox mascot waving"
              width={220}
              height={220}
            />
            <div>
              <h2 id="sl-answer">The short answer</h2>
              <p>{shortAnswer(i)}</p>
            </div>
          </div>
        </section>

        <section className="sl-sec" aria-labelledby="sl-get">
          <header className="sl-head">
            <h2 id="sl-get">What you get for {i.one}</h2>
          </header>
          <dl className="sl-stats">
            <div className="sl-card">
              <dt>
                image posts a month on {starter.name}, with text posts, captions and articles
                included
              </dt>
              <dd>{starter.imagePosts.replace(/[^0-9,]/g, "")}</dd>
            </div>
            <div className="sl-card">
              <dt>languages Mellox writes your content in</dt>
              <dd>{SITE_LANGUAGES.length}</dd>
            </div>
            <div className="sl-card">
              <dt>networks you can publish to from one calendar</dt>
              <dd>8</dd>
            </div>
            <div className="sl-card">
              <dt>a month, billed yearly. Nothing is published without your approval</dt>
              <dd>${Math.round((starter.annual ?? 0) / 12)}</dd>
            </div>
          </dl>
        </section>

        <section className="sl-sec" aria-labelledby="sl-ideas">
          <header className="sl-head">
            <h2 id="sl-ideas">What to post for {i.one}</h2>
            <p>{i.show}.</p>
          </header>
          <ol className="sl-ideas">
            {i.angles.map((a, n) => (
              <li key={a} className="sl-card">
                <span>{n + 1}</span>
                <h3>{a}</h3>
              </li>
            ))}
          </ol>
        </section>

        <section className="sl-sec sl-two" aria-label={`What customers of ${name} want`}>
          <div className="sl-card">
            <h2>What your customers want</h2>
            <p>{i.wants}.</p>
          </div>
          <div className="sl-card">
            <h2>What holds them back</h2>
            <p>{i.doubts}.</p>
          </div>
        </section>

        <section className="sl-sec" aria-labelledby="sl-proof">
          <header className="sl-head">
            <h2 id="sl-proof">Proof that works, and what to skip</h2>
            <p>People trust what they can check. Show these, and leave the stock pictures out.</p>
          </header>
          <div className="sl-two">
            <ul className="sl-card sl-list">
              {i.proof.map((p) => (
                <li key={p}>
                  <Check size={17} aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <ul className="sl-card sl-list is-no">
              {i.cliches.map((c) => (
                <li key={c}>
                  <X size={17} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="sl-sec" aria-labelledby="sl-formats">
          <header className="sl-head">
            <h2 id="sl-formats">Carousel and video ideas</h2>
          </header>
          <div className="sl-formats">
            {i.carousels.map((c, n) => (
              <article key={c} className="sl-card">
                <h3>Carousel {n + 1}</h3>
                <ol className="sl-flow">
                  {c.split("->").map((s) => (
                    <li key={s}>{s.trim()}</li>
                  ))}
                </ol>
              </article>
            ))}
            <article className="sl-card">
              <h3>Short video</h3>
              <ol className="sl-flow">
                {i.videoArc.split("->").map((s) => (
                  <li key={s}>{s.trim()}</li>
                ))}
              </ol>
            </article>
          </div>
        </section>

        <section className="sl-sec" aria-labelledby="sl-dates">
          <div className="sl-answer">
            <img
              src="/Home/mox-tile/calendar.webp"
              alt="The Mellox mascot holding a content calendar"
              width={220}
              height={220}
              loading="lazy"
            />
            <div>
              <h2 id="sl-dates">Dates worth planning for</h2>
              <ul className="sl-chips">
                {i.moments.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              {i.regulated && (
                <p className="sl-note">
                  <strong>Advertising rules to know:</strong> {i.regulated}. Check the rules where
                  you trade.
                </p>
              )}
            </div>
          </div>
        </section>

        {Object.keys(i.markets).length > 0 && (
          <section className="sl-sec" aria-labelledby="sl-where">
            <header className="sl-head">
              <h2 id="sl-where">Where you sell changes what works</h2>
              <p>The same business is judged differently from one market to the next.</p>
            </header>
            <ul className="sl-regions">
              {Object.entries(i.markets).map(([region, note]) => (
                <li key={region} className="sl-card">
                  <h3>{REGION_NAMES[region]}</h3>
                  {note.show && (
                    <p>
                      <strong>Show:</strong> {note.show}
                    </p>
                  )}
                  {note.proof && (
                    <p>
                      <strong>Proof:</strong> {note.proof}
                    </p>
                  )}
                  {note.offer && (
                    <p>
                      <strong>Offers:</strong> {note.offer}
                    </p>
                  )}
                  {note.avoid && (
                    <p>
                      <strong>Avoid:</strong> {note.avoid}
                    </p>
                  )}
                  <p>
                    {MARKETS.filter((m) => m.region === region).map((m, n) => (
                      <span key={m.slug}>
                        {n > 0 && ", "}
                        <Link href={marketPath(m.slug)}>{m.name}</Link>
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {local.length > 0 && (
          <section className="sl-sec" aria-labelledby="sl-local">
            <header className="sl-head">
              <h2 id="sl-local">Local ideas for {name}</h2>
            </header>
            <ul className="sl-grid is-wide">
              {local.map(({ place, idea }) => (
                <li key={place.slug} className="sl-card">
                  <h3>
                    <Link href={placePath(place.slug)}>{place.name}</Link>
                  </h3>
                  <p>{idea}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sl-sec" aria-labelledby="sl-how">
          <header className="sl-head">
            <h2 id="sl-how">How Mellox does it</h2>
          </header>
          <ol className="sl-steps">
            {HOW_STEPS.map((s) => (
              <li key={s.title} className="sl-card">
                <img src={s.art} alt="" width={150} height={150} loading="lazy" />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="sl-sec" aria-labelledby="sl-faq">
          <header className="sl-head">
            <h2 id="sl-faq">Questions {name} ask</h2>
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

        <nav className="sl-sec" aria-labelledby="sl-more">
          <header className="sl-head">
            <h2 id="sl-more">Also for</h2>
          </header>
          <ul className="sl-links">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={solutionPath(r.slug)}>
                  {r.name}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/solutions" className="is-all">
                All business types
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
