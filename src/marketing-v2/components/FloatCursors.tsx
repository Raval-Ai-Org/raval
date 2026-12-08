import "./float-cursors.css";

export type FloatCursor = { name: string; color: string; path?: 1 | 2 | 3; delay?: number };

/** Every cursor that is not the visitor's own is the same dull grey. The names stay so each illustration can keep its own list. */
export const MOX_GREEN = "#8a929b";
export const DULL = {
  violet: "#8a929b",
  blue: "#8a929b",
  clay: "#8a929b",
  sage: "#8a929b",
  sand: "#8a929b",
  slate: "#8a929b",
} as const;

/**
 * Little vector cursors that wander over an illustration, pause and click, like teammates working in the same app.
 * The parent must be positioned and clip its own overflow; the cursors keep inside it.
 */
export default function FloatCursors({ items }: { items: FloatCursor[] }) {
  return (
    <div className="fcur-layer" aria-hidden="true">
      {items.map((c, i) => (
        <span
          key={c.name + i}
          className={`fcur fcur-p${c.path ?? (i % 3) + 1}`}
          style={{ "--c": c.color, "--d": `${c.delay ?? -i * 7}s` } as React.CSSProperties}
        >
          <i />
          <svg viewBox="0 0 20 22">
            <path
              d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z"
              fill="none"
              stroke="#fff"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M2 1.6L16.6 13.6L7.4 13.6L2 20.4Z"
              fill="var(--c)"
              stroke="var(--c)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </svg>
          <em>{c.name}</em>
        </span>
      ))}
    </div>
  );
}
