"use client";

import { useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import {
  BD,
  BR,
  CN,
  CZ,
  DE,
  DK,
  ES,
  FI,
  FR,
  GB,
  GR,
  HU,
  ID,
  IL,
  IN,
  IR,
  IT,
  JP,
  KE,
  KR,
  LK,
  MY,
  NL,
  NO,
  PH,
  PK,
  PL,
  RO,
  RU,
  SA,
  SE,
  TH,
  TR,
  TW,
  UA,
  VN,
  ZA,
} from "country-flag-icons/react/1x1";
import { prefersReducedMotion } from "@/marketing/lib/motion";
import { SAMPLE_POSTS, SITE_LANGUAGES, type SiteLanguage } from "@/marketing/lib/languages";
import { LAND, inPoly } from "./global/world";
import "./languages-world.css";

const FLAGS = {
  BD,
  BR,
  CN,
  CZ,
  DE,
  DK,
  ES,
  FI,
  FR,
  GB,
  GR,
  HU,
  ID,
  IL,
  IN,
  IR,
  IT,
  JP,
  KE,
  KR,
  LK,
  MY,
  NL,
  NO,
  PH,
  PK,
  PL,
  RO,
  RU,
  SA,
  SE,
  TH,
  TR,
  TW,
  UA,
  VN,
  ZA,
} as const;

const BY_CODE = new Map(SITE_LANGUAGES.map((l) => [l.code, l]));
const ROWS = 5;
/** Each row gets every fifth language, so neighbours on screen are far apart on the list. */
const ROW_LANGS = Array.from({ length: ROWS }, (_, r) =>
  SITE_LANGUAGES.filter((_, i) => i % ROWS === r),
);
const STEP_MS = 3400;

/** The dotted world behind the flags (same projection as the old world map: lon -170..180, lat 80..-52). */
const WORLD = (() => {
  let d = "";
  for (let y = 3.5; y < 430; y += 7)
    for (let x = 3.5; x < 1000; x += 7)
      if (LAND.some((poly) => inPoly(-170 + (x / 1000) * 350, 80 - (y / 430) * 132, poly)))
        d += `M${x} ${y}h0`;
  return d;
})();

function Flag({ country, className = "lg-flag" }: { country: string; className?: string }) {
  const F = FLAGS[country as keyof typeof FLAGS];
  return (
    <span className={className} aria-hidden="true">
      {F && <F preserveAspectRatio="xMidYMid slice" />}
    </span>
  );
}

function Pill({ lang, on }: { lang: SiteLanguage; on: boolean }) {
  return (
    <span className={on ? "lg-pill is-on" : "lg-pill"}>
      <Flag country={lang.country} />
      <b>{lang.native}</b>
      {lang.native !== lang.label && <small>{lang.label}</small>}
    </span>
  );
}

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
          style={{ ["--t" as string]: `${46 + (from + i) * 7}s` }}
          data-dir={(from + i) % 2 ? "r" : "l"}
        >
          {[0, 1, 2, 3].map((copy) =>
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
        <svg className="lg-world" viewBox="0 0 1000 430" aria-hidden="true">
          <path d={WORLD} />
        </svg>
        {rows(0, 2)}

        <div className="lg-glow" aria-hidden="true" />

        <article className="lg-card" aria-live="polite">
          <header>
            <img loading="lazy" decoding="async" src="/brand/mox/shades-avatar.webp" alt="" width={40} height={40} />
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
