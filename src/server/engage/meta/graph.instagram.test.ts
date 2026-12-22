import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./config.server", () => ({
  metaConfig: () => ({ appSecret: "facebook-secret", version: "v24.0" }),
}));

const { graphGet, graphPost } = await import("./graph.server");

function capture() {
  const calls: { url: URL; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url: new URL(url), init });
    return new Response(JSON.stringify({ id: "1" }));
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("Instagram Login calls", () => {
  it("go to graph.instagram.com without the Facebook app's proof", async () => {
    const calls = capture();
    await graphGet("me", "token", {}, "instagram");
    await graphGet("me", "token");
    expect(calls[0].url.host).toBe("graph.instagram.com");
    expect(calls[0].url.searchParams.has("appsecret_proof")).toBe(false);
    expect(calls[1].url.host).toBe("graph.facebook.com");
    expect(calls[1].url.searchParams.has("appsecret_proof")).toBe(true);
  });

  it("sends a DM as JSON with nested fields", async () => {
    const calls = capture();
    await graphPost(
      "17/messages",
      "token",
      {
        recipient: JSON.stringify({ id: "9" }),
        messaging_type: "RESPONSE",
        message: JSON.stringify({ text: "Hello" }),
      },
      "instagram",
    );
    expect(JSON.parse(calls[0].init.body as string)).toEqual({
      recipient: { id: "9" },
      message: { text: "Hello" },
    });
  });

  it("keeps a comment reply that looks like JSON as plain words", async () => {
    const calls = capture();
    await graphPost("5/replies", "token", { message: "{not json" }, "instagram");
    expect(JSON.parse(calls[0].init.body as string)).toEqual({ message: "{not json" });
  });
});
