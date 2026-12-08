// Ad persuasion levers: why a person says yes. A lever is offered only when the
// brand's own facts carry the evidence for it, so a writer is never invited to
// invent a review, a price, a guarantee or a deadline (AD_POLICY_RULES).
// Detection is deliberately strict: facts it can't read get no lever.
//
// Pure and browser-safe. Ids are stored: add, never rename.
import type { AdObjective, AdObjectiveId } from "../ad-objectives";
import { cut, hash } from "./shared";

export const LEVER_IDS = [
  "social-proof",
  "risk-reversal",
  "specificity",
  "authority",
  "loss-framing",
  "price-anchoring",
  "plain-price",
  "deadline",
  "limited-supply",
  "ease",
  "free-first-step",
  "origin",
] as const;

export type LeverId = (typeof LEVER_IDS)[number];

export type Lever = {
  id: LeverId;
  label: string;
  /** One short fact for the writer. */
  line: string;
};

const MONEY = "(?:[$€£¥₹]|\\b(?:rs\\.?|pkr|usd|aed|sar|inr|eur|gbp))\\s?\\d[\\d,.]*";
const WHEN =
  "(?:tonight|midnight|today|tomorrow|this (?:week(?:end)?|month)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+\\d{1,2}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2})";

type Row = Lever & { evidence: RegExp[] };

const LEVERS: readonly Row[] = [
  {
    id: "social-proof",
    label: "Social proof",
    line: "others already chose it: quote the supplied review or figure word for word",
    evidence: [
      /\b[1-5](?:\.\d)?\s?(?:\/\s?5\b|[- ]?stars?\b)|★/gi,
      /\b(?:\d{1,3}(?:,\d{3})+|\d{2,})\+?\s?k?\+?\s+(?:[a-z-]+\s+)?(?:reviews|ratings|customers|clients|users|families|members|students|patients|guests|orders|businesses|homes|projects)\b/gi,
      /\b(?:review|testimonial)s?\s*:\s*["“][^"”\n]{12,}["”]/gi,
      /["“][^"”\n]{12,}["”]\s*[—–-]\s*\p{Lu}[\p{L}.]+/gu,
    ],
  },
  {
    id: "risk-reversal",
    label: "Risk reversal",
    line: "the buyer's risk is covered: state the supplied guarantee, return or cancel terms exactly",
    evidence: [
      /\b(?:money[- ]back|guarantee[sd]?|warranty|free returns?|full refund|free cancellation|cancel any ?time|no fix,? no fee)\b/gi,
    ],
  },
  {
    id: "specificity",
    label: "Specificity",
    line: "an exact supplied figure persuades more than an adjective; keep it unrounded",
    evidence: [
      /\b\d+(?:\.\d+)?\s?(?:%|(?:seconds?|minutes?|hours?|days?|weeks?|steps?|ingredients|grams?|kg|mg|ml|litres?|liters?|cm|mm|inch(?:es)?|watts?|mah|gb|tb)\b)/gi,
    ],
  },
  {
    id: "authority",
    label: "Authority",
    line: "name the supplied credential, award or years in the trade, exactly as stated",
    evidence: [
      /\b(?:certified|licensed|accredited|chartered|award[- ]winning|winner of|featured in|iso\s?\d{4,5}|registered (?:dietitian|nurse|electrician|clinic|practitioner))\b/gi,
      /\b\d{1,3}\+?\s+years\b(?=[^.\n]{0,30}\b(?:experience|in business|in the trade|of service)\b)/gi,
      /\b(?:since|established(?: in)?|founded(?: in)?|est\.?)\s+(?:19|20)\d{2}\b/gi,
    ],
  },
  {
    id: "loss-framing",
    label: "Loss framing",
    line: "say what leaving it as it is costs, using only the cost the facts state; no scare words",
    evidence: [
      /\b(?:wast(?:e|es|ed|ing)|losing|loses?|costs? you|damag(?:e|es|ed|ing)|leak(?:s|ing)?|downtime|breakdowns?|late fees?|penalt(?:y|ies)|missed (?:calls?|sales|appointments?|bookings?))\b/gi,
    ],
  },
  {
    id: "price-anchoring",
    label: "Price anchoring",
    line: "set the real price beside the supplied usual price, both exact",
    evidence: [
      new RegExp(
        `\\b(?:was|normally|usually|regular(?:ly| price)?|instead of|valued at|reg\\.)\\s*:?\\s*${MONEY}`,
        "gi",
      ),
    ],
  },
  {
    id: "plain-price",
    label: "Plain price",
    line: "say the stated price openly; a known price removes a reason to wait",
    evidence: [new RegExp(MONEY, "gi")],
  },
  {
    id: "deadline",
    label: "Real deadline",
    line: "the offer really ends: give the stated end date or time, with no countdown drama",
    evidence: [
      new RegExp(
        `\\b(?:ends?|ending|until|till|closes?|closing|last day(?: is)?|deadline(?: is)?|order by|book by|register by|apply by|valid (?:to|through))\\s*:?\\s*(?:on\\s+)?${WHEN}`,
        "gi",
      ),
    ],
  },
  {
    id: "limited-supply",
    label: "Limited supply",
    line: "supply is really limited: give the stated number of places or pieces, nothing more",
    evidence: [
      /\b(?:only|just)\s+\d+\s+(?:[a-z-]+\s+)?(?:left|spots?|seats?|places?|slots?|units?|pieces?|available)\b|\blimited (?:to|edition of|run of)\s+\d+\b/gi,
    ],
  },
  {
    id: "ease",
    label: "Little effort",
    line: "show how little it asks: the stated time, steps or things they don't need",
    evidence: [
      /\b(?:in|under|takes?(?: just| only)?)\s+\d+\s+(?:seconds?|minutes?|steps?|clicks?|taps?)\b|\bno (?:setup|credit card|paperwork|appointment (?:needed|required)|contract|sign[- ]?up)\b|\bsame[- ]day\b|\bnext[- ]day (?:delivery|service)\b/gi,
    ],
  },
  {
    id: "free-first-step",
    label: "Free first step",
    line: "lead with the free step the brand really offers; it is easier to say yes to",
    evidence: [
      /\bfree\s+(?:quote|consultation|trial|sample|audit|check(?:[- ]up)?|estimate|lesson|class|demo|inspection|assessment|guide)\b/gi,
    ],
  },
  {
    id: "origin",
    label: "Who makes it",
    line: "say who is behind it, as stated: people favour a maker they can picture",
    evidence: [
      /\b(?:family[- ](?:run|owned)|locally (?:made|owned|sourced|grown|roasted|baked)|hand[- ]?made|small[- ]batch)\b/gi,
      /\b[Mm]ade in [A-Z][a-z]+/g,
    ],
  },
];

/** Levers worth trying for each objective, strongest first. */
const BY_OBJECTIVE: Record<AdObjectiveId, LeverId[]> = {
  sales: [
    "social-proof",
    "price-anchoring",
    "risk-reversal",
    "deadline",
    "limited-supply",
    "specificity",
    "plain-price",
    "loss-framing",
    "authority",
  ],
  leads: [
    "free-first-step",
    "loss-framing",
    "social-proof",
    "authority",
    "ease",
    "risk-reversal",
    "specificity",
  ],
  traffic: ["specificity", "loss-framing", "authority", "social-proof", "free-first-step"],
  awareness: ["origin", "specificity", "social-proof", "authority"],
  retarget: [
    "risk-reversal",
    "social-proof",
    "deadline",
    "price-anchoring",
    "limited-supply",
    "ease",
    "plain-price",
  ],
  app: ["ease", "social-proof", "free-first-step", "specificity", "risk-reversal"],
  local: [
    "social-proof",
    "origin",
    "free-first-step",
    "authority",
    "ease",
    "plain-price",
    "deadline",
  ],
  event: ["limited-supply", "deadline", "authority", "social-proof", "plain-price", "specificity"],
};

/** Only one of each group per ad: two pressures or two prices read as a hard sell. */
const EXCLUSIVE: LeverId[][] = [
  ["deadline", "limited-supply", "loss-framing"],
  ["price-anchoring", "plain-price"],
];

/** "No guarantee", "we want 500 customers": a mention that is not evidence. */
const NOT_A_FACT =
  /\b(?:no|not|never|without|non|don['’]?t|doesn['’]?t|can['’]?t|cannot|isn['’]?t|aren['’]?t|hope to|aim(?:ing)? (?:to|for)|want(?:s|ing)? to|goal|target|leave (?:us )?a|invent\w*|fake)\b[^.!?\n]{0,28}$/i;

function supported(row: Row, facts: string): boolean {
  return row.evidence.some((pattern) => {
    for (const m of facts.matchAll(pattern)) {
      if (!NOT_A_FACT.test(facts.slice(Math.max(0, m.index - 40), m.index))) return true;
    }
    return false;
  });
}

const BY_ID = new Map(LEVERS.map((l) => [l.id, l]));
const toLever = ({ id, label, line }: Row): Lever => ({ id, label, line });

export function getAdLever(id: string | null | undefined): Lever | null {
  const row = id ? BY_ID.get(id as LeverId) : undefined;
  return row ? toLever(row) : null;
}

export function pickAdLevers(args: {
  objective: AdObjectiveId | AdObjective;
  /** The brief, brand details and product facts as one text. */
  facts: string;
  seed: string;
}): Lever[] {
  const id = typeof args.objective === "string" ? args.objective : args.objective.id;
  const facts = args.facts.slice(0, 12000);
  let pool = (BY_OBJECTIVE[id] ?? []).filter((l) => supported(BY_ID.get(l)!, facts));
  const out: Lever[] = [];
  while (out.length < 2 && pool.length) {
    // The seed rotates among the three strongest the facts support.
    const top = pool.slice(0, 3);
    const chosen = top[hash(`${args.seed}:lever:${out.length}`) % top.length];
    out.push(toLever(BY_ID.get(chosen)!));
    const rivals = EXCLUSIVE.filter((g) => g.includes(chosen)).flat();
    pool = pool.filter((l) => l !== chosen && !rivals.includes(l));
  }
  return out;
}

export function adLeverLine(levers: readonly Lever[]): string {
  if (!levers.length) return "";
  const said = levers
    .slice(0, 2)
    .map((l) => l.line)
    .join("; ");
  return cut(`Why people say yes here: ${said}. Add nothing the facts don't state.`);
}
