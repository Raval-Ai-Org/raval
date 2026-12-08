import type { Metadata } from "next";
import HomePage from "@/marketing-v2/HomePage";
import { SITE_DESCRIPTION, SITE_URL } from "@/marketing/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Mellox AI: AI Marketing Assistant & AI CMO for Brands" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  twitter: {
    card: "summary_large_image",
    title: "Mellox AI: AI Marketing Assistant & AI CMO for Brands",
    description: SITE_DESCRIPTION,
    images: ["/marketing/twitter-image.png"],
  },
  openGraph: {
    type: "website",
    siteName: "Mellox AI",
    url: SITE_URL,
    title: "Mellox AI: AI Marketing Assistant & AI CMO for Brands",
    description: SITE_DESCRIPTION,
    images: ["/marketing/opengraph-image.png"],
  },
};

export default HomePage;
