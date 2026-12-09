import { Globe } from "lucide-react";
import Image from "next/image";
import { FOUNDERS, type BioPart, type SocialKind } from "@/lib/about";
import "./founders.css";

/* The founders together in one card: a tab on top, then a grey panel split into two equal halves. */

const ICON: Record<Exclude<SocialKind, "web">, { src: string; label: string }> = {
  linkedin: { src: "/llms/linkedin.svg", label: "LinkedIn" },
  x: { src: "/llms/x.svg", label: "X" },
  instagram: { src: "/llms/instagram.svg", label: "Instagram" },
  youtube: { src: "/llms/youtube.svg", label: "YouTube" },
  tiktok: { src: "/llms/tiktok.svg", label: "TikTok" },
  facebook: { src: "/llms/facebook.svg", label: "Facebook" },
  github: { src: "/logos/github.webp", label: "GitHub" },
};

function Bio({ parts }: { parts: BioPart[] }) {
  return (
    <p className="fc-bio">
      {parts.map((p, i) =>
        typeof p === "string" ? (
          <span key={i}>{p}</span>
        ) : (
          <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">
            {p.text}
          </a>
        ),
      )}
    </p>
  );
}

export default function Founders() {
  return (
    <div className="fc-sec">
    <div className="fc" data-reveal>
      <h2 className="fc-tab" id="fc-title">
        Meet the founders
      </h2>
      <div className="fc-frame">
        <div className="fc-panel">
          {FOUNDERS.map((f, i) => (
            <article key={f.name} className="fc-person" style={{ ["--accent" as string]: f.accent }}>
              <header className="fc-head">
                <div>
                  <span className="fc-idx">{i === 0 ? "Founder" : "Co-founder"}</span>
                  <h3>{f.name}</h3>
                  <p className="fc-role">{f.role}</p>
                </div>
                <span className="fc-photo"><Image src={f.photo} alt={`${f.name}, ${f.role} of Mellox`} width={400} height={500} sizes="(max-width: 800px) 40vw, 200px" /></span>
              </header>

              <Bio parts={f.bio} />


              <ul className="fc-awards">
                {f.awards.map((a) => (
                  <li key={a.title}>
                    {a.claude && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img loading="lazy" decoding="async" src="/llms/claude.svg" alt="" width={16} height={16} />
                    )}
                    <b>{a.title}</b>
                    <span>{a.sub}</span>
                  </li>
                ))}
              </ul>

              {f.socials.some((x) => x.href) && (
                <ul className="fc-social" aria-label={`${f.name} on the web`}>
                  {f.socials
                    .filter((x) => x.href)
                    .map((x) => {
                      const label = x.kind === "web" ? `${new URL(x.href!).hostname.replace("www.", "")} website` : `${f.name} on ${ICON[x.kind].label}`;
                      return (
                        <li key={x.kind}>
                          <a href={x.href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                            {x.kind === "web" ? (
                              <Globe size={18} strokeWidth={1.8} aria-hidden="true" />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img loading="lazy" decoding="async" src={ICON[x.kind].src} alt="" width={18} height={18} />
                            )}
                          </a>
                        </li>
                      );
                    })}
                </ul>
              )}
            </article>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fc-hill" src="/Home/dandelions.webp" alt="" width={897} height={355} loading="lazy" />
      </div>
    </div>
    </div>
  );
}
