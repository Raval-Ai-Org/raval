import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/server/env", () => ({ getAppUrl: () => "https://mellox.test" }));
import { GET } from "./route";

// Behind the host's proxy the request carries the server's own address.
const open = (code: string) =>
  GET(new Request(`https://0.0.0.0:8080/r/${code}`), { params: Promise.resolve({ code }) });

describe("GET /r/<code>", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends the visitor to sign up on the public site, never the server's address", async () => {
    const response = await open("abc123");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://mellox.test/signup");
    expect(response.headers.get("set-cookie")).toContain("mellox_ref=ABC123");
  });

  it("keeps no cookie for a code that can't be real", async () => {
    const response = await open("no");
    expect(response.headers.get("location")).toBe("https://mellox.test/signup");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
