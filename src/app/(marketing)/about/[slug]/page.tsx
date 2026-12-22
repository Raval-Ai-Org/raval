import type { Metadata } from "next";
import { ArrowRight, Award } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { NETWORKS } from "@/marketing/components/about/networks";
import Footer from "@/marketing/components/Footer";
import GlassFilter from "@/marketing/components/GlassFilter";
import JsonLd from "@/marketing/components/JsonLd";
import Navbar from "@/marketing/components/Navbar";
import { FOUNDERS, founderPath } from "@/marketing/lib/about";
import { founderId, founderPersonLd, founderUrl } from "@/marketing/lib/founder-ld";
import { SITE_NAME, SITE_URL, faqJsonLd } from "@/marketing/lib/seo";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/pricing/pricing-zen.css";
import "@/marketing/components/about/founder-profile.css";

// /about/<slug>: one page per founder who has a profile. It exists so that a search for the person's name, in any of
// the forms people type, and an AI assistant asked "who is …?" both find one clear, first-party answer:
// the name in the title, the heading and the first sentence, every other form of the name stated in plain words,
// visible questions and answers, and structured data (ProfilePage + Person + FAQPage) that says the same things.

type Props = { params: Promise<{ slug: string }> };

const WITH_PROFILE = FOUNDERS.filter((f) => f.profile);
const bySlug = (slug: string) => WITH_PROFILE.find((f) => f.profile?.slug === slug);

export function generateStaticParams() {
  return WITH_PROFILE.map((f) => ({ slug: f.profile!.slug }));
}

export const dynamicParams = false;

/** A search result shows about 160 characters: the summary, cut at a word. */
const short = (text: string) =>
  text.length <= 160 ? text : `${text.slice(0, 157).replace(/\s+\S*$/, "")}...`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = bySlug(slug);
  if (!f?.profile) return {};
  const p = f.profile;
  const title = `${f.name}: ${f.role} of ${SITE_NAME}`;
  const [firstName, ...rest] = f.name.split(" ");
  return {
    title: { absolute: title },
    description: short(p.summary),
    keywords: [
      f.name,
      ...p.alsoKnownAs,
      `${f.name} ${SITE_NAME}`,
      `${SITE_NAME} founder`,
      `${SITE_NAME} CEO`,
    ],
    authors: [{ name: f.name, url: founderUrl(f) }],
    alternates: { canonical: founderPath(p.slug) },
    openGraph: {
      type: "profile",
      url: founderUrl(f),
      siteName: SITE_NAME,
      title,
      description: short(p.summary),
      firstName,
      lastName: rest.at(-1),
      images: [
        { url: f.photo, width: 800, height: 1000, alt: `${f.name}, ${f.role} of ${SITE_NAME}` },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: short(p.summary),
      images: [f.photo],
    },
  };
}

export default async function FounderProfilePage({ params }: Props) {
  const { slug } = await params;
  const f = bySlug(slug);
  if (!f?.profile) notFound();
  const p = f.profile;
  const url = founderUrl(f);

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${url}#profile`,
        url,
        name: `${f.name}: ${f.role} of ${SITE_NAME}`,
        description: p.summary,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": founderId(f) },
        mainEntity: { "@id": founderId(f) },
      },
      founderPersonLd(f),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
          { "@type": "ListItem", position: 3, name: f.name, item: url },
        ],
      },
    ],
  };

  const others = FOUNDERS.filter((o) => o !== f);
  const firstName = f.name === "Muhammad Umar Riaz" ? "Umar" : f.name.split(" ")[0];

  return (
    <div
      className="px fp relative flex min-h-screen flex-col overflow-x-clip"
      style={{ "--accent": f.accent } as CSSProperties}
    >
      <JsonLd data={graph} />
      <JsonLd data={faqJsonLd(p.faqs)} />

      <header className="relative z-50">
        <GlassFilter />
        <Navbar />
      </header>

      <main id="main-content" tabIndex={-1}>
        {/* the same sky as the rest of the site: who this is, at a glance */}
        <section className="pz-sky fp-sky" aria-labelledby="fp-name">
          <div className="pz-clouds" aria-hidden="true" />
          <nav aria-label="Breadcrumb" className="fp-crumbs">
            <Link href="/">{SITE_NAME}</Link>
            <span aria-hidden="true">/</span>
            <Link href="/about">About</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{f.name}</span>
          </nav>

          <div className="fp-top">
            <div className="fp-photo">
              <Image
                src={f.photo}
                alt={`${f.name}, ${f.role} of ${SITE_NAME}`}
                width={800}
                height={1000}
                sizes="(max-width: 860px) 70vw, 380px"
                priority
              />
            </div>

            <div className="fp-intro">
              <p className="fp-role">
                {f.role}, {SITE_NAME}
              </p>
              <h1 id="fp-name">{f.name}</h1>
              <p className="fp-aka">
                {p.fullName !== f.name && <>Full name {p.fullName}. </>}
                Also known as {p.alsoKnownAs.filter((n) => n !== p.fullName).join(" and ")}.
                {p.country && <> Based in {p.country}.</>}
              </p>
              <p className="fp-summary">{p.summary}</p>
              <ul className="fp-socials" aria-label={`${f.name} on social media`}>
                {f.socials.map((s) => (
                  <li key={s.network}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      aria-label={`${f.name} on ${NETWORKS[s.network].label} (opens in a new tab)`}
                      title={NETWORKS[s.network].label}
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={NETWORKS[s.network].path} />
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div className="fp-cards">
          {p.quote && (
            <figure className="fp-quote">
              <blockquote>
                <p>{p.quote}</p>
              </blockquote>
              <figcaption>
                <Image src={f.photo} alt="" width={96} height={96} />
                <span>
                  <b>{f.name}</b>
                  {f.role}
                </span>
              </figcaption>
            </figure>
          )}

          <section className="fp-card is-wide" aria-labelledby="fp-about">
            <h2 id="fp-about">About {f.name}</h2>
            <div className="fp-prose">
              {p.story.map((para) => (
                <p key={para.slice(0, 32)}>{para}</p>
              ))}
            </div>
          </section>

          <section className="fp-card is-wide is-mint" aria-labelledby="fp-vision">
            <h2 id="fp-vision">Building {SITE_NAME}</h2>
            <div className="fp-prose">
              {p.vision && <p>{p.vision}</p>}
              <p>
                {f.name} is {f.role} of {SITE_NAME}, alongside{" "}
                {others.map((o) =>
                  o.profile ? (
                    <Link key={o.name} href={founderPath(o.profile.slug)}>
                      {o.name}
                    </Link>
                  ) : (
                    o.name
                  ),
                )}{" "}
                ({others.map((o) => o.role).join(", ")}).
              </p>
              <p>
                <Link href="/about">Read about {SITE_NAME}</Link> or{" "}
                <Link href="/">see what it does</Link>.
              </p>
            </div>
          </section>

          {f.recognition.length > 0 && (
            <section className="fp-card is-wide" aria-labelledby="fp-recognition">
              <h2 id="fp-recognition">Awards and recognition</h2>
              <ul className="fp-awards">
                {f.recognition.map((r) => (
                  <li key={r.title}>
                    <Award size={20} aria-hidden="true" />
                    <strong>{r.title}</strong>
                    <span>{r.note}</span>
                    {r.href && (
                      <a href={r.href} target="_blank" rel="noopener noreferrer">
                        See the listing
                        <span className="sr-only"> for {r.title} (opens in a new tab)</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="fp-card" aria-labelledby="fp-expertise">
            <h2 id="fp-expertise">Areas of expertise</h2>
            <ul className="fp-tags">
              {p.expertise.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>

          <section className="fp-card" aria-labelledby="fp-links">
            <h2 id="fp-links">Official accounts</h2>
            <ul className="fp-list">
              {f.socials.map((s) => (
                <li key={s.network}>
                  <a href={s.href} target="_blank" rel="me noopener noreferrer">
                    <i aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d={NETWORKS[s.network].path} />
                      </svg>
                    </i>
                    <strong>{NETWORKS[s.network].label}</strong>
                    <span>{s.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          {/* Questions and answers are shown in full, not folded away: this is the text people and AI assistants look for. */}
          <section className="fp-card is-wide" aria-labelledby="fp-faq">
            <h2 id="fp-faq">Questions about {f.name}</h2>
            <dl className="fp-faq">
              {p.faqs.map((q) => (
                <div key={q.q}>
                  <dt>{q.q}</dt>
                  <dd>{q.a}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* the other founder, one press away */}
          {others.map(
            (o) =>
              o.profile && (
                <Link key={o.name} href={founderPath(o.profile.slug)} className="fp-next">
                  <Image src={o.photo} alt="" width={160} height={160} />
                  <span>
                    <small>{firstName} builds Mellox with</small>
                    <b>{o.name}</b>
                    <em>{o.role}</em>
                  </span>
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              ),
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
