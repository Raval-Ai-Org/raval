// client-ip.ts — the address a request really came from, for per-person rate
// limits and audit rows.
//
// The host's proxy sets X-Real-IP itself (Railway's edge; Caddyfile for the
// self-hosted setup). X-Forwarded-For can start with whatever the caller sent,
// so its first entry is only a fallback for a setup with no X-Real-IP: read
// first, a caller could pick a new "address" per request and never be limited.
import "server-only";
import { isIP } from "node:net";

export function clientIp(request: Request): string | null {
  const candidates = [
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const candidate of candidates) {
    const ip = candidate?.trim();
    if (ip && isIP(ip)) return ip;
  }
  return null;
}
