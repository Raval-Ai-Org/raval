// /r/<code> — a friend's invite link. Remembers who invited this visitor for
// 30 days (httpOnly cookie) and sends them to sign up. The reward is decided
// later on the server (src/server/billing/lifecycle.server.ts), never here.
import { NextResponse } from "next/server";
import { getAppUrl } from "@/server/env";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  // The public site, never request.url: behind the host's proxy that is the
  // server's own address (https://0.0.0.0:8080), not mellox.ai.
  const target = new URL("/signup", getAppUrl());
  const response = NextResponse.redirect(target, 302);
  if (/^[A-Za-z0-9]{6,20}$/.test(code)) {
    response.cookies.set("mellox_ref", code.toUpperCase(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 86_400,
    });
  }
  return response;
}
