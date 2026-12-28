import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { appleClientSecret, appleKeyFromEnv, revokeApple } from "./apple-revoke.server";

const pair = generateKeyPairSync("ec", { namedCurve: "P-256" });
const key = {
  teamId: "TEAM123456",
  keyId: "KEY1234567",
  privateKey: pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
};

describe("ending Apple's side of a deleted account", () => {
  it("signs in as the app, in the form Apple checks", () => {
    const [head, body, signature] = appleClientSecret(key, 1_000_000).split(".");
    expect(JSON.parse(Buffer.from(body, "base64url").toString())).toEqual({
      iss: "TEAM123456",
      iat: 1000,
      exp: 1300,
      aud: "https://appleid.apple.com",
      sub: "ai.mellox.app",
    });
    expect(
      verify(
        "sha256",
        Buffer.from(`${head}.${body}`),
        { key: pair.publicKey, dsaEncoding: "ieee-p1363" },
        Buffer.from(signature, "base64url"),
      ),
    ).toBe(true);
  });

  it("exchanges the code, then revokes the token", async () => {
    const send = vi.fn(async (url: string, init: { body: URLSearchParams }) =>
      url.endsWith("/auth/token")
        ? Response.json({ refresh_token: `r-${init.body.get("code")}` })
        : new Response(null, { status: init.body.get("token") === "r-c1" ? 200 : 400 }),
    );
    expect(await revokeApple("c1", key, send as unknown as typeof fetch)).toBe(true);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("never stops the deletion", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await revokeApple("c", null)).toBe(false);
    const down = async () => Promise.reject(new Error("offline"));
    expect(await revokeApple("c", key, down as unknown as typeof fetch)).toBe(false);
    expect(appleKeyFromEnv({ NODE_ENV: "test", APPLE_TEAM_ID: "T" })).toBeNull();
  });
});
