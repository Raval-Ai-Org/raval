"use client";

import { usePathname } from "next/navigation";

/**
 * Per-page structured data, built from the URL alone so it is in the server-rendered HTML of every page:
 *  - BreadcrumbList: Home > Section > Page (helps Google show a trail and gives AI answers the site's structure)
 *  - WebPage typed for what the page is (AboutPage, ContactPage, CollectionPage, ...), tied to the sitewide
 *    WebSite and Organization nodes from the root layout.
 * Names come from the table below; an unknown path falls back to its prettified last segment.
 */
const LABELS: Record<string, string> = {
  pricing: "Pricing",
  features: "Features",
  compare: "Compare",
  integrations: "Integrations",
  docs: "Docs",
  faq: "FAQ",
  about: "About",
  security: "Security",
  safety: "AI safety and acceptable use",
  changelog: "Changelog",
  blog: "Blog",
  contact: "Contact",
  partner: "Partner",
  press: "Press",
  demo: "Book a demo",
  privacy: "Privacy policy",
  terms: "Terms of service",
  cookies: "Cookie policy",
  "use-cases": "Use cases",
  solutions: "Solutions",
  mox: "Mox",
  markets: "Countries",
  locations: "Cities and regions",
  "washington-dc": "Washington, DC",
  agencies: "Agencies",
  startups: "Startups",
  businesses: "Businesses",
};

const PAGE_TYPE: Record<string, string> = {
  "/about": "AboutPage",
  "/contact": "ContactPage",
  "/contact/partner": "ContactPage",
  "/contact/press": "ContactPage",
  "/faq": "FAQPage",
  "/blog": "CollectionPage",
  "/changelog": "CollectionPage",
  "/integrations": "CollectionPage",
  "/solutions": "CollectionPage",
  "/locations": "CollectionPage",
  "/pricing": "WebPage",
};

const pretty = (seg: string) => {
  const s = decodeURIComponent(seg).replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
// "new-york" is a name: New York
const placeName = (seg: string) => pretty(seg).replace(/ [a-z]/g, (c) => c.toUpperCase());

export default function PageSchema({ siteUrl }: { siteUrl: string }) {
  const path = (usePathname() || "/").replace(/\/+$/, "") || "/";
  if (path === "/") return null;
  const segs = path.split("/").filter(Boolean);
  const url = `${siteUrl}${path}`;

  const trail = [
    { name: "Home", item: siteUrl },
    ...segs.map((seg, i) => ({
      name:
        LABELS[seg] ??
        (i > 0 && /^(locations|markets)$/.test(segs[0]) ? placeName(seg) : pretty(seg)),
      item: `${siteUrl}/${segs.slice(0, i + 1).join("/")}`,
    })),
  ];

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: trail.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.name,
          item: t.item,
        })),
      },
      {
        "@type": PAGE_TYPE[path] === "FAQPage" ? "WebPage" : (PAGE_TYPE[path] ?? "WebPage"),
        "@id": `${url}#webpage`,
        url,
        name: trail[trail.length - 1].name,
        isPartOf: { "@id": `${siteUrl}/#website` },
        publisher: { "@id": `${siteUrl}/#organization` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        inLanguage: "en",
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
