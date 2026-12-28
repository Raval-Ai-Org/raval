// The first page of a provider's sign-in opened by the iPhone app (ADR-0054).
// It marks this browser as the app's, so the provider's return is handed back to
// the app (src/proxy.ts) instead of being finished without the person's session.
//
// Never an open redirect: only the app's own sign-in window can send the header.
// A link on another site can't, and a page's fetch would need CORS, which no
// Mellox route grants for it.
import { APP_CONNECT_HEADER, APP_RETURN_COOKIE } from "@/lib/mobile/app-pages";

export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  const to = new URL(request.url).searchParams.get("to") ?? "";
  const target = URL.canParse(to) ? new URL(to) : null;
  if (!request.headers.has(APP_CONNECT_HEADER) || target?.protocol !== "https:") {
    return new Response("Open this from the Mellox app.", { status: 400 });
  }
  return new Response(null, {
    status: 302,
    headers: {
      Location: target.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Set-Cookie": `${APP_RETURN_COOKIE}=1; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
