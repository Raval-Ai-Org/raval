import { Star, Users } from "lucide-react";
import "./testimonials.css";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&crop=faces&w=120&h=120&q=80`;

// Sample content: placeholder people and quotes. Photos are from Unsplash.
const testimonials = [
  {
    quote:
      "Mellox learned our brand from a single link and has not sounded off-voice once. We went from scrambling for posts to a full month of on-brand content in an afternoon.",
    name: "Priya Nair",
    role: "Head of Growth, Altara Global",
    img: photo("1573496359142-b8d87734a5a2"),
  },
  {
    quote:
      "Two months in, ChatGPT and Perplexity started citing our guides. Mellox told us which fixes mattered and did the rest.",
    name: "Daniel Brooks",
    role: "Founder, Northline Studio",
    img: photo("1560250097-0b93528c311a"),
  },
  {
    quote:
      "The four brains actually argue with each other, and you can feel it in the drafts. Sharper, more specific to our customers, nothing generic slips through.",
    name: "Sofia Alvarez",
    role: "Marketing Director, Lumen & Co",
    img: photo("1494790108377-be9c29b29330"),
  },
  {
    quote:
      "We run twelve client brands from one command deck. Approvals that took days now take minutes, and nobody juggles nine logins any more.",
    name: "Marcus Hale",
    role: "CEO, Orbit Digital",
    img: photo("1519085360753-af0119f7cbe7"),
  },
  {
    quote:
      "One workspace for strategy, creation and distribution cut our tool stack from ten to one. The team finally spends its hours on strategy.",
    name: "Hannah Cole",
    role: "Head of Content, Vela Health",
    img: photo("1581065178047-8ee15951ede6"),
  },
  {
    quote:
      "The competitor brain showed us exactly where rivals were being recommended and we were not. Closing that gap was our best marketing decision this year.",
    name: "Omar Rahman",
    role: "Marketing Lead, Kestrel Labs",
    img: photo("1500648767791-00dcc994a43e"),
  },
];

function Card({ t }: { t: (typeof testimonials)[number] }) {
  return (
    <figure className="tm-card">
      <div className="tm-stars" aria-label="5 out of 5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} size={18} fill="currentColor" strokeWidth={0} />
        ))}
      </div>
      <blockquote>{t.quote}</blockquote>
      <figcaption>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.img} alt="" width={50} height={50} loading="lazy" />
        <span>
          <b>{t.name}</b>
          <small>{t.role}</small>
        </span>
      </figcaption>
    </figure>
  );
}

/** Customer stories over a painted meadow: a heading, one honest stat, and a slow row of cards that bleeds off both edges. */
export default function Testimonials({ meadow = false }: { meadow?: boolean } = {}) {
  return (
    <section id="testimonials" aria-labelledby="tm-title" className={`tm${meadow ? " tm-path" : ""} relative z-[1]`}>
      <div className="tm-top">
        <div>
          <h2 id="tm-title">What teams say about Mellox</h2>
          <p className="tm-stats">
            <span>
              <Users size={16} aria-hidden="true" /> 3,500+ brands growing with Mellox
            </span>
            <span>
              <Star size={16} fill="currentColor" strokeWidth={0} aria-hidden="true" /> {testimonials.length} customer stories
            </span>
          </p>
        </div>
        <a href="https://app.mellox.ai" className="tm-cta">
          Get started
          <i aria-hidden="true">→</i>
        </a>
      </div>

      <div className="tm-rail" aria-label="Customer stories">
        <div className="tm-track">
          {testimonials.map((t) => (
            <Card key={t.name} t={t} />
          ))}
          {/* a second copy makes the loop seamless; assistive tech skips it */}
          <div className="tm-dup" aria-hidden="true">
            {testimonials.map((t) => (
              <Card key={t.name} t={t} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
