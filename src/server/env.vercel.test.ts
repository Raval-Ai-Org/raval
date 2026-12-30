import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { checkEnv } from "./env";

describe("startup check", () => {
  // 2026-12-30: IMAGE_PROVIDER=vercel stopped the live server from booting.
  it("accepts Vercel as the picture provider", () => {
    const report = checkEnv({ NODE_ENV: "production", IMAGE_PROVIDER: "vercel" });
    expect(report.errors.join("\n")).not.toContain("IMAGE_PROVIDER");
  });
});
