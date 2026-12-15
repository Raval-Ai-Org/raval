import Image from "next/image";
import Link from "next/link";
import { FOUNDERS, founderPath, type FounderNetwork } from "@/marketing/lib/about";
import "./founders.css";

/* The founders together in one card: a tab on top, then a grey panel split into two equal halves. */

const ICON: Record<FounderNetwork, { src: string; label: string }> = {
  linkedin: { src: "/llms/linkedin.svg", label: "LinkedIn" },
  x: { src: "/llms/x.svg", label: "X" },
  instagram: { src: "/llms/instagram.svg", label: "Instagram" },
  youtube: { src: "/llms/youtube.svg", label: "YouTube" },
  tiktok: { src: "/llms/tiktok.svg", label: "TikTok" },
  facebook: { src: "/llms/facebook.svg", label: "Facebook" },
  github: { src: "/logos/github.webp", label: "GitHub" },
};

function Bio({ text, profile }: { text: string; profile?: string }) {
  return (
    <p className="fd-bio">
      <span>{text}</span>
      {profile && (
        <>
          {" "}
          <Link href={profile}>Read more</Link>
        </>
      )}
    </p>
  );
}

export default function Founders() {
  return (
    <div className="fd-sec">
      <div className="fd" data-reveal>
        <h2 className="fd-tab" id="fc-title">
          Meet the founders
        </h2>
        <div className="fd-frame">
          <div className="fd-panel">
            {FOUNDERS.map((f, i) => (
              <article
                key={f.name}
                className="fd-person"
                style={{ ["--accent" as string]: f.accent }}
              >
                <header className="fd-head">
                  <div>
                    <span className="fd-idx">{i === 0 ? "Founder" : "Co-founder"}</span>
                    <h3>{f.name}</h3>
                    <p className="fd-role">{f.role}</p>
                  </div>
                  <span className="fd-photo">
                    <Image
                      src={f.photo}
                      alt={`${f.name}, ${f.role} of Mellox`}
                      width={400}
                      height={500}
                      sizes="(max-width: 800px) 40vw, 200px"
                    />
                  </span>
                </header>

                <Bio text={f.bio} profile={f.profile ? founderPath(f.profile.slug) : undefined} />

                <ul className="fd-awards">
                  {f.recognition.map((a) => (
                    <li key={a.title}>
                      <b>{a.title}</b>
                      <span>{a.note}</span>
                    </li>
                  ))}
                </ul>

                {f.socials.length > 0 && (
                  <ul className="fd-social" aria-label={`${f.name} on the web`}>
                    {f.socials.map((x) => {
                      const label = `${f.name} on ${ICON[x.network].label}`;
                      return (
                        <li key={x.network}>
                          <a
                            href={x.href}
                            target="_blank"
                            rel="noopener noreferrer me"
                            aria-label={label}
                            title={label}
                          >
                            <img
                              loading="lazy"
                              decoding="async"
                              src={ICON[x.network].src}
                              alt=""
                              width={18}
                              height={18}
                            />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            ))}
          </div>
          <img
            className="fd-hill"
            src="/Home/dandelions.webp"
            alt=""
            width={897}
            height={355}
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
