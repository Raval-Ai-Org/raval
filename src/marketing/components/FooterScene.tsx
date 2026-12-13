import "./footer-scene.css";

/** Where the glints sit on the lake and where the sparks rise, as percentages of the picture. */
const GLINTS = [[31, 35], [47, 33], [55, 46], [66, 36], [84, 51]] as const;
const SPARKS = [[9, 62, 0], [22, 42, 3.2], [38, 71, 1.4], [61, 64, 4.6], [73, 45, 2.2], [91, 66, 5.8]] as const;
/** The home page's own clouds. */
const CLOUDS = ["a", "b", "c", "d"] as const;

/**
 * Mox's world, melted into the bottom of the footer behind the small print: a soft sky with the home page's
 * clouds, then only the near part of the landscape. Decoration only; it takes no room of its own.
 */
export default function FooterScene() {
  return (
    <div className="ft-scene" aria-hidden="true">
      {CLOUDS.map((c, i) => (
        <img key={c} className={`ft-cloud ft-cloud-${c}`} src={`/Home/scene/cloud-${i % 2 ? 3 : 1}.webp`} alt="" loading="lazy" decoding="async" />
      ))}
      <div className="ft-land">
        <div className="ft-land-art">
          <img src="/Home/ending/mox-world.webp" alt="" width={1600} height={500} loading="lazy" decoding="async" />
          {GLINTS.map(([x, y], i) => (
            <i key={x} className="ft-glint" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -1.3}s` }} />
          ))}
          {SPARKS.map(([x, y, delay]) => (
            <i key={x} className="ft-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-delay}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
