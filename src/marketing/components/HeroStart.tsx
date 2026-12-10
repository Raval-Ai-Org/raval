"use client";

import { useState } from "react";
import { appUrlFor } from "@/marketing/lib/app-url";
import "./hero-clean.css";

/** The hero's one action: type a website, get started. The site is passed on to the app (see appUrlFor). */
export default function HeroStart() {
  const [url, setUrl] = useState("");
  return (
    <form
      className="hero-start"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.assign(appUrlFor(url));
      }}
    >
      <input
        type="text"
        inputMode="url"
        autoComplete="url"
        spellCheck={false}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Enter your brand website"
        aria-label="Your website"
      />
      <button type="submit">
        Get started <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
