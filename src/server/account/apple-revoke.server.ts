// Ends Apple's side of "Sign in with Apple" when an account is deleted, which
// Apple requires. The app asks Apple again right before deleting and sends the
// one-time code; Mellox stores no Apple token.
import "server-only";
import { createPrivateKey, sign } from "node:crypto";
import { APP_ID } from "@/lib/mobile/app-pages";

const APPLE = "https://appleid.apple.com";

type AppleKey = { teamId: string; keyId: string; privateKey: string };

export function appleKeyFromEnv(env: NodeJS.ProcessEnv = process.env): AppleKey | null {
  const teamId = env["APPLE_TEAM_ID"]?.trim();
  const keyId = env["APPLE_SIGN_IN_KEY_ID"]?.trim();
  // Hosts store a multi-line key on one line with "\n" written out.
  const privateKey = env["APPLE_SIGN_IN_PRIVATE_KEY"]?.replace(/\\n/g, "\n").trim();
  return teamId && keyId && privateKey ? { teamId, keyId, privateKey } : null;
}

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

export function appleClientSecret(key: AppleKey, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const head = part({ alg: "ES256", kid: key.keyId });
  const body = part({ iss: key.teamId, iat, exp: iat + 300, aud: APPLE, sub: APP_ID });
  const signature = sign("sha256", Buffer.from(`${head}.${body}`), {
    key: createPrivateKey(key.privateKey),
    dsaEncoding: "ieee-p1363",
  });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

/** True when Apple confirmed it. Never throws: deleting the account goes on. */
export async function revokeApple(
  code: string,
  key: AppleKey | null = appleKeyFromEnv(),
  send: typeof fetch = fetch,
): Promise<boolean> {
  if (!key) {
    console.error("[account] Apple sign-in not revoked: APPLE_SIGN_IN_* isn't set");
    return false;
  }
  try {
    const secret = appleClientSecret(key);
    const post = (path: string, fields: Record<string, string>) =>
      send(`${APPLE}${path}`, {
        method: "POST",
        body: new URLSearchParams({ client_id: APP_ID, client_secret: secret, ...fields }),
        signal: AbortSignal.timeout(10_000),
      });
    const exchanged = await post("/auth/token", { grant_type: "authorization_code", code });
    const { refresh_token: token } = (await exchanged.json()) as { refresh_token?: string };
    if (!token) throw new Error(`no refresh token (${exchanged.status})`);
    const revoked = await post("/auth/revoke", { token, token_type_hint: "refresh_token" });
    if (!revoked.ok) throw new Error(`refused (${revoked.status})`);
    return true;
  } catch (error) {
    console.error(
      "[account] Apple sign-in not revoked",
      error instanceof Error ? error.message : "",
    );
    return false;
  }
}
