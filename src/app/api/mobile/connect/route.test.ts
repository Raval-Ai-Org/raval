import { describe, expect, it } from "vitest";
import { GET } from "./route";

const ask = (to: string, app = true) =>
  GET(
    new Request(`https://mellox.ai/api/mobile/connect?to=${encodeURIComponent(to)}`, {
      headers: app ? { "x-mellox-app": "1" } : {},
    }),
  );

describe("starting a sign-in from the iPhone app", () => {
  it("marks the browser and goes on to the provider, address intact", () => {
    const to = "https://provider.example/oauth?scope=a+b&redirect_uri=https%3A%2F%2Fmellox.ai%2Fx";
    const response = ask(to);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(to);
    expect(response.headers.get("set-cookie")).toMatch(
      /^__Host-mellox-app-return=1; Path=\/; .*HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("is not a redirect for anyone else", () => {
    expect(ask("https://evil.example", false).status).toBe(400);
    for (const to of ["", "/projects", "http://a.example", "javascript:alert(1)"])
      expect(ask(to).status).toBe(400);
  });
});
