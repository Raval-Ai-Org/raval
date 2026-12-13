import {
  BarChart3,
  Brain,
  CalendarRange,
  Clapperboard,
  FlaskConical,
  Globe,
  Megaphone,
  MessagesSquare,
  Plane,
  Plug,
  ScanSearch,
  Share2,
  Swords,
  Users,
  Wrench,
  Bot,
  Sparkles,
  Library,
  Mail,
  Palette,
  Send,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import Mox from "@/marketing/components/mox/Mox";
import ZenHead from "@/marketing/components/pricing/ZenHead";
import type { FeatureSlug } from "@/marketing/lib/features";
import { COMING_SOON } from "@/marketing/lib/platform";
import FeatureVisual from "./FeatureVisual";

type Card = { icon: LucideIcon; title: string; text: string; badge?: string };

export type Group = {
  id: string;
  /** old section and feature links that should land on this group */
  anchors: string[];
  icon: LucideIcon;
  label: string;
  title: string;
  blurb: string;
  accent: string;
  /** a product picture, Mox, or nothing */
  visual?: FeatureSlug | "mox";
  cards: Card[];
  link?: { href: string; label: string };
  note?: string;
};

export const GROUPS: Group[] = [
  {
    id: "mox",
    anchors: [],
    icon: Sparkles,
    label: "Meet Mellox",
    title: "Mellox does the work.",
    blurb: "Mellox plans, creates and publishes your marketing. You stay in charge.",
    accent: "#16A34A",
    visual: "mox",
    cards: [
      {
        icon: CalendarRange,
        title: "Plans your week",
        text: "A weekly plan, built from your strategy.",
      },
      {
        icon: Clapperboard,
        title: "Makes the content",
        text: "Written and designed in your brand's look and language.",
      },
      { icon: Send, title: "Publishes it", text: "Approve each post, or let it publish itself." },
      { icon: Mail, title: "Reports back", text: "A weekly email on what happened." },
    ],
  },
  {
    id: "brain",
    anchors: ["brand-dna", "four-brains"],
    icon: Brain,
    label: "Brand Brain",
    title: "Your brand, understood.",
    blurb: "Paste your website once. Content is made from your strategy only after you confirm it.",
    accent: "#B489D1",
    visual: "brand-dna",
    cards: [
      {
        icon: Sparkles,
        title: "Brand DNA",
        text: "Voice, colours, offer and products, read from your site.",
      },
      {
        icon: Users,
        title: "Audience",
        text: "Customer groups, and a score for how each post should land.",
      },
      { icon: Swords, title: "Competitors", text: "Rivals you approve, then tracked." },
      { icon: Globe, title: "Market", text: "Dated, linked news and trends, summarised." },
    ],
  },
  {
    id: "create",
    anchors: ["studio", "autopilot", "chat"],
    icon: Clapperboard,
    label: "Create",
    title: "Make it once, or let it run.",
    blurb: "One prompt makes the piece. Autopilot can run the whole week.",
    accent: "#0756E7",
    visual: "autopilot",
    cards: [
      {
        icon: Clapperboard,
        title: "Studio",
        text: "Posts, pictures, carousels, ads, articles and video.",
      },
      {
        icon: Library,
        title: "Library",
        text: "Every piece in one place. Your hearts teach Mellox your taste.",
      },
      {
        icon: Plane,
        title: "Autopilot",
        text: "Plans, writes and schedules each week. You choose the control.",
      },
      {
        icon: MessagesSquare,
        title: "Chat assistant",
        text: "Ask about your brand, your analytics and your content.",
      },
    ],
  },
  {
    id: "campaigns",
    anchors: ["inspo", "reddit"],
    icon: CalendarRange,
    label: "Campaigns, Inspo and Reddit",
    title: "Big dates, your look, real talk.",
    blurb: "Plan around a launch, keep every post on style, and join the right conversations.",
    accent: "#EE3445",
    cards: [
      {
        icon: CalendarRange,
        title: "Campaigns",
        text: "Pick a launch, offer or event and a date. Mellox plans the phases and makes the posts.",
      },
      {
        icon: Palette,
        title: "Inspo",
        text: "Upload what you love and what to avoid, so every post looks like your brand.",
      },
      {
        icon: MessagesSquare,
        title: "Reddit agent",
        text: "Finds conversations where your brand can help, and drafts replies you approve.",
        badge: "Beta",
      },
    ],
  },
  {
    id: "publish",
    anchors: ["publishing", "distribution", "connections", "team", "agency-mode"],
    icon: Share2,
    label: "Publish",
    title: "Everywhere your brand lives.",
    blurb: "Post now or schedule, with your team and clients in the loop.",
    accent: "#FE7032",
    visual: "distribution",
    cards: [
      {
        icon: Megaphone,
        title: "Eight networks",
        text: "Instagram, Facebook, LinkedIn, YouTube, Pinterest, X, Threads and TikTok.",
      },
      {
        icon: Plug,
        title: "Your tools",
        text: "Google, Slack, Canva, HubSpot, Mailchimp, WordPress and more.",
      },
      {
        icon: Bot,
        title: "AI assistants",
        text: "Claude and ChatGPT work with your workspace over MCP.",
      },
      {
        icon: Users,
        title: "Team and clients",
        text: "Roles for teammates, and a private link where clients approve.",
      },
    ],
    link: { href: "/integrations", label: "See all integrations" },
  },
  {
    id: "grow",
    anchors: ["visibility", "ai-visibility", "experiments", "analytics"],
    icon: ScanSearch,
    label: "Grow",
    title: "Get recommended, then prove it.",
    blurb: "See how AI answers describe you, fix what holds you back, and check what worked.",
    accent: "#16A34A",
    visual: "ai-visibility",
    cards: [
      {
        icon: ScanSearch,
        title: "AI Visibility",
        text: "A score for how AI assistants see your site.",
      },
      {
        icon: Wrench,
        title: "Fixes you approve",
        text: "A GitHub pull request, or directly on WordPress and Webflow.",
      },
      {
        icon: FlaskConical,
        title: "Experiments",
        text: "Test one change on half of a group of similar pages.",
        badge: "Early access",
      },
      {
        icon: BarChart3,
        title: "Analytics",
        text: "How your posts, website and search performed.",
      },
    ],
    note: `Coming soon: ${COMING_SOON.title.toLowerCase()}`,
  },
];

/** /features: Mox first, then each area as a heading, one picture and a few short cards. */
export default function FeatureGroups() {
  return (
    <>
      {GROUPS.map((g) => {
        const Icon = g.icon;
        return (
          <section
            key={g.id}
            id={g.id}
            className="af-group"
            style={{ ["--accent" as string]: g.accent }}
          >
            {g.anchors.map((a) => (
              <span key={a} id={a} className="af-anchor" />
            ))}
            <ZenHead
              icon={<Icon size={15} aria-hidden="true" />}
              label={g.label}
              title={g.title}
              blurb={g.blurb}
            />

            {g.visual && (
              <div className={`af-stage${g.visual === "mox" ? " af-stage-mox" : ""}`} data-reveal>
                {g.visual === "mox" ? (
                  <Mox pose="wave" height={320} float />
                ) : (
                  <FeatureVisual slug={g.visual} />
                )}
              </div>
            )}

            <ul className={`af-cards${g.cards.length === 3 ? " af-cards-3" : ""}`}>
              {g.cards.map((c, i) => {
                const CardIcon = c.icon;
                return (
                  <li key={c.title} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
                    <span className="af-ico">
                      <CardIcon size={22} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                    {c.badge && <em>{c.badge}</em>}
                  </li>
                );
              })}
            </ul>

            {g.link && (
              <p className="af-foot">
                <Link href={g.link.href} className="ft-ghost">
                  {g.link.label}
                </Link>
              </p>
            )}
            {g.note && <p className="af-foot af-note">{g.note}</p>}
          </section>
        );
      })}
    </>
  );
}
