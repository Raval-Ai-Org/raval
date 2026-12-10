import { Check, Minus, X } from "lucide-react";
import { FMT_SCORE, HEAD_TO_HEAD, totalScore, type Level } from "@/marketing/lib/compare";
import "@/marketing/components/pricing/pricing-zen.css";

const NOTE = ["The AI marketing team", "Free brand assets from Google", "AI visibility platform", "AI writing suite"];
const MARK = { f: Check, p: Minus, n: X };
const WORD: Record<Level, string> = { f: "Full", p: "Partial", n: "Not offered" };

/** The pricing page's opening, used for the head to head: sky, heading, and four tools in one glass frame. */
export default function CompareHero() {
  const { columns, rows, rowsBy } = HEAD_TO_HEAD;
  const price = rows.find((r) => "text" in r && r.text)?.text as string[];
  // price and the free plan row are told by the big number above
  const features = rows.filter((r) => !("text" in r) && r.label !== "Permanently free plan");

  return (
    <section className="pz-sky" aria-labelledby="cx-title">
      <div className="pz-clouds" aria-hidden="true" />
      <div className="pz-head">
        <p className="pz-pill">Compare</p>
        <h1 id="cx-title">Where Mellox AI wins, and where it does not</h1>
        <p className="pz-lede">The three names buyers ask about most, on the points that decide the choice. Scored honestly.</p>
      </div>

      <div className="pz-stack">
        <div className="pz-switch pz-tab">
          <span className="is-on">Head to head</span>
        </div>
        <div className="pz-frame">
          <div className="pz-plans">
            {columns.map((name, c) => (
              <article key={name} className={`pz-card${c === 0 ? " is-featured" : ""}`} data-reveal style={{ transitionDelay: `${c * 90}ms` }}>
                <div className="pz-top">
                  <h2 className="cx-name">{name}</h2>
                </div>
                <p className="pz-tag">{NOTE[c]}</p>
                <div className="pz-price">
                  <span className="pz-now">{price[c]}</span>
                  <span className="pz-per">/month</span>
                </div>
                <p className="cx-entry">Entry price</p>
                <div className="cx-score">
                  <b>{FMT_SCORE(totalScore(rowsBy[c]))}</b> of 14 capabilities
                </div>
                <ul className="pz-feats">
                  {features.map((r) => {
                    const level: Level = "levels" in r && r.levels ? r.levels[c] : (rowsBy[c][r.cap as number] as Level);
                    const Icon = MARK[level];
                    return (
                      <li key={r.label} className={`cx-${level}`}>
                        <span className="pz-tick" role="img" aria-label={WORD[level]}>
                          <Icon strokeWidth={2.6} aria-hidden="true" />
                        </span>
                        <span>{r.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
          <p className="pz-foot">
            <span>Tick: full</span>
            <i aria-hidden="true" />
            <span>Dash: partial or limited</span>
            <i aria-hidden="true" />
            <span>Cross: not offered or not listed</span>
          </p>
        </div>
      </div>
    </section>
  );
}
