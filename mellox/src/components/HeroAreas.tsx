import { PILLARS } from "@/lib/platform";
import "./hero-clean.css";

/* A row of chips under the hero: what Mellox does for a brand (its areas) and where it works (the networks).
   Areas come from lib/platform.tsx, so the icons and colours match the rest of the site. */

const AREAS = ["brain", "studio", "campaigns", "autopilot", "visibility", "analytics"]
  .map((id) => PILLARS.find((p) => p.id === id))
  .filter((p): p is (typeof PILLARS)[number] => Boolean(p));

const NETWORKS: { name: string; logo: string }[] = [
  { name: "Instagram", logo: "instagram" },
  { name: "LinkedIn", logo: "linkedin" },
  { name: "TikTok", logo: "tiktok" },
  { name: "YouTube", logo: "youtube" },
  { name: "X", logo: "x" },
  { name: "Reddit", logo: "reddit" },
];

const SHORT: Record<string, string> = { brain: "Brand Brain", visibility: "AI Visibility" };

export default function HeroAreas() {
  return (
    <div className="hero-areas">
      <p className="hero-areas-label">What Mellox does for your brand</p>
      <ul className="hero-chips">
        {AREAS.map((p) => {
          const Icon = p.icon;
          return (
            <li key={p.id} className="hero-chip" style={{ ["--pc" as string]: p.color }}>
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              {SHORT[p.id] ?? p.title}
            </li>
          );
        })}
        {NETWORKS.map((n) => (
          <li key={n.name} className="hero-chip">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/llms/${n.logo}.svg`} alt="" width={17} height={17} />
            {n.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
