import FooterLinks from "./FooterLinks";
import FooterScene from "./FooterScene";
import FooterEnding, { FooterStart } from "./FooterEnding";
import CookieSettingsButton from "./legal/CookieSettingsButton";
import "./footer.css";

const APP_URL = "/signup";

const columns: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Navigation",
    links: [
      { label: "Home", href: "/" },
      { label: "Pricing", href: "/pricing" },
      { label: "Compare", href: "/compare" },
      { label: "Solutions by business", href: "/solutions" },
      { label: "Our mascot", href: "/mox" },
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
      { label: "Cities and regions", href: "/locations" },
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
      { label: "Features", href: "/features" },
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

/** The ending (Mox over the edge), then a plain light floor: the logo, the link columns and the small print. */
export default function Footer() {
  return (
    <footer id="get-started" className="ft">
      <FooterEnding />

      <div className="ft-floor">
        <div className="ft-wrap">
          <div className="ft-main">
            <div className="ft-brand">
              <span className="ft-lockup">
                <img
                  loading="lazy"
                  decoding="async"
                  src="/brand/mark-green.svg"
                  alt=""
                  width={38}
                  height={20}
                />
                <b>Mellox AI</b>
              </span>
              <p>
                Your whole brand’s growth, in one place: AEO, marketing and social from one
                workspace.
              </p>
              <FooterStart />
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

          <div className="ft-bottom">
            <div className="ft-small">
              <p>
                &copy; {Math.max(2027, new Date().getFullYear())} Mellox (Pvt.) Ltd. All rights
                reserved.
              </p>
              <p>Proudly made in Pakistan.</p>
              <p className="ft-credit">
                Website designed and engineered by{" "}
                <a href="https://www.antrosys.com" target="_blank" rel="noopener noreferrer">
                  Antrosys<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </p>
              <CookieSettingsButton className="ft-cookie">Cookie Settings</CookieSettingsButton>
            </div>
            <ul className="ft-socials">
              {SOCIALS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.label} (opens in a new tab)`}
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      src={`/llms/${social.icon}.svg`}
                      alt=""
                      width={16}
                      height={16}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <FooterScene />
      </div>
    </footer>
  );
}
