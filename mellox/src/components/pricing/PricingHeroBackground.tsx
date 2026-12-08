import "../hero-clean.css";

/**
 * Hero backdrop for every page except the home page: the same clean backdrop as the home hero (a flat page, one soft
 * green glow and a faint dot grid). Kept under its old name so the pages that render it need no changes.
 */
export default function PricingHeroBackground() {
  return <div className="hero-clean" aria-hidden="true" />;
}
