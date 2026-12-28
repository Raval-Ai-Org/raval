// Tells iPhones that the Mellox app may open mellox.ai's return pages (links in
// Mellox's emails) and fill its saved passwords (ADR-0054). APPLE_TEAM_ID is the
// ten-character team id in the Apple Developer account.
import { APP_ID, APP_RETURN_PATHS } from "@/lib/mobile/app-pages";

export const dynamic = "force-dynamic";

export function GET(): Response {
  const team = (process.env["APPLE_TEAM_ID"] ?? "").trim();
  const apps = /^[A-Z0-9]{10}$/.test(team) ? [`${team}.${APP_ID}`] : [];
  return Response.json(
    {
      applinks: {
        details: apps.length
          ? [{ appIDs: apps, components: APP_RETURN_PATHS.map((path) => ({ "/": `${path}*` })) }]
          : [],
      },
      webcredentials: { apps },
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
