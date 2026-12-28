// Digital Asset Links: tells Android that the Mellox app may open mellox.ai's
// sign-in return pages (ADR-0054). The upload key's fingerprint is public and
// never changes, so it is here; Google Play signs with a key of its own, whose
// fingerprint goes in ANDROID_APP_CERT_SHA256 (comma-separated).
import { APP_ID } from "@/lib/mobile/app-pages";

export const dynamic = "force-dynamic";

const UPLOAD_KEY =
  "27:36:80:8D:1E:A3:57:5F:B1:C2:A2:13:A5:B6:F0:87:5E:F6:4E:08:C6:84:D9:05:24:1A:2E:DA:DF:40:08:97";
const FINGERPRINT = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function GET(): Response {
  const more = (process.env["ANDROID_APP_CERT_SHA256"] ?? "")
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter((value) => FINGERPRINT.test(value));
  const statement = {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: APP_ID,
      sha256_cert_fingerprints: [...new Set([UPLOAD_KEY, ...more])],
    },
  };
  return Response.json([statement], { headers: { "Cache-Control": "public, max-age=300" } });
}
