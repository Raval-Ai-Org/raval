import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// ── Security headers (proposal workstream E) ────────────────────────────────
// Content-Security-Policy is set here (not per-request in proxy.ts): a nonce
// CSP would force every page — landing and SEO pages included — into dynamic
// rendering (see node_modules/next/dist/docs/01-app/02-guides/
// content-security-policy.md). Scripts therefore keep 'unsafe-inline' for
// Next's inline bootstrap and the JSON-LD blocks, while the directives that
// matter most for a client-side token store are strict:
//   connect-src  only the application's required service origins;
//   frame-ancestors 'none' / X-Frame-Options DENY — no clickjacking;
//   object-src 'none', base-uri 'self', form-action 'self'.
// The Supabase SSR browser client persists sessions in cookies; the client
// also migrates legacy localStorage sessions when needed.
const isDev = process.env.NODE_ENV !== "production";

// One name per build, the same in the page and on the server: the phone app
// compares them to notice a deploy (src/lib/mobile/live-update.ts). Kept in the
// environment so Next's build workers inherit it instead of making their own.
const buildId = (process.env.MELLOX_BUILD_ID ||= isDev ? "" : Date.now().toString(36));

function supabaseOrigins(): string[] {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
  try {
    const u = new URL(raw);
    return [`https://${u.host}`, `wss://${u.host}`];
  } catch {
    return ["https://*.supabase.co", "wss://*.supabase.co"];
  }
}

const PDF_WORKER_CDN = "https://cdn.jsdelivr.net";
const CAPTCHA_ORIGIN = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  ? " https://challenges.cloudflare.com"
  : "";
const CLARITY_HOSTS = [
  "https://www.clarity.ms",
  ...Array.from(
    { length: 26 },
    (_, index) => `https://${String.fromCharCode(97 + index)}.clarity.ms`,
  ),
];

// Google Analytics 4 (src/marketing/components/Analytics.tsx, after cookie consent):
// the tag's own host and the regional hosts it reports to.
const GOOGLE_ANALYTICS = {
  script: "https://www.googletagmanager.com",
  connect:
    "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
};

// Stripe's on-page checkout (/checkout, Elements-mode Checkout Sessions): the
// origins Stripe documents for Stripe.js, its card and 3-D Secure frames, and
// Google Pay inside the Express Checkout Element.
const STRIPE = {
  script: "https://js.stripe.com https://*.js.stripe.com https://pay.google.com",
  frame:
    "https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://pay.google.com",
  // Stripe.js fetches the checkout font's stylesheet (`fonts.cssSrc` in PayStep).
  connect:
    "https://api.stripe.com https://merchant-ui-api.stripe.com https://*.stripe.com https://fonts.googleapis.com",
};

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client ${PDF_WORKER_CDN} ${CLARITY_HOSTS.join(" ")}${CAPTCHA_ORIGIN} ${GOOGLE_ANALYTICS.script} ${STRIPE.script}${isDev ? " 'unsafe-eval'" : ""}`,
  `worker-src 'self' blob: ${PDF_WORKER_CDN}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style",
  "font-src 'self' data: https://fonts.gstatic.com",
  // Generated images/videos come from provider CDNs; stock media from
  // Pexels/Unsplash/Coverr; avatars from Google.
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  `connect-src 'self' https://accounts.google.com/gsi/ ${supabaseOrigins().join(" ")} ${PDF_WORKER_CDN} ${CLARITY_HOSTS.join(" ")} https://c.bing.com ${GOOGLE_ANALYTICS.connect} ${STRIPE.connect}${isDev ? " ws: http://localhost:*" : ""}`,
  `frame-src 'self' https://accounts.google.com https://www.youtube-nocookie.com${CAPTCHA_ORIGIN} ${STRIPE.frame}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Popups are allowed to keep a handle (Google sign-in); everything else isolated.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  ...(isDev
    ? []
    : [
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { MELLOX_BUILD_ID: buildId },
  output: "standalone",
  experimental: {
    // framer-motion is imported by ~100 components and isn't on Next's default
    // list; this loads only the modules each file uses.
    optimizePackageImports: ["framer-motion"],
    ...(isDev ? { webpackMemoryOptimizations: true } : {}),
    // Optional verification on small disks: skip Turbopack's build cache (~1 GB).
    ...(process.env.MELLOX_BUILD_WITHOUT_CACHE === "true"
      ? { turbopackFileSystemCacheForBuild: false }
      : {}),
  },
  // A second dev server (e.g. a verification run next to your own) can build
  // into its own directory instead of fighting over .next.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  // Optional verification on small disks; normal development/deployment caching is unchanged.
  webpack(config: Parameters<NonNullable<NextConfig["webpack"]>>[0], { isServer }) {
    // Optional verification on small disks; normal caching is unchanged.
    if (process.env.MELLOX_BUILD_WITHOUT_CACHE === "true") config.cache = false;
    // In a local checkout @motionmox/* are symlinks into vendor/, so webpack
    // resolves them to vendor paths and `serverExternalPackages` no longer
    // matches: it then tries to bundle MotionMox's own webpack and esbuild,
    // which breaks the dev server for every page. Keep them external by name.
    if (isServer) {
      const external = /^@motionmox\/(bundler|renderer)(\/.*)?$/;
      config.externals = [
        ...(Array.isArray(config.externals)
          ? config.externals
          : config.externals
            ? [config.externals]
            : []),
        ({ request }: { request?: string }, callback: (err?: Error, result?: string) => void) =>
          request && external.test(request)
            ? callback(undefined, `commonjs ${request}`)
            : callback(),
      ];
    }
    return config;
  },
  // playwright-core drives the AI Visibility rendering fallback; typescript
  // parses proposed code changes. Both are large and must not be bundled.
  // MotionMox's renderer and bundler spawn binaries and run webpack/rspack.
  serverExternalPackages: [
    "pdfjs-dist",
    "mammoth",
    "xlsx",
    "playwright-core",
    "typescript",
    "@motionmox/renderer",
    "@motionmox/bundler",
  ],
  // The compositor binaries are loaded by path, so tracing can't find them.
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/@motionmox/compositor-linux-x64-gnu/**",
      "./vendor/motionmox/packages/compositor-linux-x64-gnu/**",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The website's pictures and films: a returning visitor and a crawler reuse them for a day, then refresh quietly.
      ...[
        "Home",
        "brand",
        "brains",
        "llms",
        "logos",
        "Clients",
        "mox",
        "creators",
        "marketing",
        "about",
      ]
        .map((folder) => `/${folder}/:file*`)
        .map((source) => ({
          source,
          headers: [
            { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
          ],
        })),
      // API responses carry user data: never cache in shared caches.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      {
        source: "/auth/confirm",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default createMDX({ options: { remarkPlugins: ["remark-gfm"] } })(nextConfig);
