import { EXISTING_CONNECTORS, NEW_CONNECTORS } from "@/lib/mellox2";

/* "Connects to the tools you already use": every connector from the Mellox 2.0 brief, as a quiet logo grid.
   Live connectors show what Mellox does with them, upcoming ones are marked, and the ones that were already live
   sit in a row at the end. Content comes from lib/mellox2.tsx (also used on the integrations page).
   Needs the `.px` wrapper for its tokens and its scroll reveal. */

type Item = { name: string; logo?: string; image?: string };

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
}

function Mark({ it, size = 30 }: { it: Item; size?: number }) {
  return (
    <span className={`wc-mark${it.image ? " wc-art" : ""}`} style={{ width: size + 14, height: size + 14 }} title={it.name}>
      {it.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={it.image} alt="" width={size} height={size} loading="lazy" />
      ) : it.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/llms/${it.logo}.svg`} alt="" width={size} height={size} loading="lazy" />
      ) : (
        <b aria-hidden="true">{initials(it.name)}</b>
      )}
    </span>
  );
}

const live = NEW_CONNECTORS.filter((c) => c.status === "live");
const soon = NEW_CONNECTORS.filter((c) => c.status === "soon");

// The five social networks share one line in the brief, so they share one tile.
const SOCIAL = ["Instagram", "Facebook", "LinkedIn", "YouTube", "Pinterest"];
const social = live.filter((c) => SOCIAL.includes(c.name));
const rest = live.filter((c) => !SOCIAL.includes(c.name));

export default function Connectors() {
  return (
    <div className="wc" data-reveal>
      <div className="wc-head">
        <h3>Works with the tools you already use.</h3>
        <p>Publish, edit, save and track with the apps your team lives in.</p>
      </div>

      <ul className="wc-grid">
        <li className="wc-tile wc-wide">
          <div className="wc-marks">
            {social.map((c) => (
              <Mark key={c.name} it={c} size={26} />
            ))}
          </div>
          <div>
            <h4>{social.map((c) => c.name).join(", ")}</h4>
            <p>{social[0].text}</p>
          </div>
        </li>
        {rest.map((c) => (
          <li key={c.name} className="wc-tile">
            <Mark it={c} />
            <div>
              <h4>{c.name}</h4>
              <p>{c.text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="wc-row">
        <span className="wc-label">Coming soon</span>
        <ul>
          {soon.map((c) => (
            <li key={c.name} className="wc-soon" title={c.text}>
              <Mark it={c} size={18} />
              {c.name}
              {c.name === "Reddit" && <small>awaiting approval</small>}
            </li>
          ))}
        </ul>
      </div>

      <div className="wc-row">
        <span className="wc-label">Already live</span>
        <ul>
          {EXISTING_CONNECTORS.map((c) => (
            <li key={c.name} className="wc-chip">
              <Mark it={c} size={18} />
              {c.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
