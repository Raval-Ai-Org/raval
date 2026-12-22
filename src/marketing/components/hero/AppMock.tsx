import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Brain,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDot,
  Command,
  Eye,
  Flame,
  Home,
  Image as ImageIcon,
  Inbox,
  Lightbulb,
  Megaphone,
  MessageCircle,
  Palette,
  PanelLeft,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Target,
  Users,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import "./app-mock.css";

/* A coded recreation of the Mellox app home, drawn at 1904 x 903 px to match the real app and scaled to fit by HeroDash.
   Photos and small illustrations are crops of the real app (public/Home/app). Example content only. */

type NavItem = {
  label: string;
  icon: LucideIcon;
  y: number;
  badge?: "New" | "Beta" | number;
  on?: boolean;
};

// y is the vertical centre of each row, in design px
const NAV: NavItem[] = [
  { label: "Home", icon: Home, y: 105, on: true },
  { label: "Chat", icon: MessageCircle, y: 141 },
  { label: "Create", icon: Wand2, y: 177, badge: "New" },
  { label: "Brain", icon: Brain, y: 251, badge: 3 },
  { label: "Inspo", icon: Palette, y: 287 },
  { label: "Library", icon: BookOpen, y: 323 },
  { label: "Calendar", icon: CalendarDays, y: 397 },
  { label: "Campaigns", icon: Megaphone, y: 433, badge: "New" },
  { label: "Inbox", icon: Inbox, y: 469, badge: "New" },
  { label: "Analytics", icon: BarChart3, y: 505 },
  { label: "AI search", icon: Search, y: 579 },
  { label: "Communities", icon: Users, y: 615, badge: "Beta" },
];

const GROUPS = [
  { label: "Workspace", y: 73 },
  { label: "Brand", y: 219 },
  { label: "Social", y: 365 },
  { label: "Grow", y: 547 },
];

const POPULAR: { t: string; s: string; img: string; isNew?: boolean }[] = [
  { t: "Creator video", s: "A creator talks up your product", img: "creator" },
  { t: "Product video", s: "Your product, animated", img: "product" },
  { t: "Animate", s: "Turn pictures into videos", img: "animate", isNew: true },
  { t: "Your clips", s: "Footage in, video out", img: "clips", isNew: true },
  { t: "Carousel", s: "Swipe-through story", img: "carousel" },
  { t: "Blog ideas", s: "Topics to write", img: "blog" },
];

const PIPE = [
  { label: "Creating", icon: Sparkles },
  { label: "Review", icon: Eye, on: true, n: 8 },
  { label: "Ready", icon: Check },
  { label: "Scheduled & Published", icon: CalendarClock },
];

const FLOW: { label: string; icon: LucideIcon }[] = [
  { label: "Your idea", icon: Lightbulb },
  { label: "Mellox writes", icon: PencilLine },
  { label: "Mellox designs", icon: Palette },
  { label: "You approve", icon: Check },
  { label: "Posted", icon: Send },
];

export default function AppMock() {
  return (
    <div className="am" aria-hidden="true">
      {/* ---------------- sidebar ---------------- */}
      <aside className="am-side">
        <div className="am-logo">
          <img
            loading="lazy"
            decoding="async"
            src="/brand/mark-lime.svg"
            alt=""
            width={26}
            height={14}
          />
          <b>Mellox</b>
          <PanelLeft size={16} />
        </div>

        {GROUPS.map((g) => (
          <small key={g.label} className="am-glabel" style={{ top: g.y - 8 }}>
            {g.label}
          </small>
        ))}

        {NAV.map((n) => {
          const Icon = n.icon;
          return (
            <div
              key={n.label}
              className={`am-nav${n.on ? " is-on" : ""}`}
              style={{ top: n.y - 15.5 }}
            >
              <Icon size={15} strokeWidth={1.7} />
              <span>{n.label}</span>
              {typeof n.badge === "number" && <i className="am-count">{n.badge}</i>}
              {typeof n.badge === "string" && (
                <i className={`am-tag am-${n.badge.toLowerCase()}`}>{n.badge}</i>
              )}
            </div>
          );
        })}

        <div className="am-credits">
          <img
            loading="lazy"
            decoding="async"
            src="/Home/app/visor.png"
            alt=""
            width={50}
            height={48}
          />
          <svg viewBox="0 0 94 100" aria-hidden="true">
            <defs>
              <linearGradient id="am-gauge" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#cdee5c" />
                <stop offset="1" stopColor="#22c55e" />
              </linearGradient>
            </defs>
            <path
              d="M12 68A35 35 0 0 1 82 68"
              fill="none"
              stroke="url(#am-gauge)"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
          <strong>1,000</strong>
          <span>credits</span>
        </div>
        <div className="am-user">
          <i>Y</i>
          <div>
            <b>Your name</b>
            <span>you@yourcompany.com</span>
          </div>
          <ChevronDown size={14} />
        </div>
      </aside>

      {/* ---------------- main ---------------- */}
      <div className="am-main">
        <span className="am-domain">
          <span className="am-dmark">
            <img
              loading="lazy"
              decoding="async"
              src="/brand/mark-lime.svg"
              alt=""
              width={16}
              height={9}
            />
          </span>
          mellox.ai <ChevronDown size={13} />
        </span>
        <span className="am-streak">
          <Flame size={14} /> Start your streak!
        </span>
        <span className="am-goal">Goal: Reach more people</span>

        {/* answers your comments */}
        <section className="am-card am-answers">
          <img
            loading="lazy"
            decoding="async"
            src="/Home/app/fbig.png"
            alt=""
            width={68}
            height={40}
          />
          <div>
            <h3>Mellox answers your comments</h3>
            <p>Instagram and Facebook, day and night.</p>
          </div>
          <span className="am-connect">Connect</span>
        </section>

        <section className="am-card am-know">
          <h3>Mellox knows your brand</h3>
          <p>Everything is set up.</p>
          <span className="am-round">
            <ArrowRight size={14} />
          </span>
          <img
            loading="lazy"
            decoding="async"
            className="am-rocket"
            src="/Home/app/rocket.png"
            alt=""
            width={100}
            height={102}
          />
        </section>

        <section className="am-card am-swipe">
          <em className="am-popular">Popular</em>
          <h3>Swipe ideas</h3>
          <p>Keep the ones you like. Mellox writes them.</p>
          <span className="am-link">Create swipes →</span>
          <img
            loading="lazy"
            decoding="async"
            className="am-deck"
            src="/Home/app/deck.png"
            alt=""
            width={130}
            height={120}
          />
        </section>

        <section className="am-card am-auto">
          <img
            loading="lazy"
            decoding="async"
            className="am-auto-mox"
            src="/Home/app/visor.png"
            alt=""
            width={62}
            height={60}
          />
          <div className="am-auto-copy">
            <span className="am-off">
              <span className="am-st-off">
                <CircleDot size={8} /> Autopilot is off
              </span>
              <span className="am-st-on">
                <CircleDot size={8} /> Autopilot is on
              </span>
            </span>
            <h3>
              Put your posts on <em>Autopilot</em>
            </h3>
            <p>Mellox plans, makes and posts every week. You say yes.</p>
          </div>
          <ol className="am-steps">
            {(
              [
                [Target, "1. Goal"],
                [Users, "2. Channels"],
                [CalendarDays, "3. Rhythm"],
                [Check, "4. Approve"],
              ] as [LucideIcon, string][]
            ).map(([Ic, l], i) => (
              <li key={i}>
                <span>
                  <Ic size={14} />
                </span>
                {l}
              </li>
            ))}
          </ol>
          <span className="am-cta">
            <span className="am-st-set">
              Set it up <ArrowRight size={15} />
            </span>
            <span className="am-st-run">
              <Check size={15} /> Running
            </span>
          </span>
        </section>

        <div className="am-sec">
          <h4>Most popular</h4>
          <span>See all</span>
        </div>
        <div className="am-grid">
          {POPULAR.map((p) => (
            <div key={p.t} className="am-tile">
              <img
                loading="lazy"
                decoding="async"
                src={`/Home/app/${p.img}.png`}
                alt=""
                width={46}
                height={46}
              />
              <div>
                <b>
                  {p.t} {p.isNew && <i className="am-newtag">New</i>}
                </b>
                <span>{p.s}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="am-sec am-sec2">
          <h4>Make anything</h4>
          <span>See all</span>
        </div>
        <div className="am-flow">
          <span className="am-flow-line" />
          <span className="am-flow-fill" />
          {FLOW.map((f) => {
            const I = f.icon;
            return (
              <div key={f.label}>
                <span>
                  <I size={14} />
                </span>
                {f.label}
              </div>
            );
          })}
        </div>

        <div className="am-composer">
          <div className="am-in">
            <span className="am-ph">Ask Mellox anything…</span>
            <span className="am-typed">Plan my spring launch for Instagram</span>
          </div>
          <Plus size={16} className="am-c-plus" />
          <b className="am-c-slash">/</b>
          <em className="am-c-model">
            Mellox Flash <ChevronDown size={12} />
          </em>
          <i className="am-c-send">
            <ArrowUp size={15} />
          </i>
        </div>
      </div>

      {/* ---------------- right: content pipeline ---------------- */}
      <aside className="am-right">
        <div className="am-bar">
          <span>Enterprise ↗</span>
          <b className="am-studio">
            <ImageIcon size={13} /> Studio
          </b>
          <b className="am-share">
            <Share2 size={13} /> Share <ChevronDown size={12} />
          </b>
        </div>

        <div className="am-create">
          <i>
            <Plus size={18} />
          </i>
          <div>
            <b>Create</b>
            <span>Video, pictures, text, ads</span>
          </div>
          <kbd>
            <Command size={11} />
            <span>J</span>
          </kbd>
        </div>

        <div className="am-dna">
          <Sparkles size={14} />
          <div>
            <b>Complete your Brand DNA</b>
            <span>Sharper ideas and on-voice drafts</span>
          </div>
          <em>0/5</em>
        </div>

        <div className="am-pipe-head">
          <small>CONTENT PIPELINE</small>
          <RefreshCw size={13} />
        </div>
        <ol className="am-pipe">
          {PIPE.map((s) => {
            const I = s.icon;
            return (
              <li key={s.label} className={s.on ? "is-on" : undefined}>
                <span>
                  <I size={14} />
                  {s.n && <i>{s.n}</i>}
                </span>
                {s.label}
              </li>
            );
          })}
        </ol>
        <span className="am-pipe-line" />
        <p className="am-wait">8 waiting for your approval</p>

        <article className="am-post am-post1">
          <img
            loading="lazy"
            decoding="async"
            src="/Home/app/post1.webp"
            alt=""
            width={282}
            height={158}
          />
          <div className="am-post-body">
            <div className="am-meta">
              <span>Image post</span>
              <span>17d ago</span>
            </div>
            <h5>What a Mellox brand audit looks like</h5>
            <p>What actually happens in a website audit? ✏️</p>
            <div className="am-acts">
              <span>
                <X size={13} />
              </span>
              <span>Review</span>
              <b>
                <span className="am-st-appr">
                  <Check size={14} /> Approve
                </span>
                <span className="am-st-done">
                  <Check size={14} /> Approved
                </span>
              </b>
            </div>
          </div>
        </article>

        <article className="am-post am-post2">
          <img
            loading="lazy"
            decoding="async"
            src="/Home/app/post2.webp"
            alt=""
            width={282}
            height={156}
          />
          <div className="am-post-body">
            <div className="am-meta">
              <span>Image post</span>
              <span>17d ago</span>
            </div>
            <h5>Platforms change hands. Your assets stay yours.</h5>
            <p>Who owns the booking list your website collects?</p>
            <div className="am-acts">
              <span>
                <X size={13} />
              </span>
              <span>Review</span>
              <b>
                <span>
                  <Check size={14} /> Approve
                </span>
              </b>
            </div>
          </div>
        </article>
      </aside>
    </div>
  );
}
