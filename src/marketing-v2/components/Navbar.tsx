"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./navbar.css";

const APP_URL = "/signup";
const LOGIN_URL = "/login";

type Child = { label: string; hint: string; href: string; group?: string };
type NavLink = { label: string; href: string; children?: Child[] };

// Five items in the bar: three menus and two plain links. Everything else lives inside the menus.
const links: NavLink[] = [
  {
    label: "Product",
    href: "/features/brand-dna",
    children: [
      {
        label: "Features",
        hint: "Meet Mox and everything Mellox does",
        href: "/features/brand-dna",
      },
      {
        label: "Integrations",
        hint: "Claude, ChatGPT, Slack, Notion, Canva",
        href: "/integrations",
      },
    ],
  },
  {
    label: "Use cases",
    href: "/use-cases/agencies",
    children: [
      { label: "Agencies", hint: "Every client, one command deck", href: "/use-cases/agencies" },
      {
        label: "Startups",
        hint: "A marketing team without hiring one",
        href: "/use-cases/startups",
      },
      { label: "Businesses", hint: "One shared workspace", href: "/use-cases/in-house-teams" },
    ],
  },
  { label: "Pricing", href: "/pricing" },
  {
    label: "Resources",
    href: "/docs",
    children: [
      { group: "Learn", label: "Docs and FAQ", hint: "Guides and answers", href: "/docs" },
      { group: "Learn", label: "Blog", hint: "Guides and ideas", href: "/blog" },
      { group: "Learn", label: "Changelog", hint: "What's new", href: "/changelog" },
      { group: "Learn", label: "Compare", hint: "Mellox next to other tools", href: "/compare" },
      {
        group: "More",
        label: "Security and trust",
        hint: "How we protect your data",
        href: "/security",
      },
      { group: "More", label: "Contact", hint: "Message the team", href: "/contact" },
    ],
  },
  { label: "About", href: "/about" },
];

function Menu({ link }: { link: NavLink }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <li
      ref={ref}
      className="nb-item"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="nb-link"
      >
        {link.label}
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={open ? "is-open" : undefined}
        />
      </button>

      {/* the padding on top keeps the hover bridge between the trigger and the panel */}
      <div className={`nb-drop${open ? " is-open" : ""}`}>
        <ul role="menu" className="nb-panel">
          {link.children!.map((c, i, all) => {
            // show a group heading only where the group changes from the previous item
            const heading = c.group && c.group !== all[i - 1]?.group ? c.group : null;
            return (
              <li key={c.href} role="none">
                {heading && <p className="nb-group">{heading}</p>}
                <Link
                  role="menuitem"
                  href={c.href}
                  onClick={() => setOpen(false)}
                  className="nb-sub"
                >
                  <span>{c.label}</span>
                  <small>{c.hint}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const close = () => {
    setOpen(false);
    setExpanded(null);
  };

  return (
    <header className="nb">
      <div className="nb-bar">
        <Link href="/" aria-label="Mellox AI home" className="nb-brand">
          <Image
            src="/brand/mark-lime.svg"
            alt=""
            width={38}
            height={20}
            priority
            className="nb-mark nb-mark-lime"
          />
          <Image
            src="/brand/mark-green.svg"
            alt=""
            width={38}
            height={20}
            priority
            className="nb-mark nb-mark-green"
          />
          <span>Mellox AI</span>
        </Link>

        <nav aria-label="Primary" className="nb-nav">
          <ul>
            {links.map((l) =>
              l.children ? (
                <Menu key={l.label} link={l} />
              ) : (
                <li key={l.href} className="nb-item">
                  <Link href={l.href} className="nb-link">
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="nb-right">
          <a href={LOGIN_URL} className="nb-login">
            Log in
          </a>
          <Link href="/demo" className="nb-ghost">
            Book a demo
          </Link>
          <a href={APP_URL} className="nb-cta">
            Get started
          </a>
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => (open ? close() : setOpen(true))}
            className="nb-burger"
          >
            <span className={open ? "is-x1" : undefined} />
            <span className={open ? "is-x2" : undefined} />
            <span className={open ? "is-x3" : undefined} />
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Mobile" data-lenis-prevent className="nb-mobile">
          <ul>
            {links.map((l) =>
              l.children ? (
                <li key={l.label}>
                  <button
                    type="button"
                    aria-expanded={expanded === l.label}
                    onClick={() => setExpanded((v) => (v === l.label ? null : l.label))}
                    className="nb-m-row"
                  >
                    {l.label}
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={expanded === l.label ? "is-open" : undefined}
                    />
                  </button>
                  {expanded === l.label && (
                    <ul className="nb-m-sub">
                      {l.children.map((c) => (
                        <li key={c.href}>
                          <Link href={c.href} onClick={close}>
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ) : (
                <li key={l.href}>
                  <Link href={l.href} onClick={close} className="nb-m-row">
                    {l.label}
                  </Link>
                </li>
              ),
            )}
            <li className="nb-m-actions">
              <a href={LOGIN_URL} onClick={close} className="nb-ghost">
                Log in
              </a>
              <Link href="/demo" onClick={close} className="nb-ghost">
                Book a demo
              </Link>
              <a href={APP_URL} onClick={close} className="nb-cta">
                Get started
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
