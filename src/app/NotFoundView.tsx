"use client";

import "@/styles.css";
import Link from "next/link";
import { useEffect } from "react";

import { Mox } from "@/components/brand/mox/Mox";

export default function NotFound() {
  // Inject noindex + a safe canonical at runtime so unmatched URLs never
  // become indexable and never claim to be another page.
  useEffect(() => {
    let cancelled = false;
    const apply = () => {
      if (cancelled) return;
      const ensure = (selector: string, create: () => HTMLElement) => {
        let el = document.head.querySelector(selector) as HTMLElement | null;
        if (!el) {
          el = create();
          document.head.appendChild(el);
        }
        return el;
      };
      const robots = ensure('meta[name="robots"][data-nf="1"]', () => {
        const m = document.createElement("meta");
        m.setAttribute("name", "robots");
        m.setAttribute("data-nf", "1");
        return m;
      });
      robots.setAttribute("content", "noindex,nofollow");
      // Remove any pre-existing canonical so we don't self-attribute this 404
      // to another route's URL.
      document.head.querySelectorAll('link[rel="canonical"]').forEach((n) => n.remove());
      document.title = "Page not found · Mellox AI";
    };
    apply();
    const t1 = setTimeout(apply, 100);
    const t2 = setTimeout(apply, 500);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <Mox pose="face" size={120} alt="" priority />
        <h1 className="mt-6 text-7xl font-bold gradient-text">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This page doesn&apos;t exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/projects"
            className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Open your projects
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium underline-offset-4 hover:underline"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
