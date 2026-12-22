import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/marketing/components/Footer";
import JsonLd from "@/marketing/components/JsonLd";
import PageHero from "@/marketing/components/page/PageHero";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { MOX_ANSWERS, MOX_DESCRIPTION } from "@/marketing/lib/mox";
import { SITE_URL } from "@/marketing/lib/seo";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/solutions/solutions.css";

export const metadata: Metadata = {
  title: "Meet Mox, the AI marketing guide by Mellox",
  description: MOX_DESCRIPTION,
  alternates: { canonical: "/mox" },
  openGraph: {
    title: "Meet Mox by Mellox",
    description: MOX_DESCRIPTION,
    images: ["/brand/mox/hero.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Meet Mox by Mellox",
    description: MOX_DESCRIPTION,
    images: ["/brand/mox/hero.webp"],
  },
};

// the drawings with a transparent background, so they sit on day and night pages alike
const MOODS = [
  ["wave", "Says hello"],
  ["magnifier", "Reads your website"],
  ["calendar", "Plans your week"],
  ["thinking", "Writes the posts"],
  ["thumbs", "Waits for your OK"],
  ["jump", "Celebrates a win"],
  ["relax", "Works while you rest"],
];

export default function MoxPage() {
  return (
    <div className="px mx ft sl relative flex min-h-screen flex-col overflow-x-clip">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              "@id": `${SITE_URL}/mox#webpage`,
              url: `${SITE_URL}/mox`,
              name: "Mox by Mellox",
              about: {
                "@type": "Thing",
                "@id": `${SITE_URL}/mox#mox`,
                name: "Mox",
                alternateName: ["Mox by Mellox", "Mellox Mox", "Mox, the Mellox mascot"],
                description: MOX_DESCRIPTION,
                image: `${SITE_URL}/brand/mox/hero.webp`,
                url: `${SITE_URL}/mox`,
              },
              publisher: { "@id": `${SITE_URL}/#organization` },
            },
            {
              "@type": "FAQPage",
              mainEntity: MOX_ANSWERS.map((f) => ({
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
        pill="Mox by Mellox"
        title="Meet Mox, your marketing teammate"
        lede={MOX_DESCRIPTION}
        scene="blooms"
      >
        <div className="ft-actions">
          <Link href="/signup" className="px-cta px-cta-lime">
            Work with Mox
          </Link>
          <Link href="/features" className="ft-ghost">
            What Mox can do
          </Link>
        </div>
      </PageHero>
      <main id="main-content" tabIndex={-1}>
        <section className="sl-sec" aria-labelledby="mox-who">
          <div className="sl-answer">
            <img
              src="/brand/mox/wave.webp"
              alt="Mox, the green-haired mascot of Mellox AI, waving"
              width={220}
              height={266}
            />
            <div>
              <h2 id="mox-who">{MOX_ANSWERS[0].q}</h2>
              <p>{MOX_ANSWERS[0].a}</p>
            </div>
          </div>
        </section>
        <section className="sl-sec" aria-labelledby="mox-moods">
          <header className="sl-head">
            <h2 id="mox-moods">A day with Mox</h2>
          </header>
          <div className="sl-moods">
            {MOODS.map(([art, caption]) => (
              <figure key={art} className="sl-card">
                <img
                  src={`/Home/mox-tile/${art}.webp`}
                  alt={`Mox: ${caption.toLowerCase()}`}
                  width={150}
                  height={150}
                  loading="lazy"
                />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <section className="sl-sec" aria-labelledby="mox-faq">
          <header className="sl-head">
            <h2 id="mox-faq">Questions about Mox</h2>
          </header>
          <div className="sl-faq">
            {MOX_ANSWERS.slice(1).map((f) => (
              <details key={f.q} className="sl-card">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
