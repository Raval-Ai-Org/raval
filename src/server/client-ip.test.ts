import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { clientIp } from "./client-ip";

const from = (headers: Record<string, string>) =>
  clientIp(new Request("https://mellox.test/", { headers }));

describe("clientIp", () => {
  it("trusts the proxy's own header over one the caller can start", () => {
    expect(from({ "x-real-ip": "198.51.100.7", "x-forwarded-for": "1.2.3.4, 198.51.100.7" })).toBe(
      "198.51.100.7",
    );
  });
  it("falls back to the first forwarded address", () => {
    expect(from({ "x-forwarded-for": "2001:db8::1, 10.0.0.1" })).toBe("2001:db8::1");
  });
  it("ignores a value that isn't an address", () => {
    expect(from({ "x-real-ip": "not-an-ip" })).toBeNull();
    expect(from({})).toBeNull();
  });
});
