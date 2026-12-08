/**
 * Work-tool logos taken off the home "Works with the tools you already use" hub.
 * Kept here, with their files still in /public/logos and /public/llms, so they can go back on in one line:
 * import WORK_TOOLS into Integrations.tsx and use it as the `left` list (columns [4, 5, 5, 4]).
 */
export type SavedTool = { name: string; src: string; tone?: "dark" | "invert" };

export const WORK_TOOLS: SavedTool[] = [
  { name: "Slack", src: "/logos/slack.webp" },
  { name: "Notion", src: "/logos/notion.webp" },
  { name: "Canva", src: "/logos/canva.webp" },
  { name: "Gmail", src: "/logos/gmail.svg" },
  { name: "Google Drive", src: "/logos/google-drive.svg" },
  { name: "Google Sheets", src: "/logos/google-sheets.svg" },
  { name: "Google Analytics", src: "/logos/google-analytics.svg" },
  { name: "Google Search Console", src: "/logos/google-search-console.svg" },
  { name: "Google Ads", src: "/logos/google-ads.webp" },
  { name: "HubSpot", src: "/logos/hubspot.svg" },
  { name: "Mailchimp", src: "/logos/mailchimp.svg" },
  { name: "Klaviyo", src: "/logos/klaviyo.webp" },
  { name: "Shopify", src: "/logos/shopify.webp" },
  { name: "WordPress", src: "/logos/wordpress.webp" },
  { name: "Webflow", src: "/logos/webflow.webp" },
  { name: "Wix", src: "/logos/wix.webp" },
  { name: "GitHub", src: "/logos/github.webp" },
  { name: "Reddit", src: "/llms/reddit.svg" },
];
