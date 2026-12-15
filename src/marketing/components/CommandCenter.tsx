"use client";

import { useEffect, useRef } from "react";
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Eye,
  FileText,
  Inbox,
  LayoutGrid,
  Link2,
  List,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import "./command-center.css";
import FloatCursors, { DULL } from "./FloatCursors";

/* Agency mode: the Command Center, drawn in code over a painted backdrop. Every client here is a made-up sample brand. */

type Client = {
  name: string;
  site: string;
  score: number;
  state: "setup" | "risk" | "ok";
  chips: string[];
  review: number;
  scheduled: number;
  posted: number;
  ai: number | null;
  logo:
    | { src: string; w: number; h: number; bg?: string }
    | { text: string; bg: string; fg: string; serif?: boolean };
};

const L = (f: string, w: number, h: number, bg?: string) => ({
  src: `/Home/clients/${f}.webp`,
  w,
  h,
  bg,
});
const M = (text: string, bg: string, fg: string, serif = false) => ({ text, bg, fg, serif });

const CLIENTS: Client[] = [
  {
    name: "AntroSys",
    site: "antrosys.com",
    score: 92,
    state: "ok",
    chips: ["On track", "Autopilot on"],
    review: 4,
    scheduled: 18,
    posted: 126,
    ai: 94,
    logo: L("antrosys", 212, 200),
  },
  {
    name: "Aramco",
    site: "aramco.com",
    score: 83,
    state: "ok",
    chips: ["On track", "5 scheduled"],
    review: 4,
    scheduled: 10,
    posted: 77,
    ai: 85,
    logo: L("aramco", 420, 420),
  },
  {
    name: "NASS Corporation",
    site: "nass.com",
    score: 77,
    state: "ok",
    chips: ["On track", "2 waiting"],
    review: 2,
    scheduled: 8,
    posted: 55,
    ai: 74,
    logo: L("nass", 192, 151),
  },
  {
    name: "Jacob & Co",
    site: "jacobandco.com",
    score: 81,
    state: "ok",
    chips: ["On track", "Autopilot on"],
    review: 5,
    scheduled: 12,
    posted: 71,
    ai: 80,
    logo: L("jacob-and-co", 405, 420),
  },
  {
    name: "Kylie Cosmetics",
    site: "kyliecosmetics.com",
    score: 76,
    state: "ok",
    chips: ["On track", "2 waiting"],
    review: 2,
    scheduled: 7,
    posted: 52,
    ai: 72,
    logo: L("kylie", 246, 248),
  },
  {
    name: "Christian Dior",
    site: "dior.com",
    score: 87,
    state: "ok",
    chips: ["On track", "Autopilot on"],
    review: 6,
    scheduled: 16,
    posted: 140,
    ai: 90,
    logo: L("dior", 415, 420, "#0b0b0d"),
  },
  {
    name: "Lamborghini",
    site: "lamborghini.com",
    score: 89,
    state: "ok",
    chips: ["On track", "Autopilot on"],
    review: 3,
    scheduled: 13,
    posted: 92,
    ai: 90,
    logo: L("lamborghini", 349, 396),
  },
  {
    name: "Hermès",
    site: "hermes.com",
    score: 84,
    state: "ok",
    chips: ["On track", "3 waiting"],
    review: 3,
    scheduled: 9,
    posted: 64,
    ai: 86,
    logo: L("hermes", 420, 243, "#ff7510"),
  },
  {
    name: "McLaren",
    site: "mclaren.com",
    score: 88,
    state: "ok",
    chips: ["On track", "6 scheduled"],
    review: 2,
    scheduled: 14,
    posted: 98,
    ai: 89,
    logo: L("mclaren", 420, 62),
  },
  {
    name: "Victoria's Secret",
    site: "victoriassecret.com",
    score: 64,
    state: "risk",
    chips: ["9 waiting", "Nothing this week"],
    review: 9,
    scheduled: 0,
    posted: 33,
    ai: 58,
    logo: L("victorias-secret", 365, 299),
  },
  {
    name: "Northline Motors",
    site: "northlinemotors.com",
    score: 79,
    state: "ok",
    chips: ["On track", "Autopilot on"],
    review: 5,
    scheduled: 12,
    posted: 71,
    ai: 77,
    logo: M("N", "#e8421e", "#fff"),
  },
  {
    name: "Rosewell Beauty",
    site: "rosewellbeauty.com",
    score: 73,
    state: "ok",
    chips: ["On track", "2 waiting"],
    review: 2,
    scheduled: 8,
    posted: 47,
    ai: 70,
    logo: M("R", "#f6c9d3", "#7a2a3c", true),
  },
];

const TABS: [string, string?, string?][] = [
  ["Overview"],
  ["Review", "99+", "lime"],
  ["Clients", "", "on"],
  ["Schedule"],
  ["Performance"],
  ["Autopilot", "5", "red"],
];

const LOGOS = ["antrosys", "aramco", "dior", "lamborghini", "mclaren"];
const TEAM: [string, string, string][] = [
  ["/Home/avatar-1.webp", "Maya", "Admin"],
  ["/Home/avatar-2.webp", "Sam", "Editor"],
  ["/Home/avatar-3.webp", "Lena", "Approver"],
];

const STATE_LABEL = { setup: "Setup", risk: "At risk", ok: "Healthy" } as const;

export default function CommandCenter() {
  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  // the screen is drawn 1180 px wide, three client cards across; scale it to the window. The client list is clipped to the window and slowly pans
  // down and back, so every client gets its turn on show.
  useEffect(() => {
    const el = stageRef.current;
    const wrap = wrapRef.current;
    const grid = gridRef.current;
    if (!el || !wrap || !grid) return;
    const fit = () => {
      // scale to the window's width, but not so big that a wide, short window shows barely one row of clients:
      // then the screen stays a sensible size and is centred, with a little spare room either side
      const s = Math.min(el.clientWidth / 1180, el.clientHeight / 700);
      el.style.setProperty("--s", String(s));
      const screen = el.querySelector<HTMLElement>(".cc-screen");
      if (screen) {
        const dw = Math.min(1480, el.clientWidth / s);
        screen.style.width = `${dw}px`;
        screen.style.marginLeft = `${Math.max(0, (el.clientWidth / s - dw) / 2)}px`;
      }
      const visible = el.clientHeight / s - wrap.offsetTop - 8; // window height in design px, minus what is above the list
      wrap.style.height = `${Math.max(200, visible)}px`;
      el.style.setProperty("--pan", String(Math.max(0, grid.scrollHeight - wrap.clientHeight)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <section id="agency" aria-labelledby="cc-title" className="cc relative z-[1]">
      <div className="cc-head">
        <h2 id="cc-title">Every client, one command center.</h2>
        <p>Review, schedule and track dozens of brands from one place.</p>
      </div>

      <div className="cc-frame">
        <div className="cc-window" ref={stageRef}>
          <FloatCursors
            items={[
              { name: "Maya", color: DULL.violet, path: 1 },
              { name: "Sam", color: DULL.clay, path: 2 },
              { name: "Ava", color: DULL.sage, path: 3 },
              { name: "Leo", color: DULL.blue, path: 1, delay: -11 },
            ]}
          />
          <div className="cc-screen" aria-hidden="true">
            <header className="cc-top">
              <span className="cc-back">
                <ArrowLeft size={14} />
              </span>
              <div className="cc-brand">
                <img loading="lazy" decoding="async" src="/brand/mark-green.svg" alt="" width={28} height={15} />
                <b>Mellox</b>
                <i />
                <span>Command Center</span>
              </div>
              <div className="cc-right">
                <span className="cc-btn">
                  <Search size={12} /> Search <kbd>⌘K</kbd>
                </span>
                <span className="cc-btn">
                  <FileText size={12} /> Report
                </span>
                <span className="cc-live">
                  <b /> Live
                </span>
              </div>
            </header>

            <nav className="cc-tabs">
              {TABS.map(([t, badge, k]) => (
                <span key={t} className={k === "on" ? "is-on" : undefined}>
                  {t === "Overview" ? (
                    <LayoutGrid size={12} />
                  ) : t === "Review" ? (
                    <Inbox size={12} />
                  ) : t === "Clients" ? (
                    <Users size={12} />
                  ) : t === "Schedule" ? (
                    <Calendar size={12} />
                  ) : t === "Performance" ? (
                    <BarChart3 size={12} />
                  ) : (
                    <Wand2 size={12} />
                  )}
                  {t}
                  {badge && <em className={k}>{badge}</em>}
                </span>
              ))}
            </nav>

            <div className="cc-body">
              <h3>Clients</h3>
              <div className="cc-tools">
                <span className="cc-search">
                  <Search size={12} /> Search clients
                </span>
                <span className="cc-f on">
                  All <b>32</b>
                </span>
                <span className="cc-f">Needs attention 6</span>
                <span className="cc-f">Active 24</span>
                <span className="cc-f">Onboarding 2</span>
                <span className="cc-f">Paused 0</span>
                <span className="cc-sort">Highest score first ⌄</span>
                <span className="cc-view">
                  <i className="on">
                    <LayoutGrid size={12} />
                  </i>
                  <i>
                    <List size={12} />
                  </i>
                </span>
                <span className="cc-add">
                  <Plus size={12} /> Add client
                </span>
              </div>

              <div className="cc-gridwrap" ref={wrapRef}>
                <div className="cc-grid" ref={gridRef}>
                  {CLIENTS.map((c, i) => (
                    <article
                      key={c.name}
                      className="cc-card"
                      style={{ "--d": `${0.15 + i * 0.1}s`, "--v": c.score } as React.CSSProperties}
                    >
                      <div className="cc-ctop">
                        {"src" in c.logo ? (
                          <span
                            className="cc-logo"
                            style={{
                              background: c.logo.bg,
                              width: Math.round(
                                Math.min(112, Math.max(44, (c.logo.w / c.logo.h) * 36 + 12)),
                              ),
                            }}
                          >
                            <img
                              loading="lazy"
                              decoding="async"
                              src={c.logo.src}
                              alt=""
                              width={c.logo.w}
                              height={c.logo.h}
                            />
                          </span>
                        ) : (
                          <span
                            className="cc-logo mono"
                            style={{ background: c.logo.bg, color: c.logo.fg }}
                          >
                            {c.logo.text}
                          </span>
                        )}
                        <div>
                          <b>{c.name}</b>
                          <small>{c.site}</small>
                        </div>
                        <span className={`cc-ring ${c.state}`}>
                          <b>{c.score}</b>
                        </span>
                      </div>
                      <div className="cc-status">
                        <strong className={c.state}>{STATE_LABEL[c.state]}</strong>
                        {c.chips.map((ch) => (
                          <u key={ch}>{ch}</u>
                        ))}
                      </div>
                      <div className="cc-stats">
                        <div className={c.review ? "hot" : undefined}>
                          <b>{c.review}</b>
                          <small>Review</small>
                        </div>
                        <div>
                          <b>{c.scheduled}</b>
                          <small>Scheduled</small>
                        </div>
                        <div>
                          <b>{c.posted}</b>
                          <small>Posted</small>
                        </div>
                        <div>
                          <b>{c.ai ?? "—"}</b>
                          <small>AI score</small>
                        </div>
                      </div>
                      <div className="cc-acts">
                        <MessageSquare size={13} />
                        <Calendar size={13} />
                        <BarChart3 size={13} />
                        <Eye size={13} />
                        <Sparkles size={13} />
                        <Link2 size={13} />
                        <MoreHorizontal size={14} className="more" />
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
            <span className="cc-zap" aria-hidden="true">
              <Zap size={12} />
            </span>
          </div>
        </div>
      </div>

      <ul className="cc-perks">
        <li>
          <div className="cc-pv cc-pv-logos" aria-hidden="true">
            {LOGOS.map((n) => (
              <img
                loading="lazy"
                decoding="async"
                key={n}
                src={`/Home/clients/${n}.webp`}
                alt=""
                width={40}
                height={40}
              />
            ))}
            <span>+27</span>
          </div>
          <h3>All your clients, one place</h3>
          <p>
            Every brand, its queue and its results in a single view. Switch client in one click.
          </p>
        </li>
        <li>
          <div className="cc-pv cc-pv-team" aria-hidden="true">
            {TEAM.map(([src, name, role]) => (
              <span key={name}>
                <img loading="lazy" decoding="async" src={src} alt="" width={28} height={28} />
                <b>{name}</b>
                <em>{role}</em>
              </span>
            ))}
            <span className="cc-invite">
              <Plus size={13} /> Invite teammate
            </span>
          </div>
          <h3>One workspace, your whole team</h3>
          <p>
            Admins, editors and approvers share every client, with roles and access you control.
          </p>
        </li>
        <li>
          <div className="cc-pv cc-pv-share" aria-hidden="true">
            <span className="cc-link">
              <Link2 size={13} /> mellox.ai/review/aramco
            </span>
            <span className="cc-ok">
              <Eye size={13} /> Client viewed <em>2m ago</em>
            </span>
            <span className="cc-ok good">
              <Sparkles size={13} /> 6 posts approved
            </span>
          </div>
          <h3>Share and get approvals</h3>
          <p>
            Send clients a private link to review posts. Feedback and sign-off land right back here.
          </p>
        </li>
      </ul>
    </section>
  );
}
