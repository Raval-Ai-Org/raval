import { EB_Garamond } from "next/font/google";
import "./hero-headline.css";

// the serif of the hero line only (two lines, like a book title)
const garamond = EB_Garamond({
  variable: "--font-hero-serif",
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

/** Home hero headline: the whole promise in two short lines. */
export default function HeroHeadline() {
  return (
    <h1 className={`hero-h1 hh ${garamond.variable}`}>
      <span className="hh-line">Don’t post,</span>{" "}
      <span className="hh-line is-accent">
        <span className="hh-band">just approve.</span>
      </span>
    </h1>
  );
}
