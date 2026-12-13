"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { flushSync } from "react-dom";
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

function apply(dark: boolean) {
  const h = new Date().getHours();
  const root = document.documentElement;
  if (dark) root.setAttribute("data-sky", (h >= 5 && h < 8) || (h >= 16 && h < 20) ? "dusk" : "night");
  else root.removeAttribute("data-sky");
  window.dispatchEvent(new Event(KEY));
}

const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export default function SkyTheme() {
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
  const toggle = () => {
    const dark = !document.documentElement.hasAttribute("data-sky");
    try {
      localStorage.setItem(KEY, dark ? "dark" : "day");
    } catch {
      // private mode: the choice lasts for this visit
    }
    // one soft cross-fade from day to night where the browser can
    if (document.startViewTransition) document.startViewTransition(() => flushSync(() => apply(dark))).ready.catch(() => {}); // skipped on a resize: the change still happens
    else apply(dark);
  };

  return (
    <button type="button" className="sky-switch" onClick={toggle} aria-label="Switch between day and night" title="Day / night">
      <Sun className="is-sun" size={18} aria-hidden="true" />
      <Moon className="is-moon" size={18} aria-hidden="true" />
    </button>
  );
}
