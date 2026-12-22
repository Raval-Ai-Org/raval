"use client";

import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flushSync } from "react-dom";
import { isWeakDevice, prefersReducedMotion } from "@/marketing/lib/motion";
import "./sky-dark.css";
import "./night-pages.css";

/**
 * The website's day, evening and night (the home hero in sky-dark.css, every other page in night-pages.css). It follows the device's dark mode until a person presses the sun / moon
 * switch, which is remembered. In dark mode the clock picks the light: evening around dawn and dusk, else night.
 * The result is <html data-sky="dusk|night"> (no attribute = day); "mx-sky" tells the page it changed.
 */

const KEY = "mx-sky";

// runs before the first paint, so a dark-mode visitor never sees a flash of daylight (same rule as apply below)
const FIRST_PAINT = `try{var s=localStorage.getItem('${KEY}'),d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches,h=new Date().getHours();if(d)document.documentElement.setAttribute('data-sky',(h>=5&&h<8)||(h>=16&&h<20)?'dusk':'night')}catch(e){}`;

const lightNow = () => {
  const h = new Date().getHours();
  return (h >= 5 && h < 8) || (h >= 16 && h < 20) ? "dusk" : "night";
};

/** The browser's own bars (phones) take the page's colour. */
function tintBars(dark: boolean) {
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", dark ? "#050706" : "#ffffff"));
}

function apply(dark: boolean) {
  const root = document.documentElement;
  if (dark) root.setAttribute("data-sky", lightNow());
  else root.removeAttribute("data-sky");
  tintBars(dark);
  window.dispatchEvent(new Event(KEY));
}

const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Fetches and decodes the other sky's artwork, so the switch never uncovers a half-loaded picture. */
let warmed: { dark: boolean; done: Promise<unknown> } | null = null;
function warm(dark: boolean) {
  if (warmed?.dark === dark) return warmed.done;
  const small = window.matchMedia("(max-width: 760px)").matches ? "-m" : "";
  const time = dark ? `-${lightNow()}` : "";
  const files = document.querySelector(".sky-hills")
    ? [`hills${time}${small}.avif`, `meadow${time}${small}.webp`]
    : [];
  const done = Promise.all(
    files.map((f) => {
      const img = new Image();
      img.src = `/Home/scene/${f}`;
      return img.decode().catch(() => undefined);
    }),
  );
  warmed = { dark, done };
  return done;
}

export default function SkyTheme() {
  const path = usePathname();
  useEffect(() => {
    // the first-paint script marks a page loaded directly; this also covers arriving from inside the app
    document.documentElement.classList.add("mx-site");
    return () => document.documentElement.classList.remove("mx-site");
  }, []);
  // a new page brings its own theme-color tag
  useEffect(() => tintBars(document.documentElement.hasAttribute("data-sky")), [path]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => apply(stored() ? stored() === "dark" : mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />;
}

export function SkySwitch() {
  const ready = () => void warm(!document.documentElement.hasAttribute("data-sky"));
  const toggle = async () => {
    const root = document.documentElement;
    if (root.classList.contains("sky-switching")) return; // one press at a time
    const dark = !root.hasAttribute("data-sky");
    try {
      localStorage.setItem(KEY, dark ? "dark" : "day");
    } catch {
      // private mode: the choice lasts for this visit
    }
    // everything changes in the same frame (sky-dark.css turns each part's own fade off meanwhile)
    root.classList.add("sky-switching");
    const finish = () => requestAnimationFrame(() => root.classList.remove("sky-switching"));
    // wait a moment for the other sky's pictures, never long enough to feel stuck
    await Promise.race([warm(dark), new Promise((r) => setTimeout(r, 280))]);
    const site = document.querySelector(".marketing-v2");
    const plain =
      !document.startViewTransition ||
      prefersReducedMotion() ||
      isWeakDevice() ||
      site?.hasAttribute("data-lite");
    if (plain) {
      apply(dark);
      return finish();
    }
    // one soft cross-fade of the finished page
    const change = document.startViewTransition(() => flushSync(() => apply(dark)));
    change.ready.catch(() => {}); // skipped on a resize: the change still happens
    change.finished.then(finish, finish);
  };

  return (
    <button
      type="button"
      className="sky-switch"
      onClick={toggle}
      onPointerEnter={ready}
      onFocus={ready}
      aria-label="Switch between day and night"
      title="Day / night"
    >
      <Sun className="is-sun" size={18} aria-hidden="true" />
      <Moon className="is-moon" size={18} aria-hidden="true" />
    </button>
  );
}
