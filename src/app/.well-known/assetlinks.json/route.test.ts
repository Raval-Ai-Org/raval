import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const PLAY = Array(32).fill("AB").join(":");
const prints = async () => (await GET().json())[0].target.sha256_cert_fingerprints as string[];

describe("the Android app's return links", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("always trusts the app Mellox signs itself", async () => {
    vi.stubEnv("ANDROID_APP_CERT_SHA256", "");
    const [own, ...rest] = await prints();
    expect(own).toMatch(/^27:36:80:8D:.*:97$/);
    expect(rest).toEqual([]);
  });

  it("adds Google Play's key, and drops anything malformed", async () => {
    vi.stubEnv("ANDROID_APP_CERT_SHA256", ` ${PLAY.toLowerCase()} ,nonsense`);
    expect((await prints()).slice(1)).toEqual([PLAY]);
  });
});
