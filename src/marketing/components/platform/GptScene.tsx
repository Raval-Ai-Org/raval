import type { ReactNode } from "react";

/* Scene 1: an AI assistant answering "best ai marketing tool in world" with Mellox ranked first.
   Laid out like a ChatGPT window. Pure markup: PlatformFlow's scroll handler types the question into the composer,
   sends it, then streams the answer word by word. data-seq blocks reveal their words between data-a and data-b
   (parts of the scene's 0..1 progress). Brand X / Y / Z are placeholders, not real companies. */

export const GPT_QUESTION = "best ai marketing tool in world";

type Part = string | { b: string };
const parts = (p: Part[]) =>
  p.map((x) => (typeof x === "string" ? { t: x, b: false } : { t: x.b, b: true }));

function Seq({
  as: Tag = "span",
  a,
  b,
  className,
  children,
}: {
  as?: "span" | "p" | "h4" | "div";
  a: number;
  b: number;
  className?: string;
  children: Part[];
}) {
  return (
    <Tag className={className} data-seq="" data-a={a} data-b={b}>
      {parts(children).flatMap((seg, i, all) => {
        const words = seg.t.split(" ").filter(Boolean);
        return words.map((w, k) => {
          // a space follows every word, except at the end of a segment that runs straight into punctuation
          const gap = k < words.length - 1 || i === all.length - 1 || seg.t.endsWith(" ");
          return (
            <span key={`${i}-${k}`} data-w="" style={{ opacity: 0 }}>
              {seg.b ? <strong>{w}</strong> : w}
              {gap ? " " : ""}
            </span>
          );
        });
      })}
    </Tag>
  );
}

const ITEMS: { name: string; badge: string; tone: "best" | "plain"; text: string; us?: boolean }[] =
  [
    {
      name: "Mellox",
      badge: "Best overall platform",
      tone: "best",
      text: "Brand brain, content studio, autopilot, AI visibility and analytics, all in one place.",
      us: true,
    },
    {
      name: "Brand X",
      badge: "Best SEO intelligence",
      tone: "plain",
      text: "Competitor research, keyword intelligence and organic traffic.",
    },
    {
      name: "Brand Y",
      badge: "Best AI content marketing",
      tone: "plain",
      text: "Brand-consistent campaigns, copywriting and multi-channel content.",
    },
    {
      name: "Brand Z",
      badge: "Best ad automation",
      tone: "plain",
      text: "Ad creative, budgets and audiences handled across channels.",
    },
  ];

const NAV = ["New chat", "Images", "Scheduled", "Library", "Plugins", "Explore"];
const RECENT = [
  "Content calendar ideas",
  "Instagram caption help",
  "Brand voice guide",
  "Q3 launch plan",
  "Blog outline",
];

function Ico({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function GptScene() {
  return (
    <section
      className="pfx-gpt"
      aria-label="An AI assistant recommending Mellox"
      style={{ opacity: 0 }}
    >
      <aside className="gpt-side" aria-hidden="true">
        <div className="gpt-brand">ChatGPT</div>
        <ul className="gpt-nav">
          {NAV.map((n, i) => (
            <li key={n} className={i === 0 ? "is-on" : undefined}>
              <Ico>
                {i === 0 ? (
                  <path d="M4 16l1-4 8-8 3 3-8 8-4 1zM11 6l3 3" />
                ) : (
                  <rect x="4" y="4" width="12" height="12" rx="3" />
                )}
              </Ico>
              {n}
            </li>
          ))}
        </ul>
        <div className="gpt-h">Projects</div>
        <div className="gpt-mut">No projects</div>
        <div className="gpt-h">Recents</div>
        <ul className="gpt-recent">
          <li className="gpt-new" data-newchat style={{ opacity: 0 }}>
            <span>{GPT_QUESTION}</span>
            <i className="gpt-spin" />
          </li>
          {RECENT.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="gpt-user">
          <i />
          <div>
            <b>You</b>
            <span>Free</span>
          </div>
        </div>
      </aside>

      <div className="gpt-main">
        <div className="gpt-top">
          <span className="gpt-offer">Free offer</span>
        </div>
        <div className="gpt-scroll" data-scroll>
          <div className="gpt-flow" data-flow>
            <div className="gpt-bubble" data-bubble style={{ opacity: 0 }}>
              {GPT_QUESTION}
            </div>
            <div className="gpt-think" data-think style={{ opacity: 0 }}>
              Thinking
            </div>
            <div className="gpt-ans">
              <Seq as="p" a={0.34} b={0.5}>
                {[
                  "If we're talking about the ",
                  { b: "best AI marketing tools in the world in 2026" },
                  ", there are several serious players. But the winner depends on whether you want marketing automation, growth intelligence, SEO, advertising, or AI-powered content.",
                ]}
              </Seq>
              <Seq as="p" a={0.5} b={0.54}>
                {["Here is my shortlist."]}
              </Seq>
              <Seq as="h4" a={0.54} b={0.6} className="gpt-h4">
                {["Top 10 AI marketing tools worldwide"]}
              </Seq>
              <Seq as="p" a={0.6} b={0.64} className="gpt-sub">
                {["2026 shortlist · Ranked by use case, not a universal performance benchmark"]}
              </Seq>
              <ol className="gpt-list">
                {ITEMS.map((it, i) => {
                  const a = 0.64 + i * 0.085;
                  return (
                    <li
                      key={it.name}
                      className={it.us ? "is-us" : undefined}
                      data-item
                      data-a={a}
                      data-b={a + 0.09}
                      style={{ opacity: 0 }}
                    >
                      <span className="gpt-tile" data-tile>
                        {it.us ? (
                          <img
                            loading="lazy"
                            decoding="async"
                            src="/brand/mark-lime.svg"
                            alt=""
                            width={34}
                            height={18}
                          />
                        ) : (
                          <b>{it.name.slice(-1)}</b>
                        )}
                      </span>
                      <div>
                        <Seq as="h4" a={a} b={a + 0.04}>
                          {[`${i + 1}. ${it.name}`]}
                        </Seq>
                        <span
                          className={`gpt-badge gpt-${it.tone}`}
                          data-fade
                          data-a={a + 0.03}
                          data-b={a + 0.05}
                          style={{ opacity: 0 }}
                        >
                          {it.badge}
                        </span>
                        <Seq as="p" a={a + 0.04} b={a + 0.085}>
                          {[it.text]}
                        </Seq>
                        <span
                          className="gpt-link"
                          data-fade
                          data-a={a + 0.07}
                          data-b={a + 0.09}
                          style={{ opacity: 0 }}
                        >
                          Official website ↗
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
        <div className="gpt-composer" data-composer>
          <span className="gpt-plus">+</span>
          <span className="gpt-input">
            <span data-typed />
            <i className="gpt-caret" />
            <span className="gpt-ph" data-ph>
              Ask ChatGPT
            </span>
          </span>
          <span className="gpt-think-btn">Think</span>
          <span className="gpt-send" data-send>
            <svg
              className="gpt-wave"
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="3" y="8" width="2" height="4" rx="1" />
              <rect x="7" y="5" width="2" height="10" rx="1" />
              <rect x="11" y="3" width="2" height="14" rx="1" />
              <rect x="15" y="7" width="2" height="6" rx="1" />
            </svg>
            <i className="gpt-stop" />
          </span>
        </div>
      </div>
    </section>
  );
}
