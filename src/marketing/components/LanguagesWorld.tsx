"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { prefersReducedMotion } from "@/marketing/lib/motion";
import { SAMPLE_POSTS, SITE_LANGUAGES, type SiteLanguage } from "@/marketing/lib/languages";
import { FLAG_CODES, FLAG_COLS, FLAG_ROWS } from "./global/flag-sprite";
import "./languages-world.css";

const BY_CODE = new Map(SITE_LANGUAGES.map((l) => [l.code, l]));
const ROWS = 5;
/** Each row gets every fifth language, so neighbours on screen are far apart on the list. */
const ROW_LANGS = Array.from({ length: ROWS }, (_, r) =>
  SITE_LANGUAGES.filter((_, i) => i % ROWS === r),
);
const STEP_MS = 3400;

/** One round flag, cut from a single small picture of all of them (scripts/build-marketing-art.mjs). */
function Flag({ country, className = "lg-flag" }: { country: string; className?: string }) {
  const i = (FLAG_CODES as readonly string[]).indexOf(country);
  const x = ((i % FLAG_COLS) / (FLAG_COLS - 1)) * 100;
  const y = (Math.floor(i / FLAG_COLS) / (FLAG_ROWS - 1)) * 100;
  return (
    <span
      className={className}
      aria-hidden="true"
      style={i < 0 ? undefined : { backgroundPosition: `${x.toFixed(2)}% ${y.toFixed(2)}%` }}
    />
  );
}

// memo: only the two pills that change are drawn again when the post moves to the next language
const Pill = memo(function Pill({ lang, on }: { lang: SiteLanguage; on: boolean }) {
  return (
    <span className={on ? "lg-pill is-on" : "lg-pill"}>
      <Flag country={lang.country} />
      <b>{lang.native}</b>
      {lang.native !== lang.label && <small>{lang.label}</small>}
    </span>
  );
});

/** The caption appears word by word (character by character where a language writes without spaces). */
function Caption({ text, rtl }: { text: string; rtl?: boolean }) {
  const parts = /\s/.test(text) ? text.split(/(\s+)/) : Array.from(text);
  let n = 0;
  return (
    <p className="lg-caption" dir={rtl ? "rtl" : "ltr"}>
      {parts.map((p, i) =>
        /^\s+$/.test(p) ? (
          p
        ) : (
          <span
            key={i}
            style={{ animationDelay: `${Math.min(n++ * (p.length > 1 ? 55 : 28), 1100)}ms` }}
          >
            {p}
          </span>
        ),
      )}
    </p>
  );
}

/**
 * "Mox speaks your customers' language": every language Mox writes in flows past as a flag, behind one post that
 * rewrites itself in a new language every few seconds. Decoration around real facts (the app's language list).
 */
export default function LanguagesWorld() {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [live, setLive] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    setStill(prefersReducedMotion());
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), {
      rootMargin: "700px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!live || still) return;
    const t = setInterval(() => setStep((s) => (s + 1) % SAMPLE_POSTS.length), STEP_MS);
    return () => clearInterval(t);
  }, [live, still]);

  const post = SAMPLE_POSTS[step];
  const lang = BY_CODE.get(post.code)!;

  // the flags flow above and below the post, never behind it
  const rows = (from: number, to: number) => (
    <div className="lg-rows" aria-hidden="true">
      {ROW_LANGS.slice(from, to).map((row, i) => (
        <div
          key={from + i}
          className="lg-row"
          style={{ ["--t" as string]: `${23 + (from + i) * 3.5}s` }}
          data-dir={(from + i) % 2 ? "r" : "l"}
        >
          {[0, 1, 2].map((copy) =>
            row.map((l) => <Pill key={`${copy}-${l.code}`} lang={l} on={l.code === post.code} />),
          )}
        </div>
      ))}
    </div>
  );

  return (
    <section ref={ref} className={`lg${live ? " is-live" : ""}`} aria-labelledby="lg-title">
      <div className="lg-head">
        <span className="lg-eyebrow">
          <Languages size={15} aria-hidden="true" />
          {SITE_LANGUAGES.length} languages
        </span>
        <h2 id="lg-title">
          Every market, in its <em>own language.</em>
        </h2>
        <p>
          Wherever your customers are, pick the language they read and Mellox writes every post,
          caption and ad in it: Arabic and Urdu, Japanese, Korean, Hindi, Spanish and many more.
        </p>
      </div>

      <div className="lg-stage">
        <div className="lg-world" aria-hidden="true" />
        {rows(0, 2)}

        <div className="lg-glow" aria-hidden="true" />

        <article className="lg-card" aria-live="polite">
          <header>
            <img
              loading="lazy"
              decoding="async"
              src="/brand/mox/shades-avatar.webp"
              alt=""
              width={40}
              height={40}
            />
            <div>
              <b>Your brand</b>
              <span>Written by Mellox</span>
            </div>
            <span className="lg-chip" key={post.code}>
              <Flag country={lang.country} className="lg-flag is-sm" />
              {lang.label}
            </span>
          </header>
          <Caption key={post.code} text={post.text} rtl={post.rtl} />
        </article>

        {rows(2, ROWS)}
      </div>

      <ul className="lg-sr">
        {SITE_LANGUAGES.map((l) => (
          <li key={l.code}>{l.label}</li>
        ))}
      </ul>
    </section>
  );
}
