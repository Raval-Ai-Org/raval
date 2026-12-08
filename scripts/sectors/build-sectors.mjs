// build-sectors.mjs — turns the Round 9 sector research
// (docs/studio/research-2026-11/sectors-*.md, JSON blocks) into
//   src/server/studio/sectors/data.generated.ts  (server-only, full playbooks)
//   src/lib/studio/sectors/kinds.generated.ts    (browser-safe: id, kind, match)
// Never hand-edit the generated files; edit the research and run
//   node scripts/sectors/build-sectors.mjs
import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "sectors-products-a",
  "sectors-products-b",
  "sectors-services-a",
  "sectors-services-b",
  // Round 10 (F35): 40 more sectors.
  "sectors-round10-a",
  "sectors-round10-b",
  // Round 11: 52 more, kept beside this script (a path, not a docs name).
  "scripts/sectors/research/sectors-round11",
];
// Round 10 (T11): optional sector x market notes, merged by id.
const MARKET_FILES = [
  "sectors-markets-a",
  "sectors-markets-b",
  "scripts/sectors/research/markets-round11",
];
// A bare name is a docs research file; a path is read as it is.
const pathOf = (name) => `${name.includes("/") ? name : `docs/studio/research-2026-11/${name}`}.md`;
// The group ids of src/lib/studio/markets.ts (a test keeps them in step).
const MARKET_GROUPS = new Set([
  "north-america",
  "uk-ireland",
  "western-europe",
  "nordics",
  "eastern-europe",
  "turkiye",
  "gulf",
  "levant-north-africa",
  "sub-saharan-africa",
  "south-asia",
  "southeast-asia",
  "east-asia",
  "oceania",
  "latin-america",
]);
const MARKET_FIELDS = ["show", "proof", "offer", "avoid"];
// A one-word note says nothing a writer can use; it is left out.
const VAGUE = /^(stock|clich[eé]s?|hype|claims|fear|exaggeration|stereotypes|sparkles)$/i;
const KINDS = new Set(["product", "service", "hybrid", "venue", "digital"]);
const LIMITS = { show: 200, wants: 140, doubts: 140, videoArc: 220, regulated: 120 };

// Match terms too generic to name a sector alone, and per-sector fixes found
// against the benchmark brands (a "tools" mention made an AI company a hardware store).
const GENERIC = new Set([
  "tools",
  "paint",
  "app",
  "apps",
  "design",
  "services",
  "online",
  "store",
  "shop",
  "products",
]);
const DROP = {
  // Hajj and Umrah operators have their own playbook (Round 10).
  "travel-agency": ["umrah packages", "hajj"],
  "hardware-building-supplies": ["plumbing", "electrical"],
  // A skincare or beauty brand says "personal care" too; it named them a detergent maker.
  "household-fmcg": ["personal care"],
};
// Words real brands' industry lines use (checked against live workspaces,
// 2026-11-25). Listed first so the 14-term cut never drops them.
const EXTRA = {
  "real-estate-agent": ["real estate"],
  cafe: ["tea stall", "chai", "karak"],
  "game-studio": ["game development", "game dev", "games studio", "mobile games", "playable ads"],
  "education-tutoring": [
    "higher education",
    "university",
    "college",
    "business school",
    "education",
  ],
  skincare: ["clean skincare", "acne"],
};

const sectors = [];
for (const name of FILES) {
  const md = readFileSync(pathOf(name), "utf8");
  for (const m of md.matchAll(/```json\s*([\s\S]*?)```/g)) {
    let s;
    try {
      s = JSON.parse(m[1]);
    } catch {
      continue;
    }
    if (!s || typeof s.id !== "string") continue;
    if (!KINDS.has(s.kind)) throw new Error(`${s.id}: bad kind ${s.kind}`);
    for (const [k, max] of Object.entries(LIMITS))
      if (s[k] && String(s[k]).length > max) s[k] = String(s[k]).slice(0, max);
    sectors.push({
      id: s.id,
      label: s.label,
      kind: s.kind,
      parent: s.parent,
      match: [
        ...new Set([
          ...(EXTRA[s.id] ?? []),
          ...(s.match ?? []).map((x) => String(x).toLowerCase()),
        ]),
      ]
        .filter((t) => !GENERIC.has(t) && !(DROP[s.id] ?? []).includes(t))
        .slice(0, 14),
      show: s.show,
      proof: (s.proof ?? []).slice(0, 5),
      wants: s.wants,
      doubts: s.doubts,
      cliches: (s.cliches ?? []).slice(0, 3),
      angles: (s.angles ?? []).slice(0, 4),
      carousels: (s.carousels ?? []).slice(0, 3),
      videoArc: s.videoArc,
      typeVoices: (s.typeVoices ?? []).slice(0, 3),
      moments: (s.moments ?? []).slice(0, 6),
      ...(s.regulated ? { regulated: s.regulated } : {}),
    });
  }
}
const markets = new Map();
for (const name of MARKET_FILES) {
  const md = readFileSync(pathOf(name), "utf8");
  for (const m of md.matchAll(/```json\s*([\s\S]*?)```/g)) {
    const b = JSON.parse(m[1]);
    if (typeof b?.marketsFor !== "string") continue;
    if (markets.has(b.marketsFor)) throw new Error(`duplicate market notes ${b.marketsFor}`);
    const out = {};
    for (const [group, note] of Object.entries(b.markets ?? {})) {
      if (!MARKET_GROUPS.has(group))
        throw new Error(`${b.marketsFor}: unknown market group ${group}`);
      const clean = {};
      for (const f of MARKET_FIELDS) {
        const v = String(note?.[f] ?? "").trim();
        if (v.length > 80) throw new Error(`${b.marketsFor} ${group} ${f}: over 80 characters`);
        if (v && !VAGUE.test(v)) clean[f] = v;
      }
      if (Object.keys(clean).length) out[group] = clean;
    }
    markets.set(b.marketsFor, out);
  }
}
for (const s of sectors) {
  const note = markets.get(s.id);
  if (note) s.markets = note;
}
for (const id of markets.keys())
  if (!sectors.some((s) => s.id === id)) throw new Error(`market notes for unknown sector ${id}`);

const ids = new Set();
for (const s of sectors) {
  if (ids.has(s.id)) throw new Error(`duplicate sector ${s.id}`);
  ids.add(s.id);
}
sectors.sort((a, b) => a.id.localeCompare(b.id));

const head = (what) =>
  `// GENERATED by scripts/sectors/build-sectors.mjs from docs/studio/research-2026-11.\n// ${what} Never hand-edit; ids are stored: add, never rename.\n`;
writeFileSync(
  "src/server/studio/sectors/data.generated.ts",
  `${head("Full sector playbooks (server-only).")}import "server-only";\nimport type { SectorPlaybook } from "./types";\n\nexport const SECTOR_PLAYBOOKS: readonly SectorPlaybook[] = ${JSON.stringify(sectors, null, 2)};\n`,
);
writeFileSync(
  "src/lib/studio/sectors/kinds.generated.ts",
  `${head("Browser-safe sector ids, kinds and match terms.")}import type { SectorKindRow } from "./kinds";\n\nexport const SECTOR_KINDS: readonly SectorKindRow[] = ${JSON.stringify(
    sectors.map((s) => ({ id: s.id, kind: s.kind, parent: s.parent, match: s.match })),
  )};\n`,
);
console.log(`${sectors.length} sectors`);
