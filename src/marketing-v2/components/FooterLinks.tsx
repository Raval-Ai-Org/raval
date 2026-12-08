"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

type FooterLink = { label: string; href: string; external?: boolean };

/** A footer column's links: the first few, then "View more" eases the rest open and the same button, now "Hide", stays at the end. */
export default function FooterLinks({
  links,
  shown = 4,
  id,
}: {
  links: FooterLink[];
  shown?: number;
  id: string;
}) {
  const [open, setOpen] = useState(false);
  const long = links.length > shown + 1;
  const first = long ? links.slice(0, shown) : links;
  const rest = long ? links.slice(shown) : [];
  const item = (l: FooterLink) => (
    <li key={l.label}>
      <a href={l.href} {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {l.label}
      </a>
    </li>
  );
  return (
    <>
      <ul>{first.map(item)}</ul>
      {long && (
        <div id={id} className={`ft-extra${open ? " is-open" : ""}`} inert={!open}>
          <ul>{rest.map(item)}</ul>
        </div>
      )}
      {long && (
        <button
          type="button"
          className="ft-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Hide" : "View more"}
          <ChevronDown size={15} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
