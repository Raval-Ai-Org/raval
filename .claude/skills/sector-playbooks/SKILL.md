---
name: sector-playbooks
description: Mellox's 178 business types (sectors) and their playbooks (what to show, honest proof, buyer doubts, clichés) and the 1,202-brief example library, plus per-market notes (what to show, trusted proof, offers, local clichés per market group). Use when a post is off for a kind of business (a plumber, web agency, clinic, game studio), when adding or changing a sector, when a brief's "why it sells" line looks wrong, or when the sectors skill pack is being tuned or benchmarked.
---

# Sector playbooks (Round 9, pack `sectors`)

Decision record: `docs/adr/0053-creative-skill-packs.md`. Off unless
`FEATURE_FLAG_SKILLS_SECTORS_ENABLED=true` (or `_WS_<id>`).

## Where things live

- Research, with source and licence columns:
  `docs/studio/research-2026-11/sectors-*.md`. Never pasted into prompts.
- Browser-safe ids, kinds (product / service / hybrid / venue / digital) and
  match terms: `src/lib/studio/sectors/kinds.generated.ts`. Look-ups go
  through `sectorOf` in `kinds.ts`.
- Server-only playbooks: `src/server/studio/sectors/data.generated.ts`, read by
  `sectorPlaybook`, `sectorById` and `sectorLinesFor` in `select.server.ts`.
- Both generated files come from `node scripts/sectors/build-sectors.mjs`.
  Never hand-edit them. Ids are stored, so add, never rename.
- Example briefs: `evals/creative/briefs/g1..g10.json` (g7-g10 are Round 10), how to write them in
  `WRITING.md`, built by `scripts/briefs/build-briefs.mjs` into
  `src/server/studio/example-briefs.generated.ts`. The owner keeps all 1,202 (567 from Round 9, 274 from Round 10, 361 from Round 11);
  never cut any without a yes.

- Research files: `sectors-products-*`, `sectors-services-*` (Round 9, 86
  sectors), `sectors-round10-a/b` (Round 10, 40 more; the head of each lists
  the candidates skipped as duplicates of an existing sector).
- **Market notes** (Round 10, T11): `sectors-markets-a/b.md`, one JSON block
  per sector (`{"marketsFor": id, "markets": {group: {show, proof, offer,
  avoid}}}`), each field under 80 characters; one-word notes ("Stock") are
  dropped by the build. Group ids are the list in `src/lib/studio/markets.ts`
  (`north-america`, `uk-ireland`, `western-europe`, `gulf`, `south-asia`,
  `southeast-asia`, `east-asia`, `latin-america` are Tier 1, plus
  `nordics`, `eastern-europe`, `turkiye`, `levant-north-africa`,
  `sub-saharan-africa`, `oceania`). 60 common sectors have Tier 1 notes; the schema is
  optional, so add a group or a sector any time and rebuild.
- `moments` (at most 6 per sector) are read by the events work (Round 10 E27);
  use the same names as other sectors ("Ramadan", "Eid", "Back to school").

## How it reaches a piece

`skillLinesFor` (`src/server/studio/skill-lines.server.ts`) picks at most
three short lines:

- the sector's facts (what to show), then, when the brand's country (the
  caller's `country`, else `countryOf` from the "Main market", the site's
  domain or the content language) has a market note, one market line
  (`sectorMarketLine`: pictures get show + avoid, words get trusted proof +
  offers). The note replaces the general clichés line; an advertising rule
  always stays. No country or no note: exactly the Round 9 lines;
- one "why it sells" mechanism from `mechanismLineFor`, matched on the same
  goal and format, skipping ids used recently;
- the brand's type voice.

`skillLinesBody` caps them at 450 characters. A brief is never pasted into a
prompt.

## Adding a sector

1. Add it to the research notes with sources.
2. Run the build script.
3. Run `sectors.server.test.ts` and `example-briefs.library.test.ts`. They
   check that every sector is complete, has at least 6 briefs across 3 goals
   and 3 formats, and has no fake-proof or brand names.
4. Check that the 20 bench brands still map to the same industry.
5. Add 6 briefs (product, digital) or 7 (service, venue, hybrid) in a new
   `gN.json`, run `node scripts/briefs/build-briefs.mjs`, then prettier on
   the generated files (the build writes unformatted JSON).
6. Flags off must stay byte-identical: `creative-golden.test.ts`.
