import "./global-map.css";
import { LAND, inPoly } from "./world";

/* Equirectangular-ish projection: lon -170..180, lat 80..-52 onto a 1000 x 430 box. */
const VW = 1000;
const VH = 430;
const LON0 = -170;
const LON1 = 180;
const LAT0 = 80;
const LAT1 = -52;

const project = (lon: number, lat: number): [number, number] => [
  ((lon - LON0) / (LON1 - LON0)) * VW,
  ((LAT0 - lat) / (LAT0 - LAT1)) * VH,
];

/* The dotted land: one grid of dots, kept where the point falls inside a continent. Built once, rendered as one path. */
const STEP = 7;
const DOTS = (() => {
  let d = "";
  for (let y = STEP / 2; y < VH; y += STEP) {
    for (let x = STEP / 2; x < VW; x += STEP) {
      const lon = LON0 + (x / VW) * (LON1 - LON0);
      const lat = LAT0 - (y / VH) * (LAT0 - LAT1);
      if (LAND.some((poly) => inPoly(lon, lat, poly))) d += `M${x} ${y}h0`;
    }
  }
  return d;
})();

type City = { name: string; lon: number; lat: number; label: "r" | "l" | "t" | "b" };

const CITIES: Record<string, City> = {
  sf: { name: "San Francisco", lon: -122.4, lat: 37.8, label: "r" },
  ny: { name: "New York", lon: -74, lat: 40.7, label: "r" },
  sp: { name: "São Paulo", lon: -46.6, lat: -23.5, label: "r" },
  lagos: { name: "Lagos", lon: 3.4, lat: 6.5, label: "r" },
  berlin: { name: "Berlin", lon: 13.4, lat: 52.5, label: "r" },
  dubai: { name: "Dubai", lon: 55.3, lat: 25.2, label: "t" },
  sg: { name: "Singapore", lon: 103.8, lat: 1.35, label: "r" },
  tokyo: { name: "Tokyo", lon: 139.7, lat: 35.7, label: "r" },
  sydney: { name: "Sydney", lon: 151.2, lat: -33.9, label: "r" },
  lahore: { name: "Lahore", lon: 74.35, lat: 31.55, label: "r" },
};

/* Routes between cities. `bend` pushes the arc sideways (fraction of its length): negative bows up / left. */
const ROUTES: {
  from: keyof typeof CITIES;
  to: keyof typeof CITIES;
  bend: number;
  delay: number;
}[] = [
  { from: "sf", to: "ny", bend: -0.22, delay: 0 },
  { from: "ny", to: "sp", bend: -0.18, delay: 1.1 },
  { from: "ny", to: "berlin", bend: -0.2, delay: 2.2 },
  { from: "berlin", to: "lagos", bend: 0.05, delay: 3.3 },
  { from: "berlin", to: "dubai", bend: -0.16, delay: 0.6 },
  { from: "dubai", to: "lahore", bend: -0.14, delay: 1.7 },
  { from: "dubai", to: "sg", bend: 0.12, delay: 2.8 },
  { from: "sg", to: "tokyo", bend: -0.18, delay: 3.9 },
  { from: "sg", to: "sydney", bend: 0.12, delay: 1.4 },
  { from: "berlin", to: "lahore", bend: -0.12, delay: 2.5 },
];

const pct = (x: number, y: number) => ({ left: `${(x / VW) * 100}%`, top: `${(y / VH) * 100}%` });

function arc(a: City, b: City, bend: number) {
  const [x1, y1] = project(a.lon, a.lat);
  const [x2, y2] = project(b.lon, b.lat);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  // control point = midpoint pushed along the normal
  const cx = (x1 + x2) / 2 + (dy / len) * len * bend;
  const cy = (y1 + y2) / 2 - (dx / len) * len * bend;
  const mid: [number, number] = [
    0.25 * x1 + 0.5 * cx + 0.25 * x2,
    0.25 * y1 + 0.5 * cy + 0.25 * y2,
  ];
  return {
    d: `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    mid,
  };
}

const ARCS = ROUTES.map((r) => ({ ...r, ...arc(CITIES[r.from], CITIES[r.to], r.bend) }));

export default function GlobalMap() {
  return (
    <section className="gm" aria-labelledby="gm-title">
      <div className="gm-head">
        <h2 id="gm-title" className="gm-title">
          One AI marketer, working in every market.
        </h2>
        <p className="gm-blurb">
          Campaigns, content and leads move across your channels and regions in seconds, around the
          clock.
        </p>
      </div>

      <div
        className="gm-stage"
        role="img"
        aria-label="World map showing Mellox activity flowing between cities in real time"
      >
        <svg className="gm-svg" viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
          <path className="gm-land" d={DOTS} />
          {ARCS.map((a, i) => (
            <g key={i}>
              <path className="gm-arc" d={a.d} />
              <path
                className="gm-pulse"
                d={a.d}
                pathLength={100}
                style={{ animationDelay: `${a.delay}s` }}
              />
            </g>
          ))}
        </svg>

        {Object.values(CITIES).map((c, i) => {
          const [x, y] = project(c.lon, c.lat);
          return (
            <span
              key={c.name}
              className={`gm-city gm-l-${c.label}`}
              style={{ ...pct(x, y), animationDelay: `${i * 0.35}s` }}
            >
              <i className="gm-node" style={{ animationDelay: `${i * 0.35}s` }} />
              <b className="gm-name">{c.name}</b>
            </span>
          );
        })}
      </div>
    </section>
  );
}
