import Image from "next/image";
import "./clients.css";

// Greyscale versions live in /public/Clients/grey (generated from the originals).
const logos: { src: string; alt: string; w: number; h: number; height: number; color?: boolean }[] =
  [
    { src: "/Clients/nastp.webp", alt: "NASTP", w: 240, h: 240, height: 46, color: true },
    {
      src: "/Clients/nastp-delta.webp",
      alt: "NASTP Delta",
      w: 240,
      h: 240,
      height: 46,
      color: true,
    },
    { src: "/Clients/niit.webp", alt: "NIIT", w: 240, h: 240, height: 46, color: true },
    { src: "/Clients/grey/44-1-150x150.webp", alt: "Client logo", w: 200, h: 200, height: 46 },
    { src: "/Clients/grey/cinqo.webp", alt: "Cinqo", w: 202, h: 200, height: 48 },
    { src: "/Clients/grey/logo1.svg", alt: "Client logo", w: 400, h: 400, height: 54 },
    { src: "/Clients/snap-color.webp", alt: "Snapchat", w: 200, h: 200, height: 42, color: true },
    { src: "/Clients/grey/soul.webp", alt: "Client logo", w: 118, h: 200, height: 54 },
    { src: "/Clients/grey/channels4_profile.webp", alt: "Client logo", w: 200, h: 200, height: 44 },
    { src: "/Clients/grey/whale-ink.webp", alt: "Whale Ink", w: 212, h: 200, height: 48 },
    { src: "/Clients/grey/rado-logo.webp", alt: "Rado", w: 200, h: 200, height: 46 },
    { src: "/Clients/grey/logo.webp", alt: "Client logo", w: 203, h: 200, height: 44 },
  ];

type Logo = (typeof logos)[number];

/** One list of ruled cells. `hidden` copies exist only to make the loop seamless, so assistive tech skips them. */
function Row({ items, hidden = false }: { items: Logo[]; hidden?: boolean }) {
  return (
    <ul className="cl-row" aria-hidden={hidden || undefined}>
      {items.map((l) => (
        <li key={l.src} className={`cl-cell${l.color ? " is-color" : ""}`}>
          <Image
            src={l.src}
            alt={hidden ? "" : l.alt}
            width={l.w}
            height={l.h}
            style={{ height: l.height, width: "auto" }}
            loading="eager"
            unoptimized={l.src.endsWith(".svg")}
          />
        </li>
      ))}
    </ul>
  );
}

/** A marquee of cells. Two copies side by side, shifted by exactly half, so it never jumps. */
function Marquee({ items }: { items: Logo[] }) {
  return (
    <div className="cl-marquee">
      <div className="cl-track">
        <Row items={items} />
        <Row items={items} hidden />
      </div>
    </div>
  );
}

/** "Trusted by": a pill label on a hairline, over one slow strip of logos that fades out at both edges, then a hairline. */
export default function Clients() {
  return (
    <section aria-label="Trusted by" className="cl relative z-20">
      <div className="cl-head">
        <p className="cl-label">Trusted by brands and growing teams</p>
      </div>
      <div className="cl-rows">
        <Marquee items={logos} />
      </div>
    </section>
  );
}
