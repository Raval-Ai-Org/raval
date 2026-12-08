import type { ReactNode } from "react";
import ZenHead from "./ZenHead";

/** Section heading on the inner pages: the same badge, title and line as everywhere else. */
export default function SectionHead({ icon, label, title, blurb }: { icon: ReactNode; label: string; title: string; blurb: string }) {
  return <ZenHead icon={icon} label={label} title={title} blurb={blurb} />;
}
