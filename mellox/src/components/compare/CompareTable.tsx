"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { CAPS, CATEGORIES, FMT_SCORE, GROUP_META, MELLOX, totalScore, type Group, type Level } from "@/lib/compare";
import SkyHeader from "../pricing/SkyHeader";
import ZenHead from "../pricing/ZenHead";

const TABS: Record<string, string> = {
  generators: "Content generators",
  suites: "Marketing suites",
  visibility: "AI visibility",
  "agency-os": "Agency platforms",
};

function Value({ level }: { level: Level }) {
  if (level === "f")
    return (
      <span className="px-yes" role="img" aria-label="Full">
        <Check strokeWidth={2.6} aria-hidden="true" />
      </span>
    );
  if (level === "n")
    return (
      <span className="px-no" role="img" aria-label="Not offered or not listed">
        <X strokeWidth={2.4} aria-hidden="true" />
      </span>
    );
  return <span className="cx-partial">Partial</span>;
}

/** The pricing page's side by side table, one kind of tool at a time, closing on the same sky and hills. */
export default function CompareTable() {
  const [tab, setTab] = useState(CATEGORIES[0].id);
  const category = CATEGORIES.find((c) => c.id === tab) ?? CATEGORIES[0];
  const platforms = [MELLOX, ...category.platforms];

  return (
    <section id="compare-plans" className="px-section pz-sec cx-sec">
      <div className="px-inner">
        <ZenHead label="Every capability" title="Compare tools side by side." blurb="Fifteen tools in four kinds, on the same fourteen capabilities." />

        <div className="cx-tabs" role="group" aria-label="Kind of tool">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" aria-pressed={c.id === tab} onClick={() => setTab(c.id)}>
              {TABS[c.id] ?? c.title}
            </button>
          ))}
        </div>
        <p className="cx-gapline" aria-live="polite">
          <b>The gap:</b> {category.gap}
        </p>

        <div className="px-mx-scroll" tabIndex={0} aria-label="Comparison table, scrollable">
          <table className="px-mx cx-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Capability</span>
                </th>
                {platforms.map((p) => (
                  <th key={p.name} scope="col">
                    <span className="pz-mx-name">{p.name.replace(/ \(.*\)/, "")}</span>
                    <small>{FMT_SCORE(totalScore(p.row))} of 14</small>
                    {p.self && (
                      <a href="https://app.mellox.ai" className="pz-mx-cta is-dark">
                        Get started
                      </a>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(GROUP_META) as Group[]).map((g) => (
                <Rows key={g} group={g} rows={platforms.map((p) => p.row)} />
              ))}
            </tbody>
          </table>
        </div>
        <p className="cx-foot">Based on public product pages and pricing. Public API on Mellox is on the Scale plan only, so it is marked partial.</p>
      </div>

      <SkyHeader />
      <div className="pz-hills" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pz-hill pz-hill-l" src="/Home/dandelions.webp" alt="" width={897} height={355} loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pz-hill pz-hill-r" src="/Home/dandelions.webp" alt="" width={897} height={355} loading="lazy" />
      </div>
    </section>
  );
}

function Rows({ group, rows }: { group: Group; rows: string[] }) {
  return (
    <>
      <tr className="grp">
        <td colSpan={rows.length + 1}>{GROUP_META[group].label}</td>
      </tr>
      {CAPS.map((c, i) =>
        c.group === group ? (
          <tr key={c.short}>
            <td>{c.label}</td>
            {rows.map((row, k) => (
              <td key={k}>
                <Value level={row[i] as Level} />
              </td>
            ))}
          </tr>
        ) : null,
      )}
    </>
  );
}
