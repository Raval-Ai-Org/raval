import type { ReactNode } from "react";
import GlassFilter from "@/components/GlassFilter";
import Navbar from "@/components/Navbar";
import "@/components/pricing/pricing.css";
import "@/components/pricing/pricing-zen.css";
import "./page.css";

/** Landscapes in /public/Home. "cut" ones have a transparent sky of their own and sit straight on the hero's. */
const SCENES = {
  agency: "agency-hills.webp",
  brains: "brains-hills.webp",
  path: "path-meadow.webp",
  blooms: "testi-meadow.webp",
  sunset: "command-sunset.webp",
  soft: "hills-sky-clean.webp",
  valley: "integrations-hills.webp",
  cut: "hills-cut.webp",
} as const;

export type Scene = keyof typeof SCENES;

/**
 * The top of every inner page, in the home page's style: navbar, sky, a glossy badge, a big title, one line, then a landscape
 * that fades into the white page. `children` (buttons, chips, search) sit under the lede; `lead` sits above the badge.
 * Pages without a `scene` (legal) get the sky alone, so they stay quiet to read.
 */
export default function PageHero({
  icon,
  pill,
  title,
  lede,
  scene,
  lead,
  children,
}: {
  icon?: ReactNode;
  pill: string;
  title: ReactNode;
  lede?: ReactNode;
  scene?: Scene;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <header className="relative z-50">
        <GlassFilter />
        <Navbar />
      </header>
      <section className={`pz-sky ph${scene ? " ph-scenic" : ""}`}>
        <div className="pz-clouds" aria-hidden="true" />
        <div className="pz-head">
          {lead}
          <p className="pz-pill ph-pill">
            {icon}
            {pill}
          </p>
          <h1>{title}</h1>
          {lede && <p className="pz-lede">{lede}</p>}
          {children}
        </div>
        {scene && (
          <div className={`ph-scene ph-${scene}`} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" decoding="async" src={`/Home/${SCENES[scene]}`} alt="" fetchPriority="high" />
          </div>
        )}
      </section>
    </>
  );
}
