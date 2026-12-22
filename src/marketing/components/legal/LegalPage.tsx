import PageHero from "@/marketing/components/page/PageHero";
import type { ReactNode } from "react";
import Footer from "@/marketing/components/Footer";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import Rich from "./Rich";
import type { TermsSection } from "@/marketing/lib/terms";
import "@/marketing/components/pricing/pricing.css";
import "./legal.css";

/** Shared layout for legal documents: sky hero, sticky contents list, numbered sections. */
export default function LegalPage({
  icon,
  pill,
  title,
  updated,
  intro,
  sections,
}: {
  icon: ReactNode;
  pill: string;
  title: string;
  updated: string;
  intro: ReactNode;
  sections: TermsSection[];
}) {
  return (
    <div className="px mx relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      <PageHero icon={icon} pill={pill} title={title} lede={`Last updated ${updated}.`} />


      <main id="main-content" tabIndex={-1}>
        <section className="px-section">
          <div className="px-inner lg-wrap">
            <aside className="lg-toc" data-lenis-prevent aria-label="On this page">
              <p>On this page</p>
              <ol>
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>

            <article className="px-card lg-doc">
              <div className="lg-intro">{intro}</div>
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} className="lg-sec">
                  <h2>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {s.title}
                  </h2>
                  {s.paras?.map((p) => (
                    <p key={p}>
                      <Rich text={p} />
                    </p>
                  ))}
                  {s.list && (
                    <ul>
                      {s.list.map((l) => (
                        <li key={l}>
                          <Rich text={l} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.after && (
                    <p>
                      <Rich text={s.after} />
                    </p>
                  )}
                  {s.blocks?.map((b, j) => {
                    if ("h" in b) return <h3 key={j}>{b.h}</h3>;
                    if ("p" in b)
                      return (
                        <p key={j}>
                          <Rich text={b.p} />
                        </p>
                      );
                    const items = "ul" in b ? b.ul : b.ol;
                    const List = "ul" in b ? "ul" : "ol";
                    return (
                      <List key={j}>
                        {items.map((l, k) => (
                          <li key={k}>
                            <Rich text={l} />
                          </li>
                        ))}
                      </List>
                    );
                  })}
                </section>
              ))}
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
