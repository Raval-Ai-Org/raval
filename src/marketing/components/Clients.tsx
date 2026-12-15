import Image from "next/image";
import ContentMeter from "./ContentMeter";
import "./clients.css";

// the brands we have worked with; greyscale versions live in /public/Clients/grey (generated from the originals)
const LOGOS: { src: string; alt: string; w: number; h: number }[] = [
  { src: "/Clients/nastp.webp", alt: "NASTP", w: 240, h: 240 },
  { src: "/Clients/nastp-delta.webp", alt: "NASTP Delta", w: 240, h: 240 },
  { src: "/Clients/niit.webp", alt: "NIIT", w: 240, h: 240 },
  { src: "/Clients/grey/44-1-150x150.webp", alt: "Client logo", w: 200, h: 200 },
  { src: "/Clients/grey/cinqo.webp", alt: "Cinqo", w: 202, h: 200 },
  { src: "/Clients/grey/logo1.svg", alt: "Client logo", w: 400, h: 400 },
  { src: "/Clients/snap-color.webp", alt: "Snapchat", w: 200, h: 200 },
  { src: "/Clients/grey/soul.webp", alt: "Client logo", w: 118, h: 200 },
  { src: "/Clients/grey/channels4_profile.webp", alt: "Client logo", w: 200, h: 200 },
  { src: "/Clients/grey/whale-ink.webp", alt: "Whale Ink", w: 212, h: 200 },
  { src: "/Clients/grey/rado-logo.webp", alt: "Rado", w: 200, h: 200 },
  { src: "/Clients/grey/logo.webp", alt: "Client logo", w: 203, h: 200 },
];

/** One run of logos. `hidden` copies exist only to make the loop seamless, so assistive tech skips them. */
function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="cl-row" aria-hidden={hidden || undefined}>
      {LOGOS.map((l) => (
        <li key={l.src} className="cl-cell">
          <Image src={l.src} alt={hidden ? "" : l.alt} width={l.w} height={l.h} loading="lazy" decoding="async" unoptimized={l.src.endsWith(".svg")} />
        </li>
      ))}
    </ul>
  );
}

/** A slow strip of client logos, fading out at both edges, with the running count of content beside it. */
export default function Clients({ light = false }: { light?: boolean }) {
  return (
    <section aria-label="Trusted by" className={`cl relative z-20${light ? " is-light" : ""}`}>
      <div className="cl-inner">
        <div className="cl-marquee">
          {/* two copies side by side, shifted by exactly half, so it never jumps */}
          <div className="cl-track">
            <Row />
            <Row hidden />
          </div>
        </div>
        <ContentMeter />
      </div>
    </section>
  );
}
