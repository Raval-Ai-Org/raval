// The parts that need a page are in tests/integration/phone-app.spec.ts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openConnectWindow } from "@/lib/connectors/connect-window";
import { nativeAppleCredential, nativeGoogleToken, saveToPhone, shareFromPhone } from "./native";

function fakeShell(over: Record<string, unknown> = {}) {
  const chunks: string[] = [];
  const shell = {
    openBrowser: vi.fn(async () => undefined),
    googleSignIn: vi.fn(async () => ({ idToken: "token" })),
    saveStart: vi.fn(async () => ({ id: "f1" })),
    saveChunk: vi.fn(async ({ data }: { data: string }) => void chunks.push(data)),
    saveEnd: vi.fn(async () => undefined),
    ...over,
  };
  vi.stubGlobal("window", { Capacitor: { Plugins: { Mellox: shell } } });
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Linux; Android 16) MelloxApp/1" });
  return { shell, chunks };
}

afterEach(() => vi.unstubAllGlobals());

describe("saving to the phone", () => {
  it("sends every byte in order", async () => {
    const { shell, chunks } = fakeShell();
    const bytes = new Uint8Array(2_000_001).map((_, i) => i % 251);
    await saveToPhone(new Blob([bytes], { type: "video/mp4" }), "a.mp4");
    expect(shell.saveStart).toHaveBeenCalledWith({ name: "a.mp4", mime: "video/mp4" });
    expect(chunks.length).toBeGreaterThan(1);
    expect(Buffer.from(chunks.join(""), "base64").equals(Buffer.from(bytes))).toBe(true);
  });

  it("shares instead of saving, with an ending other apps understand", async () => {
    const { shell } = fakeShell({ saveStart: vi.fn(async () => ({ id: "f" })) });
    await shareFromPhone(new Blob(["x"], { type: "image/jpeg" }), "mellox-post");
    expect(shell.saveStart).toHaveBeenCalledWith({
      name: "mellox-post.jpg",
      mime: "image/jpeg",
      share: true,
    });
  });

  it("knows a closed share sheet from a saved file", async () => {
    fakeShell();
    expect(await saveToPhone(new Blob(["x"]), "a")).toBe(true);
    fakeShell({ saveEnd: async () => ({ saved: false }) });
    expect(await saveToPhone(new Blob(["x"]), "a")).toBe(false);
  });

  it("throws a half-saved file away", async () => {
    const { shell } = fakeShell({
      saveChunk: async () => {
        throw new Error("full");
      },
    });
    await expect(saveToPhone(new Blob(["x"]), "a")).rejects.toThrow("full");
    expect(shell.saveEnd).toHaveBeenCalledWith({ id: "f1", cancel: true });
  });
});

describe("Google", () => {
  it("treats a closed picker as nothing, and passes real errors on", async () => {
    fakeShell({ googleSignIn: async () => Promise.reject({ code: "CANCELLED" }) });
    expect(await nativeGoogleToken("c", "n")).toBeNull();
    fakeShell({ googleSignIn: async () => Promise.reject(new Error("no account")) });
    await expect(nativeGoogleToken("c", "n")).rejects.toThrow("no account");
  });
});

describe("Apple", () => {
  it("treats a closed sheet as nothing", async () => {
    fakeShell({ appleSignIn: async () => Promise.reject({ code: "CANCELLED" }) });
    expect(await nativeAppleCredential("n")).toBeNull();
    fakeShell(); // an Android shell, or an app from before this
    await expect(nativeAppleCredential("n")).rejects.toThrow(/Update/);
  });
});

describe("connecting an account", () => {
  it("uses the iPhone's own sign-in window when there is one", () => {
    const { shell } = fakeShell({ connect: vi.fn(async () => undefined) });
    openConnectWindow("apps").go("https://provider.example/oauth");
    expect((shell as unknown as { connect: unknown }).connect).toHaveBeenCalledWith({
      url: "https://provider.example/oauth",
    });
    expect(shell.openBrowser).not.toHaveBeenCalled();
  });

  it("opens the provider in the phone's browser", async () => {
    const { shell } = fakeShell();
    const oauth = openConnectWindow("apps");
    expect(oauth.separate).toBe(false);
    oauth.go("https://provider.example/oauth?state=s");
    expect(shell.openBrowser).toHaveBeenCalledWith({
      url: "https://provider.example/oauth?state=s",
    });
  });

  // A pop-up of its own works on the web and does nothing in the app.
  it("never goes around the shared sign-in window", () => {
    const files = readdirSync("src/components", { recursive: true, encoding: "utf8" }).filter((f) =>
      f.endsWith(".tsx"),
    );
    const own = files.filter((f) => {
      const text = readFileSync(join("src/components", f), "utf8");
      return /authorizationUrl/.test(text) && !/openConnectWindow|useConnectWindow/.test(text);
    });
    expect(own).toEqual([]);
  });
});
