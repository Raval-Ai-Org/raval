import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/integrations/supabase/types";
import {
  APP_RETURN_COOKIE,
  appReturnAddress,
  isMelloxAppAgent,
  opensInApp,
  returnToAppPage,
  strandedReturn,
} from "@/lib/mobile/app-pages";
import { authNextPath, safeNextPath, START_PATH } from "@/lib/redirects";

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) throw new Error("Supabase public auth configuration is missing.");
  return { url, key };
}

/** The address people see; behind the host's proxy `request.url` may be internal. */
function publicOrigin(request: NextRequest): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || request.nextUrl.origin;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Verified locally against the project's signing keys (cached), like
  // verifyBearer in src/server/api-auth.ts. getUser() here was a network call
  // to Supabase on every navigation and prefetch. This only decides redirects;
  // routes and server functions still check access themselves.
  let user = false;
  try {
    const { data } = await supabase.auth.getClaims();
    user = Boolean(data?.claims?.sub);
  } catch {
    // An undecodable cookie is the same as no session.
  }
  const pathname = request.nextUrl.pathname;
  const agent = request.headers.get("user-agent");
  const appReturn = appReturnAddress({
    url: request.nextUrl,
    agent,
    marked: request.cookies.has(APP_RETURN_COOKIE),
  });
  if (appReturn) {
    return new NextResponse(null, {
      status: 302,
      headers: {
        Location: appReturn,
        "Cache-Control": "no-store",
        "Set-Cookie": `${APP_RETURN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }
  if (
    strandedReturn({
      pathname,
      agent,
      signedIn: user,
      stay: request.nextUrl.searchParams.has("mellox_stay"),
    })
  ) {
    // The one-time code stays unused until the app opens this same address.
    const here = new URL(`${pathname}${request.nextUrl.search}`, publicOrigin(request));
    return new NextResponse(returnToAppPage(here), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }
  // The phone app never shows the website (prices and plans): ADR-0054.
  if (isMelloxAppAgent(agent) && !opensInApp(pathname)) {
    return NextResponse.redirect(new URL(user ? "/projects" : "/login", request.url));
  }
  const isRoot = pathname === "/";
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isProtectedPage =
    pathname === "/projects" ||
    pathname === START_PATH ||
    pathname === "/app" ||
    pathname.startsWith("/app/") ||
    pathname === "/agency" ||
    pathname.startsWith("/agency/") ||
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/") ||
    pathname === "/content" ||
    pathname.startsWith("/content/") ||
    pathname === "/social" ||
    pathname.startsWith("/social/") ||
    pathname === "/analytics" ||
    pathname.startsWith("/analytics/") ||
    pathname === "/seo" ||
    pathname.startsWith("/seo/") ||
    pathname.startsWith("/w/");

  if (user && (isRoot || isAuthPage)) {
    // Already signed in: go where the login was headed (an invite link, a
    // workspace page), not always /projects.
    // A website typed on the landing page (?url=) goes straight to its scan.
    const next = isAuthPage ? authNextPath(request.nextUrl.searchParams) : "/projects";
    const target = new URL(next, request.url);
    // A normalized "?next=" can start with "//" and leave this site.
    const safe = target.origin === new URL(request.url).origin;
    return NextResponse.redirect(safe ? target : new URL("/projects", request.url));
  }

  if (!user && isProtectedPage) {
    const next = safeNextPath(`${pathname}${request.nextUrl.search}`, "/projects");
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", next);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/signup",
    "/projects/:path*",
    "/start",
    "/app/:path*",
    "/agency/:path*",
    "/onboarding/:path*",
    "/content/:path*",
    "/social/:path*",
    "/analytics/:path*",
    "/seo/:path*",
    "/w/:path*",
    // Where a provider's sign-in returns, for a phone whose browser kept it.
    "/api/integrations/:provider/callback",
    "/api/integrations/:provider/instagram-callback",
    "/api/integrations/:provider/oauth/callback",
    // Every page, but only for the phone app.
    {
      source: "/((?!_next/|api/|.*\\.).*)",
      has: [{ type: "header", key: "user-agent", value: ".*MelloxApp/.*" }],
    },
  ],
};
