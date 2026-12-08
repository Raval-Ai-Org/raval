import "./what-is.css";

/** "What is Mellox": a calm statement section. Pill, two-line headline with an accent, a short paragraph, two icon rows. */
export default function WhatIs() {
  return (
    <section id="about" aria-labelledby="wi-title" className="wi relative z-[1]">
      <div className="wi-inner">
        <span className="wi-pill">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          What is Mellox
        </span>
        <h2 id="wi-title" className="wi-title">
          One AI runs your growth,
          <span> from search to social.</span>
        </h2>
        <p className="wi-text">
          Mellox learns your brand, creates your content, publishes everywhere and tracks how AI
          search talks about you.
        </p>
      </div>
    </section>
  );
}
