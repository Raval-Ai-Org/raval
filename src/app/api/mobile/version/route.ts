import { NextResponse } from "next/server";
import { BUILD_ID } from "@/lib/mobile/live-update";

export const dynamic = "force-dynamic";

/** Which build is live, so a phone app left open knows to refresh. Public, no secrets. */
export function GET() {
  return NextResponse.json({ build: BUILD_ID });
}
