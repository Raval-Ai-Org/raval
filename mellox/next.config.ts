import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // This site sits inside a larger repo; keep Turbopack rooted here so the parent's src/instrumentation.ts is not picked up.
  turbopack: { root: process.cwd() },
  // Lets a production build run into its own folder (NEXT_DIST_DIR=.next-build) without disturbing a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Do not advertise the framework in an "X-Powered-By: Next.js" response header.
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
    formats: ["image/webp"], // every optimised image is served as WebP
    minimumCacheTTL: 60 * 60 * 24 * 30, // keep optimised images for 30 days
  },
  async redirects() {
    // The separate feature pages were folded into /features, and "In-house teams" became "Businesses".
    return [
      ...["brand-dna", "ai-visibility", "four-brains", "distribution", "agency-mode", "autopilot", "connections"].map((slug) => ({
        source: `/features/${slug}`,
        destination: `/features#${slug}`,
        permanent: true,
      })),
      { source: "/features/mellox-2", destination: "/features#mox", permanent: true },
      { source: "/use-cases/in-house-teams", destination: "/use-cases/businesses", permanent: true },
    ];
  },
  async headers() {
    // Static images and logos rarely change: let browsers and CDNs keep them for a day, and serve stale for a week while
    // revalidating. (Rename a file when you replace it so visitors always see the new one.)
    const staticAssetCache = {
      key: "Cache-Control",
      value: "public, max-age=86400, stale-while-revalidate=604800",
    };
    return [
      { source: "/:path*", headers: buildSecurityHeaders() },
      ...["about", "Clients", "Home", "brains", "brand", "llms", "blog", "changelog"].map((dir) => ({
        source: `/${dir}/:path*`,
        headers: [staticAssetCache],
      })),
    ];
  },
};

// Blog posts are MDX files in src/content/blog (markdown + free-form JSX blocks).
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"], // tables, task lists, strikethrough, autolinks
  },
});

export default withMDX(nextConfig);
