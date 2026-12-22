import PageHero from "@/marketing/components/page/PageHero";
import type { Metadata } from "next";
import { History } from "lucide-react";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import { formatDate } from "@/marketing/lib/blog";
import { CHANGE_LABEL, RELEASES, type ChangeType } from "@/marketing/lib/changelog";
import "@/marketing/components/pricing/pricing.css";
import "@/marketing/components/changelog/changelog.css";
import CtaBand from "@/marketing/components/cta/CtaBand";

export const metadata: Metadata = {
  title: "Changelog: new features and product updates",
  description:
    "Everything new in Mellox AI: product updates, new features, improvements and fixes from the team, newest first.",
  alternates: { canonical: "/changelog" },
};

const ORDER: ChangeType[] = ["new", "improved", "fixed"];

export default function ChangelogPage() {
  const releases = [...RELEASES].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      <PageHero
        icon={<History aria-hidden="true" />}
        pill="Changelog"
        title="What's new in Mellox"
        lede="Product updates, improvements and fixes, newest first."
        scene="sunset"
      />

      <main id="main-content" tabIndex={-1}>
        <section className="px-section" style={{ paddingTop: 0 }}>
          <div className="px-inner">
            <ol className="cl-list">
              {releases.map((r) => {
                const groups = ORDER.map((type) => ({
                  type,
                  items: r.changes.filter((c) => c.type === type),
                })).filter((g) => g.items.length > 0);
                return (
                  <li key={r.date} id={r.date} className="cl-item" data-reveal>
                    <div className="cl-when">
                      <time dateTime={r.date}>{formatDate(r.date)}</time>
                      {r.version && <span>{r.version}</span>}
                    </div>

                    <article className="px-card cl-card">
                      <h2>{r.title}</h2>
                      {r.summary && <p className="cl-summary">{r.summary}</p>}
                      {r.image && (
                        <img
                          className="cl-image"
                          src={r.image}
                          alt={r.imageAlt ?? ""}
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      {groups.map((g) => (
                        <div key={g.type} className="cl-group">
                          <span className={`cl-badge cl-${g.type}`}>{CHANGE_LABEL[g.type]}</span>
                          <ul>
                            {g.items.map((c) => (
                              <li key={c.text}>{c.text}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <CtaBand
          title="Got an idea or found a bug?"
          text="We read every message and ship fixes and ideas often. Tell us what would make Mellox better."
          primary={{ label: "Contact us", href: "/contact" }}
        />
      </main>

      <Footer />
    </div>
  );
}
