// The phone app (mobile/, ADR-0054) is the live web app inside an Android or
// iPhone shell. Pure rules for what it may show, read by the proxy and the browser.
//
// The stores don't let an app lead people to a payment page of its own, so the
// website (prices, plans) never opens inside the app and /checkout draws
// "not sold here" there (`NoPurchaseInApp`).

/** The shell adds this to its user agent (mobile/capacitor.config.json). */
const APP_AGENT = /\bMelloxApp\/\d+/;

/** The one line the app says about buying. No price and no link: store rules. */
export const NOT_IN_APP = "Plans and credits can't be bought in the app.";

/** The same id in both stores; also the scheme an iPhone sign-in returns on. */
export const APP_ID = "ai.mellox.app";

/**
 * Pages that may open inside the app from outside it. Android's manifest and
 * Links.java, and iPhone's Links.swift, repeat this list (shells.test.ts).
 */
export const APP_RETURN_PATHS = [
  "/api/integrations/",
  "/integrations/",
  "/app/social/connected",
  "/auth/callback",
  "/reset-password",
] as const;

/** Only the iPhone app's sign-in window sends this (/api/mobile/connect). */
export const APP_CONNECT_HEADER = "x-mellox-app";
/** Marks that window's browser for one sign-in. */
export const APP_RETURN_COOKIE = "__Host-mellox-app-return";

export function isMelloxAppAgent(agent: string | null | undefined): boolean {
  return APP_AGENT.test(agent ?? "");
}

/** First path segments that belong to the app. A test keeps it in step with src/app. */
export const APP_SEGMENTS: readonly string[] = [
  "admin",
  "agency",
  "analytics",
  "app",
  "auth",
  "calendar",
  "checkout",
  "content",
  "l",
  "library",
  "login",
  "oauth",
  "onboarding",
  "projects",
  "r",
  "reset-password",
  "share",
  "signup",
  "social",
  "seo",
  "start",
  "studio",
  "w",
  "workspace",
  "workspaces",
];

/** Website pages people must be able to read from the app. */
const LEGAL_PAGES = new Set(["/privacy", "/terms", "/cookies", "/safety", "/data-deletion"]);

/** False for a website page the app must not open (home, pricing, blog…). */
export function opensInApp(pathname: string): boolean {
  if (LEGAL_PAGES.has(pathname) || pathname.startsWith("/data-deletion/")) return true;
  const [, first = "", second = ""] = pathname.split("/");
  // "/integrations" is the website's page; anything under it is a sign-in return.
  if (first === "integrations") return second !== "";
  // Sample-data screens exist in development only.
  return APP_SEGMENTS.includes(first) || first.endsWith("-lab");
}

const RETURN_PATH =
  /^(?:\/api\/integrations\/[a-z-]+\/(?:oauth\/)?(?:callback|instagram-callback)|\/app\/social\/connected)$/;

/**
 * A provider's sign-in opened in the phone's browser and came back to the
 * browser instead of the app: the browser isn't signed in, so finishing there
 * would fail and burn the one-time state.
 */
export function strandedReturn(args: {
  pathname: string;
  agent: string | null | undefined;
  signedIn: boolean;
  stay: boolean;
}): boolean {
  return (
    !args.signedIn &&
    !args.stay &&
    /\bAndroid\b/.test(args.agent ?? "") &&
    !isMelloxAppAgent(args.agent) &&
    RETURN_PATH.test(args.pathname)
  );
}

/**
 * An iPhone sign-in that reached its return page: this address closes the
 * sign-in window and hands the page, one-time code unused, to the app.
 */
export function appReturnAddress(args: {
  url: URL;
  agent: string | null | undefined;
  marked: boolean;
}): string | null {
  if (!args.marked || isMelloxAppAgent(args.agent) || !RETURN_PATH.test(args.url.pathname))
    return null;
  return `${APP_ID}://return?to=${encodeURIComponent(args.url.pathname + args.url.search)}`;
}

/** Android's own link form that opens this address in the Mellox app. */
export function openInAppHref(url: URL): string {
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=${APP_ID};end`;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function returnToAppPage(url: URL): string {
  const stay = new URL(url);
  stay.searchParams.set("mellox_stay", "1");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Back to Mellox</title></head><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;padding:32px;text-align:center;font:16px/1.5 system-ui,sans-serif;color:#1b1f23"><h1 style="margin:0;font-size:22px">Almost done</h1><p style="margin:0;color:#52525b">Go back to the Mellox app to finish connecting.</p><a href="${escapeHtml(openInAppHref(url))}" style="justify-self:center;margin-top:12px;padding:13px 28px;border-radius:999px;background:#b6e34a;color:#111;font-weight:600;text-decoration:none">Open Mellox</a><a href="${escapeHtml(`${stay.pathname}${stay.search}`)}" style="color:#52525b;font-size:14px">I'm using the website</a></body></html>`;
}
