import { Check, X } from "lucide-react";
import { MATRIX, MATRIX_COLUMNS, type Cell, type MatrixGroup } from "@/lib/pricing-matrix";
import SkyHeader from "./SkyHeader";
import ZenHead from "./ZenHead";

const isHl = (i: number) => "highlight" in MATRIX_COLUMNS[i];

function Value({ v }: { v: Cell }) {
  if (v === true)
    return (
      <span className="px-yes" role="img" aria-label="Included">
        <Check strokeWidth={2.6} aria-hidden="true" />
      </span>
    );
  if (v === false)
    return (
      <span className="px-no" role="img" aria-label="Not included">
        <X strokeWidth={2.4} aria-hidden="true" />
      </span>
    );
  return <>{v}</>;
}

function GroupRows({ group }: { group: MatrixGroup }) {
  return (
    <>
      <tr className="grp">
        <td>{group.title}</td>
        {MATRIX_COLUMNS.map((c, i) => (
          <td key={c.name} className={isHl(i) ? "hl" : undefined} />
        ))}
      </tr>
      {group.rows.map((r) => (
        <tr key={r.label}>
          <td>{r.label}</td>
          {r.values.map((v, i) => (
            <td key={i} className={isHl(i) ? "hl" : undefined}>
              <Value v={v} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export default function PricingMatrix() {
  return (
    <section id="compare-plans" className="px-section pz-sec">
      <div className="px-inner">
        <ZenHead
          title="Compare plans side by side."
          blurb="See exactly what is included in each plan and find the right fit for your team."
        />
        <div className="px-mx-scroll" data-reveal tabIndex={0} aria-label="Plan comparison table, scrollable">
          <table className="px-mx">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                {MATRIX_COLUMNS.map((c, i) => (
                  <th key={c.name} scope="col" className={isHl(i) ? "hl" : undefined}>
                    <span className="pz-mx-name">{c.name}</span>
                    <small>{c.price}</small>
                    {c.name === "Enterprise" ? (
                      <a href="/demo?interest=scale" className={isHl(i) ? "pz-mx-cta is-dark" : "pz-mx-cta is-plain"}>
                        Book a demo
                      </a>
                    ) : (
                      <a href="https://app.mellox.ai" className={isHl(i) ? "pz-mx-cta is-dark" : "pz-mx-cta is-plain"}>
                        Get started
                      </a>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((g) => (
                <GroupRows key={g.title} group={g} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <SkyHeader />
      {/* the end of the table opens onto a sky with a dandelion hill across the bottom */}
      <div className="pz-hills" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pz-hill pz-hill-l" src="/Home/dandelions.webp" alt="" width={897} height={355} loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pz-hill pz-hill-r" src="/Home/dandelions.webp" alt="" width={897} height={355} loading="lazy" />
      </div>
    </section>
  );
}
