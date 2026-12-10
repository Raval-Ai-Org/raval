import { FMT_SCORE, HONESTY, MELLOX, ALL_COMPETITORS, STACK, WINS, totalScore } from "@/marketing/lib/compare";
import ZenHead from "../pricing/ZenHead";

/** "from $29" reads as a small "from" before a big "$29". */
function Price({ value }: { value: string }) {
  const [, lead, amount] = value.match(/^(.*?)(\$.*)$/) ?? ["", "", value];
  return (
    <>
      {lead && <em>{lead.trim()}</em>}
      <span>{amount}</span>
    </>
  );
}

/** After the table: the score race, why teams pick Mellox, the price sum, and what we do not win. */
export default function CompareReasons() {
  const scores = [MELLOX, ...ALL_COMPETITORS]
    .map((p) => ({ p, total: totalScore(p.row) }))
    .sort((a, b) => b.total - a.total);

  return (
    <>
      <section id="coverage" className="cx-block">
        <ZenHead label="Coverage" title="How much of the job each tool covers." blurb="Out of fourteen capabilities. Full counts as one, partial as half." />
        <ol className="cx-race" data-reveal>
          {scores.map(({ p, total }) => (
            <li key={p.name} className={p.self ? "self" : undefined}>
              <span>{p.name}</span>
              <i aria-hidden="true">
                <u style={{ width: `${(total / 14) * 100}%` }} />
              </i>
              <b>{FMT_SCORE(total)}</b>
            </li>
          ))}
        </ol>
      </section>

      <section id="how-we-win" className="cx-block">
        <ZenHead label="How Mellox wins" title="Four reasons teams pick Mellox." blurb="Not by out-featuring every specialist, but by owning the work none of them are built to serve." />
        <ol className="cx-reasons">
          {WINS.map((w) => (
            <li key={w.n} data-reveal>
              <b>{w.n}</b>
              <h3>{w.title}</h3>
              <p>{w.move}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="cx-block">
        <ZenHead label="The price" title="Two tools, or one workspace." blurb="What it costs to see how AI describes you and also write the fix." />
        <div className="cx-sum" data-reveal>
          {STACK.rows.map((r, i) => (
            <div key={r.tool} className="cx-term">
              {i > 0 && <span className="cx-op">+</span>}
              <b>
                <Price value={r.price} />
              </b>
              <span>{r.tool}</span>
              <small>{r.job}</small>
            </div>
          ))}
          <div className="cx-term">
            <span className="cx-op">=</span>
            <b className="cx-strike">
              <Price value={STACK.total} />
            </b>
            <span>Two logins</span>
            <small>No shared brand memory</small>
          </div>
          <div className="cx-term cx-us">
            <b>{STACK.mellox}</b>
            <span>Mellox Starter</span>
            <small>One place, a month</small>
          </div>
        </div>
        <p className="cx-foot">Competitor prices are public list prices per month and change often. Check each vendor.</p>
      </section>

      <section className="cx-block">
        <ZenHead label="Being honest" title="Where we do not win." blurb="Worth knowing before you choose." />
        <ul className="cx-honest-cols">
          {HONESTY.map((h) => (
            <li key={h.title} data-reveal>
              <h3>{h.title}</h3>
              <p>{h.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
