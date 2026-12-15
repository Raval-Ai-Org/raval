import type { Metadata, Viewport } from "next";
import { Micro_5 } from "next/font/google";
import "@/marketing/globals.css";
import "@/marketing/theme-base.css";
import "@/marketing/theme.css";
import "@/marketing/components/responsive-polish.css";
import Analytics from "@/marketing/components/Analytics";
import FitScale from "@/marketing/components/FitScale";
import MotionGate from "@/marketing/components/MotionGate";
import PageSchema from "@/marketing/components/PageSchema";
import PerfGuard from "@/marketing/components/PerfGuard";
import LazyBackgrounds, { DEFER_BACKGROUNDS_SCRIPT } from "@/marketing/components/LazyBackgrounds";
import Reveal from "@/marketing/components/Reveal";
import ScrollbarTint from "@/marketing/components/ScrollbarTint";
import SkyTheme from "@/marketing/components/SkyTheme";
import SmoothScroll from "@/marketing/components/SmoothScroll";
import CookieBanner from "@/marketing/components/legal/CookieBanner";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_URL } from "@/marketing/lib/seo";

const micro5 = Micro_5({
  variable: "--font-micro5",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Mellox AI", template: "%s | Mellox AI" },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  category: "technology",
  applicationName: "Mellox AI",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Mox, with smooth corners (public/marketing). The product app keeps the Mellox mark (app/layout.tsx).
  icons: {
    icon: [
      { url: "/marketing/icon-96.png", type: "image/png", sizes: "96x96" },
      { url: "/marketing/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/marketing/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: [{ url: "/marketing/favicon.ico" }],
    apple: [{ url: "/marketing/apple-icon.png", sizes: "180x180" }],
  },
  openGraph: { siteName: "Mellox AI", type: "website", images: ["/marketing/opengraph-image.png"] },
  twitter: { card: "summary_large_image", images: ["/marketing/twitter-image.png"] },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    // .marketing-v2 is the website's style scope: every website stylesheet is limited to it (scripts/scope-marketing-css.mjs).
    <div
      id="marketing-root"
      data-theme="light"
      className={`marketing-v2 ${micro5.variable} relative flex min-h-screen flex-col bg-[var(--mx-bg)] font-sans text-white`}
    >
      <script dangerouslySetInnerHTML={{ __html: DEFER_BACKGROUNDS_SCRIPT }} />
      <SkyTheme />
      <ScrollbarTint />
      <noscript>
        <style>
          {
            ".hero-in{animation:none!important}#marketing-root [data-reveal]{opacity:1!important;transform:none!important}.faq-panel{grid-template-rows:1fr!important}.faq-panel p{opacity:1!important;transform:none!important}"
          }
        </style>
      </noscript>
      <LazyBackgrounds />
      <MotionGate />
      <SmoothScroll />
      <FitScale />
      <Reveal />
      <PerfGuard />
      <PageSchema siteUrl={SITE_URL} />
      {children}
      <CookieBanner />
      <Analytics />
    </div>
  );
}
