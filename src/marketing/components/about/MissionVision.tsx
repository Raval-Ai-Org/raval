import { Target } from "lucide-react";
import Image from "next/image";
import "./mission-vision.css";

const ROWS = [
  {
    tag: "Our Mission",
    title: "Empowering brands through simplicity",
    text: "Our mission is to give every brand an AI marketing team: one that learns your voice, plans, creates and publishes for you, and works to get you recommended by the AI engines your buyers now ask.",
    img: "/about/mission-team.webp",
    alt: "Two teammates working together on a laptop",
  },
  {
    tag: "Our Vision",
    title: "To create a world where every brand is recommended",
    text: "We envision a web where buyers ask an AI and get honest answers, and where every brand, big or small, has the tools to show up in them. Our goal is to remove the ten-tool juggling act from everyday marketing.",
    img: "/about/vision-desk.webp",
    alt: "A desk with a laptop showing a marketing report",
  },
];

/** Mission and vision as two big alternating cards, each with a photo, on the soft grey home-page ground. */
export default function MissionVision() {
  return (
    <section id="mission-vision" className="mv" aria-labelledby="mv-title">
      <div className="mv-head" data-reveal>
        <span className="mv-pill">
          <Target size={15} strokeWidth={1.8} aria-hidden="true" />
          Mission &amp; Vision
        </span>
        <h2 id="mv-title">One team, pointed at one clear goal.</h2>
      </div>
      <div className="mv-rows">
        {ROWS.map((r, i) => (
          <article key={r.tag} className={`mv-row${i % 2 ? " is-flip" : ""}`} data-reveal>
            <div className="mv-copy">
              <span className="mv-tag">{r.tag}</span>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </div>
            <div className="mv-photo">
              <Image src={r.img} alt={r.alt} width={1146} height={1000} sizes="(max-width: 860px) 90vw, 560px" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
