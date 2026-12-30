import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCard from "@/marketing/components/blog/BlogCard";
import BlogCover from "@/marketing/components/blog/BlogCover";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { formatDate, getPost, getPosts, getSlugs } from "@/marketing/lib/blog";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/blog/blog.css";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mellox.ai";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getPost(slug);
  if (!found) return {};
  const { post } = found;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      authors: post.author ? [post.author] : undefined,
      tags: post.tags,
      images: post.cover ? [{ url: post.cover, alt: post.coverAlt ?? post.title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const found = await getPost(slug);
  if (!found) notFound();
  const { post, Content } = found;

  const related = (await getPosts())
    .filter((p) => p.slug !== slug)
    .sort((a, b) => {
      const shared = (p: typeof a) =>
        (p.tags ?? []).filter((t) => (post.tags ?? []).includes(t)).length;
      return shared(b) - shared(a) || b.date.localeCompare(a.date);
    })
    .slice(0, 2)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      description: p.description,
      dateLabel: formatDate(p.date),
      minutes: p.minutes,
      tags: p.tags,
      author: p.author,
      cover: p.cover,
      coverAlt: p.coverAlt,
    }));

  const url = `${SITE}/blog/${slug}`;
  const share = (base: string) => `${base}${encodeURIComponent(url)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: "en",
    ...(post.tags?.length ? { keywords: post.tags.join(", "), articleSection: post.tags[0] } : {}),
    ...(post.minutes ? { timeRequired: `PT${post.minutes}M` } : {}),
    author: post.author
      ? { "@type": "Person", name: post.author }
      : { "@type": "Organization", name: "Mellox Team", "@id": `${SITE}/#organization` },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "Mellox AI",
      logo: { "@type": "ImageObject", url: `${SITE}/icon-512.png` },
    },
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    ...(post.cover
      ? { image: post.cover.startsWith("http") ? post.cover : `${SITE}${post.cover}` }
      : {}),
  };

  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <script
        type="application/ld+json"
        // Our own JSON-LD, with "<" escaped so it cannot close the script tag.
        // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PricingReveal />

      <PageHero
        pill={post.tags?.[0] ?? "Blog"}
        title={post.title}
        lede={post.description}
        lead={
          <Link href="/blog" className="bl-back mb-5">
            <ArrowLeft size={18} aria-hidden="true" />
            All articles
          </Link>
        }
      >
        <div className="bl-byline">
          <span className="bl-avatar" aria-hidden="true">
            {(post.author ?? "M").charAt(0)}
          </span>
          <span>
            <b>{post.author ?? "Mellox Team"}</b>
            {post.authorRole && <i>{post.authorRole}</i>}
          </span>
          <span className="bl-dot" aria-hidden="true" />
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span className="bl-dot" aria-hidden="true" />
          <span>{post.minutes} min read</span>
        </div>
      </PageHero>

      <main id="main-content" tabIndex={-1}>
        {post.cover && (
          <div className="px-inner bl-cover-wrap">
            <div className="bl-cover-hero" data-reveal>
              <BlogCover
                slug={slug}
                cover={post.cover}
                alt={post.coverAlt}
                sizes="(max-width: 1200px) 100vw, 1120px"
                priority
              />
            </div>
            {post.coverCredit && (
              <p className="bl-credit">
                Photo by{" "}
                <a
                  href={`${post.coverCredit.href}?utm_source=mellox&utm_medium=referral`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {post.coverCredit.name}
                </a>{" "}
                on{" "}
                <a
                  href="https://unsplash.com/?utm_source=mellox&utm_medium=referral"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Unsplash
                </a>
              </p>
            )}
          </div>
        )}

        <article className="bl-prose">
          <Content />
        </article>

        <div className="px-inner">
          <div className="bl-share" aria-label="Share this article">
            <span>Share</span>
            <a
              href={share("https://x.com/intent/tweet?url=")}
              target="_blank"
              rel="noopener noreferrer"
            >
              X
            </a>
            <a
              href={share("https://www.linkedin.com/sharing/share-offsite/?url=")}
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              href={share("https://www.facebook.com/sharer/sharer.php?u=")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
          </div>
        </div>

        {related.length > 0 && (
          <section className="px-section">
            <div className="px-inner">
              <p className="mx-label">
                <span className="pz-sec-pill">Keep reading</span>
              </p>
              <div className="bl-grid bl-grid-2" style={{ marginTop: 40 }}>
                {related.map((p) => (
                  <div key={p.slug} data-reveal>
                    <BlogCard post={p} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
