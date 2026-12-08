import FooterLinks from "./FooterLinks";
import FooterPile from "./FooterPile";
import CookieSettingsButton from "@/marketing/components/legal/CookieSettingsButton";
import "./footer.css";

const APP_URL = "/signup";

const columns: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Navigation",
    links: [
      { label: "Home", href: "/" },
      { label: "Pricing", href: "/pricing" },
      { label: "Compare", href: "/compare" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Use cases",
    links: [
      { label: "Agencies", href: "/use-cases/agencies" },
      { label: "Startups", href: "/use-cases/startups" },
      { label: "Businesses", href: "/use-cases/in-house-teams" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs and FAQ", href: "/docs" },
      { label: "Blog", href: "/blog" },
      { label: "Changelog", href: "/changelog" },
      { label: "Security and trust", href: "/security" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "AI safety & acceptable use", href: "/safety" },
      { label: "Cookie Policy", href: "/cookies" },
    ],
  },
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features/brand-dna" },
      { label: "Integrations", href: "/integrations" },
      { label: "Book a demo", href: "/demo" },
      { label: "Mellox App", href: APP_URL },
      { label: "Get started", href: APP_URL },
    ],
  },
];

const SOCIALS: { label: string; href: string; icon: string }[] = [
  { label: "Instagram", href: "https://www.instagram.com/mellox.ai/", icon: "instagram" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/mellox/", icon: "linkedin" },
  { label: "Facebook", href: "https://www.facebook.com/melloxai", icon: "facebook" },
  {
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCUc41UqAxB9j4JZRqpqrETQ",
    icon: "youtube",
  },
  { label: "TikTok", href: "https://www.tiktok.com/@mellox.ai", icon: "tiktok" },
  { label: "X / Twitter", href: "https://x.com/mellox_ai", icon: "x" },
];

/** A closing call to action over the meadow, then a white card: the logo, the link columns and the small print. */
export default function Footer() {
  return (
    <footer id="get-started" className="ft">
      <div className="ft-cta">
        <h2>Ready to put your marketing on autopilot?</h2>
        <p>
          Join 3,500+ brands letting Mox plan, create and publish for them, all from one workspace.
        </p>
        <div className="ft-btns">
          <a href={APP_URL} className="ft-go">
            Get started
            <i aria-hidden="true">→</i>
          </a>
          <a href="/demo" className="ft-demo">
            Book a demo
          </a>
        </div>
      </div>

      <div className="ft-card">
        <div className="ft-main">
          <div className="ft-brand">
            <span className="ft-lockup">
              <img src="/brand/mark-green.svg" alt="" width={38} height={20} />
              <b>Mellox AI</b>
            </span>
            <p>
              Your whole brand’s growth, in one place. AI that runs your AEO, marketing and social,
              all from one workspace.
            </p>
            <a href="mailto:connect@mellox.ai" className="ft-email">
              connect@mellox.ai
            </a>
          </div>

          <nav aria-label="Footer" className="ft-cols">
            {columns.map((col) => (
              <div key={col.title}>
                <h3>{col.title}</h3>
                <FooterLinks
                  links={col.links}
                  id={`ft-${col.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                />
              </div>
            ))}
          </nav>
        </div>

        <div className="ft-banner">
          <img
            className="ft-banner-hill"
            src="/Home/dandelions.webp"
            alt=""
            width={897}
            height={355}
            loading="lazy"
          />
          <div className="ft-banner-copy">
            <h3>Get started with Mellox</h3>
            <p>
              Drop in your website and let Mox plan, create and publish for you, or book a demo and
              we will walk you through it.
            </p>
          </div>
          <a href={APP_URL} className="ft-go">
            Get started
            <i aria-hidden="true">→</i>
          </a>
        </div>

        <FooterPile socials={SOCIALS} />

        <div className="ft-bottom">
          <p>&copy; {new Date().getFullYear()} mellox.ai. All rights reserved.</p>
          <CookieSettingsButton className="ft-cookie">Cookie Settings</CookieSettingsButton>
          <p className="ft-credit">
            Website designed and engineered by{" "}
            <a href="https://www.antrosys.com" target="_blank" rel="noopener noreferrer">
              Antrosys<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
