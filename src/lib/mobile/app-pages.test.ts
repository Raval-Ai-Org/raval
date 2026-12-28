import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_SEGMENTS,
  appReturnAddress,
  isMelloxAppAgent,
  openInAppHref,
  opensInApp,
  returnToAppPage,
  strandedReturn,
} from "./app-pages";

const PHONE = "Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/143.0 Mobile Safari/537.36";
const APP = `${PHONE} MelloxApp/1`;

const folders = (dir: string) =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !/^[(.]/.test(entry.name))
    .map((entry) => entry.name);

describe("phone app pages", () => {
  it("knows the shell by its agent only", () => {
    expect(isMelloxAppAgent(APP)).toBe(true);
    expect(isMelloxAppAgent(PHONE)).toBe(false);
    expect(isMelloxAppAgent(null)).toBe(false);
  });

  it("opens every app section", () => {
    // A new folder in src/app fails here until it is listed in APP_SEGMENTS.
    const app = folders("src/app").filter(
      (name) =>
        !name.endsWith("-lab") && !["api", "sitemap.xml", "health", "integrations"].includes(name),
    );
    expect(app.filter((name) => !opensInApp(`/${name}`))).toEqual([]);
  });

  it("never opens the website, where plans are sold", () => {
    const legal = ["privacy", "terms", "cookies", "safety", "data-deletion"];
    const website = folders("src/app/(marketing)").filter((name) => !legal.includes(name));
    expect(website).toContain("pricing");
    expect(website.filter((name) => opensInApp(`/${name}`))).toEqual([]);
    expect(opensInApp("/")).toBe(false);
    for (const name of legal) expect(opensInApp(`/${name}`)).toBe(true);
    expect(opensInApp("/integrations/google/callback")).toBe(true);
    expect(APP_SEGMENTS).not.toContain("pricing");
  });
});

describe("a sign-in that came back to the phone's browser", () => {
  const base = { agent: PHONE, signedIn: false, stay: false };
  it.each([
    "/api/integrations/meta/callback",
    "/api/integrations/meta/instagram-callback",
    "/api/integrations/slack/oauth/callback",
    "/app/social/connected",
  ])("offers the app on %s", (pathname) => {
    expect(strandedReturn({ ...base, pathname })).toBe(true);
  });

  it("leaves everyone else alone", () => {
    const pathname = "/api/integrations/meta/callback";
    expect(strandedReturn({ ...base, pathname, signedIn: true })).toBe(false);
    expect(strandedReturn({ ...base, pathname, stay: true })).toBe(false);
    expect(strandedReturn({ ...base, pathname, agent: APP })).toBe(false);
    expect(strandedReturn({ ...base, pathname, agent: "Mozilla/5.0 (Windows NT 10.0)" })).toBe(
      false,
    );
    expect(strandedReturn({ ...base, pathname: "/login" })).toBe(false);
  });

  it("hands an iPhone sign-in back to the app, whole", () => {
    const url = new URL("https://mellox.ai/api/integrations/meta/callback?code=a%2Bb&state=s");
    const agent = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1";
    const back = appReturnAddress({ url, agent, marked: true })!;
    expect(back.startsWith("ai.mellox.app://return?")).toBe(true);
    expect(new URL(back).searchParams.get("to")).toBe(
      "/api/integrations/meta/callback?code=a%2Bb&state=s",
    );
    expect(appReturnAddress({ url, agent, marked: false })).toBeNull();
    expect(appReturnAddress({ url, agent: APP, marked: true })).toBeNull();
    const elsewhere = new URL("https://mellox.ai/projects");
    expect(appReturnAddress({ url: elsewhere, agent, marked: true })).toBeNull();
  });

  it("keeps the whole address and can't be broken out of", () => {
    const url = new URL(
      'https://mellox.ai/api/integrations/meta/callback?code=a%22b&state=s"><script>',
    );
    expect(openInAppHref(url)).toContain(
      "intent://mellox.ai/api/integrations/meta/callback?code=a%22b",
    );
    expect(openInAppHref(url)).toContain("package=ai.mellox.app");
    expect(returnToAppPage(url)).not.toContain("<script>");
  });
});
