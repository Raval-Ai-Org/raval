import type { ReactNode } from "react";

/** A centred section heading in the home page style: a pill, a big title and one muted line. */
export default function ZenHead({ icon, label, title, blurb }: { icon?: ReactNode; label?: string; title: string; blurb: string }) {
  return (
    <div className="pz-sechead" data-reveal>
      {label && (
        <span className="pz-sec-pill">
          {icon}
          {label}
        </span>
      )}
      <h2>{title}</h2>
      <p>{blurb}</p>
    </div>
  );
}
