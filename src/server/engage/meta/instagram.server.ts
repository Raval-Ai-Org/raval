// instagram.server.ts — "Connect with Instagram" (Instagram API with Instagram
// Login): a professional account signs in by itself, with no Facebook Page.
// The state is the same single-use one the Facebook sign-in uses, with its own
// browser cookie. The token lasts 60 days and is refreshed before it ends.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { HttpError } from "@/server/http-error";
import { metaConfig } from "./config.server";

export const INSTAGRAM_CALLBACK_PATH = "/api/integrations/meta/instagram-callback";
export const INSTAGRAM_STATE_COOKIE = "instagram_oauth_state";
export const INSTAGRAM_SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_comments",
  "instagram_business_manage_messages",
] as const;

const TIMEOUT_MS = 20_000;

export function instagramConfig() {
  const appId = process.env.INSTAGRAM_APP_ID?.trim();
  const appSecret = process.env.INSTAGRAM_APP_SECRET?.trim();
  if (!appId || !appSecret || !/^[0-9]{5,32}$/.test(appId))
    throw new HttpError(503, "Instagram sign-in is not configured on this server.");
  const redirectUri = new URL(INSTAGRAM_CALLBACK_PATH, metaConfig().redirectUri).toString();
  return { appId, appSecret, redirectUri };
}

export function instagramConfigured(): boolean {
  try {
    instagramConfig();
    return true;
  } catch {
    return false;
  }
}

export async function startInstagramOAuth(userId: string, workspaceId: string): Promise<string> {
  const config = instagramConfig();
  const state = randomBytes(48).toString("base64url");
  const hash = createHash("sha256").update(state).digest("hex");
  const { error } = await supabaseAdmin.from("connector_install_states").insert({
    provider: "meta",
    state_hash: hash,
    user_id: userId,
    workspace_id: workspaceId,
    return_path: `/w/${workspaceId}/app/inbox`,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  });
  if (error) throw new HttpError(500, "Could not start the Instagram connection.");
  (await cookies()).set(INSTAGRAM_STATE_COOKIE, hash, {
    httpOnly: true,
    secure: new URL(config.redirectUri).protocol === "https:",
    sameSite: "lax",
    path: INSTAGRAM_CALLBACK_PATH,
    maxAge: 10 * 60,
  });
  const u = new URL("https://www.instagram.com/oauth/authorize");
  u.searchParams.set("client_id", config.appId);
  u.searchParams.set("redirect_uri", config.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", INSTAGRAM_SCOPES.join(","));
  u.searchParams.set("state", state);
  return u.toString();
}

type TokenBody = {
  access_token?: string;
  expires_in?: number;
  user_id?: string | number;
  permissions?: string | string[];
  data?: TokenBody[];
};

async function readToken(url: string, init?: RequestInit): Promise<TokenBody> {
  const res = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as TokenBody;
  const body = json.data?.[0] ?? json;
  // Never put the response or the URL in the message: both can hold a secret.
  if (!res.ok || !body.access_token)
    throw new HttpError(502, `Instagram didn't give a sign-in token (${res.status}).`);
  return body;
}

const expiry = (seconds: number | undefined) =>
  new Date(Date.now() + (seconds ?? 60 * 86_400) * 1000).toISOString();

/** Code → one-hour token → 60-day token, with the permissions the person allowed. */
export async function exchangeInstagramCode(code: string) {
  const config = instagramConfig();
  const short = await readToken("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.appId,
      client_secret: config.appSecret,
      grant_type: "authorization_code",
      redirect_uri: config.redirectUri,
      code,
    }),
  });
  const long = new URL("https://graph.instagram.com/access_token");
  long.searchParams.set("grant_type", "ig_exchange_token");
  long.searchParams.set("client_secret", config.appSecret);
  long.searchParams.set("access_token", short.access_token!);
  const body = await readToken(long.toString());
  const granted = short.permissions ?? [];
  return {
    token: body.access_token!,
    expiresAt: expiry(body.expires_in),
    scopes: (Array.isArray(granted) ? granted : granted.split(",")).map((s) => s.trim()),
  };
}

export async function refreshInstagramToken(token: string) {
  const u = new URL("https://graph.instagram.com/refresh_access_token");
  u.searchParams.set("grant_type", "ig_refresh_token");
  u.searchParams.set("access_token", token);
  const body = await readToken(u.toString());
  return { token: body.access_token!, expiresAt: expiry(body.expires_in) };
}
