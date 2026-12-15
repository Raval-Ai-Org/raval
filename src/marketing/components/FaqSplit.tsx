"use client";

import { Check, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { HOME_FAQS } from "@/marketing/lib/faqs";
import type { Faq } from "@/marketing/lib/faqs";
import "./faq-split.css";

/** Questions and answers in two columns: the heading and a "still have questions" card on the left, the accordion on the right. */
export default function FaqSplit({
  items: ITEMS = HOME_FAQS,
  blurb = "Find quick answers to common questions about Mellox, how it works and how pricing runs.",
}: { items?: Faq[]; blurb?: string } = {}) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="fq-title" className="fq relative z-[1]">
      <div className="fq-inner">
        <div className="fq-side">
          <h2 id="fq-title">Frequently asked questions</h2>
          <p>{blurb}</p>

          <div className="fq-card">
            <div className="fq-faces" aria-hidden="true">
              <img loading="lazy" decoding="async" src="/Home/avatar-1.webp" alt="" width={40} height={40} />
              <img loading="lazy" decoding="async" src="/Home/avatar-2.webp" alt="" width={40} height={40} />
              <img loading="lazy" decoding="async" src="/Home/avatar-3.webp" alt="" width={40} height={40} />
              <span>+</span>
              <b>You</b>
            </div>
            <h3>Still have questions?</h3>
            <p>Reach out, and our team will guide you.</p>
            <ul className="fq-points">
              {[
                "Talk to a real person, not a bot",
                "A walkthrough built around your brand",
                "Help connecting your channels",
              ].map((t) => (
                <li key={t}>
                  <i aria-hidden="true">
                    <Check size={12} strokeWidth={3} />
                  </i>
                  {t}
                </li>
              ))}
            </ul>
            <Link href="/contact" className="fq-cta">
              Talk to our team
              <i aria-hidden="true">→</i>
            </Link>
          </div>
        </div>

        <div className="fq-list">
          {ITEMS.map((f, i) => {
            const isOpen = open === i;
            const id = `${base}-${i}`;
            return (
              <div key={f.q} className={`fq-item${isOpen ? " is-open" : ""}`}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span>{f.q}</span>
                    <i aria-hidden="true">
                      {isOpen ? (
                        <Minus size={16} strokeWidth={2} />
                      ) : (
                        <Plus size={16} strokeWidth={2} />
                      )}
                    </i>
                  </button>
                </h3>
                <div id={id} role="region" className="fq-panel">
                  <div>
                    <p>{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
