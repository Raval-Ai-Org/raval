"use client";

// The page's side of the phone app (mobile/, ADR-0054): what Mellox asks the
// shell for. In a normal browser `isNativeApp()` is false and only the phone look
// (`usePhoneStyle`), which narrow browser windows share, does anything.
import { useSyncExternalStore } from "react";
import { isMelloxAppAgent } from "./app-pages";

type Shell = {
  /** `top` and `bottom` (iPhone): the strips by the clock and the home bar. */
  setBars?(options: { dark: boolean; top?: string; bottom?: string }): Promise<unknown>;
  openBrowser(args: { url: string }): Promise<void>;
  /** iPhone: a provider's sign-in in Apple's own window, which comes back by itself. */
  connect?(args: { url: string }): Promise<void>;
  googleSignIn(args: { clientId: string; nonce: string }): Promise<{ idToken: string }>;
  /** iPhone only. `code` lets the server end Apple's side when the account is deleted. */
  appleSignIn?(args: { nonce: string }): Promise<AppleCredential>;
  /** `share` (Android): `saveEnd` opens the share sheet instead of saving. */
  saveStart(args: { name: string; mime: string; share?: boolean }): Promise<{ id: string }>;
  saveChunk(args: { id: string; data: string }): Promise<void>;
  /** iPhone answers `saved: false` when the person closed the share sheet. */
  saveEnd(args: { id: string; cancel?: boolean }): Promise<{ saved?: boolean } | void>;
  print?(args: { html: string; name: string }): Promise<void>;
};

export type AppleCredential = { idToken: string; name: string; code: string };

declare global {
  interface Window {
    Capacitor?: { Plugins?: { Mellox?: Shell } };
    /** Asked by the shell's Back button. True when the page dealt with it. */
    __melloxBack?: () => boolean;
  }
}

export function isNativeApp(): boolean {
  return typeof navigator !== "undefined" && isMelloxAppAgent(navigator.userAgent);
}

const never = () => () => undefined;

/** False on the server and the first paint, so hydration always matches. */
export function useNativeApp(): boolean {
  return useSyncExternalStore(never, isNativeApp, () => false);
}

export type PhoneStyle = "android" | "ios";

/** A browser this narrow wears the phone look too. Same query as PRE_HYDRATE. */
export const PHONE_WIDTH = "(max-width: 767px)";

function onPhoneWidth(changed: () => void) {
  // PRE_HYDRATE asked first, so `data-app` is already right when this is heard.
  const small = window.matchMedia(PHONE_WIDTH);
  small.addEventListener("change", changed);
  return () => small.removeEventListener("change", changed);
}

/**
 * Whose look Mellox wears: always one in the phone app, one in a phone-width
 * browser, null on anything wider. Set before paint (src/app/layout.tsx). For
 * what only the app may do (no prices, its own sign-in) ask `useNativeApp`.
 */
export function usePhoneStyle(): PhoneStyle | null {
  return useSyncExternalStore(
    onPhoneWidth,
    () => (document.documentElement.dataset.app as PhoneStyle | undefined) ?? null,
    () => null,
  );
}

/** CSS colours laid over each other, as "#rrggbb"; any notation the browser knows. */
function blend(...colours: string[]): string | undefined {
  const paint = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
  const brush = paint.getContext("2d");
  if (!brush) return undefined;
  for (const colour of colours) {
    brush.fillStyle = colour;
    brush.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = brush.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** Behind a sheet or an alert the whole screen dims, not only the page's part of it. */
function dimmed(): { top?: string; bottom?: string } {
  const open = (what: string) =>
    [...document.querySelectorAll(`body > ${what}:not([data-state="closed"])`)].at(-1);
  const scrim = open("[data-scrim]");
  if (!scrim) return {};
  const page = getComputedStyle(document.documentElement).getPropertyValue("--ds-frame-bg");
  const top = blend(page, getComputedStyle(scrim).backgroundColor);
  const sheet = open("[data-phone-sheet]");
  return { top, bottom: sheet ? blend(getComputedStyle(sheet).backgroundColor) : top };
}

/** Colour the phone's own status and navigation bars like the page; returns the stop. */
export function followTheme(): () => void {
  const root = document.documentElement;
  let last = "";
  const apply = () => {
    const bars = {
      dark: root.classList.contains("dark"),
      ...(root.dataset.app === "ios" ? dimmed() : {}),
    };
    const next = JSON.stringify(bars);
    if (next === last) return;
    last = next;
    // An app older than this call keeps the phone's own colours.
    void Promise.resolve(window.Capacitor?.Plugins?.Mellox?.setBars?.(bars)).catch(() => undefined);
  };
  apply();
  const watch = new MutationObserver(apply);
  watch.observe(root, { attributeFilter: ["class"] });
  // Sheets, alerts and pop-ups are all added at the end of the page.
  watch.observe(document.body, { childList: true });
  return () => watch.disconnect();
}

function shell(): Shell {
  const plugin = window.Capacitor?.Plugins?.Mellox;
  if (!plugin) throw new Error("Update the Mellox app and try again.");
  return plugin;
}

export function openInBrowser(url: string): Promise<void> {
  return shell().openBrowser({ url });
}

/** A provider's sign-in, which has to happen outside the app's own page. */
export function openSignIn(url: string): Promise<void> {
  const phone = shell();
  return phone.connect ? phone.connect({ url }) : phone.openBrowser({ url });
}

async function unlessClosed<T>(ask: () => Promise<T>): Promise<T | null> {
  try {
    return await ask();
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "CANCELLED") return null;
    throw error;
  }
}

/** The phone's Google account picker; null when the person closed it. */
export function nativeGoogleToken(clientId: string, nonce: string): Promise<string | null> {
  return unlessClosed(async () => (await shell().googleSignIn({ clientId, nonce })).idToken);
}

export function hasAppleSignIn(): boolean {
  return isNativeApp() && Boolean(window.Capacitor?.Plugins?.Mellox?.appleSignIn);
}

/** The iPhone's own Apple sheet; null when the person closed it. */
export function nativeAppleCredential(nonce: string): Promise<AppleCredential | null> {
  return unlessClosed(async () => {
    const ask = shell().appleSignIn;
    if (!ask) throw new Error("Update the Mellox app and try again.");
    return ask({ nonce });
  });
}

/** A multiple of three, so the base64 pieces join without padding. */
const CHUNK = 3 * 256 * 1024;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/**
 * Photos go to the gallery, everything else to Downloads (Android) or the share
 * sheet (iPhone). False when the person closed that sheet.
 */
export function saveToPhone(blob: Blob, name: string): Promise<boolean> {
  return handOver(blob, name);
}

const ENDINGS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
};

/** Android's share sheet; its web view has no `navigator.share`. */
export async function shareFromPhone(blob: Blob, name: string): Promise<void> {
  // Other apps go by the ending, so a file never leaves without one.
  const ending = /\.\w{2,5}$/.test(name) ? "" : (ENDINGS[blob.type.split(";")[0]] ?? "");
  await handOver(blob, name + ending, { share: true });
}

/** The phone's print screen, which also saves as PDF. A web view's own print() does nothing. */
export async function printFromPhone(html: string, name: string): Promise<void> {
  const phone = shell();
  if (!phone.print) throw new Error("Update the Mellox app and try again.");
  await phone.print({ html, name });
}

async function handOver(blob: Blob, name: string, extra?: { share: true }): Promise<boolean> {
  const plugin = shell();
  const mime = (blob.type || "application/octet-stream").split(";")[0];
  const { id } = await plugin.saveStart({ name, mime, ...extra });
  try {
    for (let at = 0; at < blob.size; at += CHUNK) {
      const piece = new Uint8Array(await blob.slice(at, at + CHUNK).arrayBuffer());
      await plugin.saveChunk({ id, data: toBase64(piece) });
    }
    return (await plugin.saveEnd({ id }))?.saved !== false;
  } catch (error) {
    await plugin.saveEnd({ id, cancel: true }).catch(() => undefined);
    throw error;
  }
}

/** Windows, menus and pop-ups that Escape closes; the newest is the last one. */
const LAYERS =
  '[role="dialog"]:not([data-state="closed"]),[role="alertdialog"]:not([data-state="closed"]),[role="menu"][data-state="open"],[role="listbox"][data-state="open"]';

/**
 * Back on a phone closes what is open, one step at a time. Escape already means
 * exactly that almost everywhere in the app, so Back presses it. A hand-made
 * window that Escape doesn't close marks its own close button `data-back`.
 */
export function closeTopLayer(): boolean {
  const open = document.querySelectorAll<HTMLElement>(LAYERS);
  const top = open[open.length - 1];
  if (!top) return false;
  const close = top.querySelector<HTMLElement>("[data-back]");
  if (close) {
    close.click();
    return true;
  }
  const inside = document.activeElement;
  (inside && top.contains(inside) ? inside : top).dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      bubbles: true,
      cancelable: true,
    }),
  );
  return true;
}

/**
 * Android's web view can't save a `blob:` link. Remember each blob while its
 * link is alive, and hand a clicked download to the phone instead. One place,
 * so every existing Download button works unchanged.
 */
export function installNativeApp(on: {
  saved: () => void;
  failed: (error: unknown) => void;
}): () => void {
  const blobs = new Map<string, Blob>();
  const create = URL.createObjectURL;
  const revoke = URL.revokeObjectURL;
  URL.createObjectURL = (source: Blob | MediaSource) => {
    const url = create.call(URL, source);
    if (source instanceof Blob) blobs.set(url, source);
    return url;
  };
  URL.revokeObjectURL = (url: string) => {
    blobs.delete(url);
    revoke.call(URL, url);
  };
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a[download]");
    const blob = link instanceof HTMLAnchorElement ? blobs.get(link.href) : undefined;
    if (!blob) return;
    event.preventDefault();
    saveToPhone(blob, (link as HTMLAnchorElement).download || "mellox-file").then(
      (saved) => (saved ? on.saved() : undefined),
      on.failed,
    );
  };
  document.addEventListener("click", onClick, true);
  // The app is one window. A new one would replace the screen the person is on
  // (a blank one shows nothing at all), so an address opens in the phone's
  // browser and the caller hears "blocked", which every caller handles.
  const open = window.open;
  window.open = (target?: string | URL) => {
    const url = target ? new URL(String(target), window.location.href).href : "";
    if (/^https?:/.test(url)) void openInBrowser(url).catch(on.failed);
    return null;
  };
  window.__melloxBack = closeTopLayer;
  return () => {
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    document.removeEventListener("click", onClick, true);
    window.open = open;
    delete window.__melloxBack;
  };
}
