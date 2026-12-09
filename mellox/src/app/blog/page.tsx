import PageHero from "@/components/page/PageHero";
import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import BlogList from "@/components/blog/BlogList";
import Footer from "@/components/Footer";
import PricingReveal from "@/components/pricing/PricingReveal";
import { formatDate, getPosts } from "@/lib/blog";
import "@/components/pricing/pricing.css";
import "@/components/blog/blog.css";

export const metadata: Metadata = {
  title: "Blog: AI search, GEO and social media guides",
  description: "Guides, product news and practical ideas on AI search, GEO, AEO and social media marketing from the Mellox AI team.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = (await getPosts()).map((p) => ({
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

  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      <PageHero
        icon={<Newspaper aria-hidden="true" />}
        pill="Blog"
        title="Ideas for the AI search era"
        lede="Guides, product news and practical tips for getting your brand recommended."
        scene="path"
      />


      <main>
        <h2 className="sr-only">Latest articles from Mellox</h2>
        <section className="px-section" style={{ paddingTop: 0 }}>
          <div className="px-inner">
            <BlogList posts={posts} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
