# Brain

Decision record: [ADR-0032](adr/0032-brain-strategy-and-one-look.md).

Brain is the one place a workspace's knowledge lives: the four brains (Brand,
Audience, Competitors, Market) and the marketing strategy written from them.

## Where things are

| What                   | Where                                                              |
| ---------------------- | ------------------------------------------------------------------ |
| Route                  | `/w/<id>/app/brain?s=<section>&t=<place>` (`brainPath`)            |
| Window and tabs        | `src/components/app/BrainRoute.tsx`, `brain/BrainShell.tsx`        |
| Marks                  | `brain/BrainMark.tsx` (`BrainMark`, `BrainIcon`)                   |
| Characters             | `brain/BrainCharacter.tsx`, `brain/use-turns.ts`                   |
| Home                   | `brain/BrainHome.tsx` (presentational)                             |
| Today (Coach briefing) | `brain/home/TodayBrief.tsx`                                        |
| Strategy               | `brain/strategy/StrategyScreen.tsx` (+ `StrategyPanel`)            |
| Look, voice, media     | Inspo, `src/components/app/inspo/` ([ADR-0037](adr/0037-inspo.md)) |
| Coach pill             | `brain/BrainPulse.tsx`                                             |
| Data hooks             | `brain/use-brain.ts`                                               |
| Overview (pure)        | `src/lib/brain/brain.ts`                                           |
| Overview (server)      | `src/server/brain/overview.server.ts`, `src/server/fns/brain.ts`   |
| Strategy (pure)        | `src/lib/strategy/` (`contracts.ts`, `ground.ts`)                  |
| Strategy (server)      | `src/server/strategy/`, `src/server/fns/strategy.ts`               |
| Brand look (pure)      | `src/lib/brand-look/`                                              |
| Brand look (server)    | `src/server/brand-look/resolve.server.ts`                          |
| Lab                    | `/brain-lab` (`brain/BrainLab.tsx`), development only              |

## The four characters

Each brain is a character: the artist (Brand), the shopper (Audience), the
detective (Competitors), the analyst (Market). The owner's originals and their
cut-outs are in `docs/marketing/brain-characters/`; everything the product shows
is written from them by `scripts/brain-characters.py` (`cut`, `stills`,
`films <ffmpeg>`, `dance <ffmpeg>`). Never hand-edit `public/brains/`.

- **Small** (under about 60px): `BrainMark`, the still; under 14px, its glyph.
- **Large**: `BrainCharacter`, the still with its film played over it
  (`MatteFilm`: H.264 with the matte below the colour, 140-520 KB). It dances
  first, then does its own work, in turn.
- **The dances** come from Google Flow clips
  (`docs/marketing/brain-characters/clips/`, green or blue screen). The script
  cuts them (`CUTS`), takes the screen out and starts and ends them on the still.
- **The eyes are always the owner's solid black ones.** Flow likes to paint
  white eyes with brown irises: ask for "solid glossy black ovals, no white, no
  iris"; behind glasses the script lays the owner's own eyes back (`own_eyes`).
- **Never cut.** The character fills 63% of its frame (`FILL`), so a whole dance
  fits with at least 3.5% air on every side. The box is bigger than the
  character looks: size it for the dance and pull it in with negative margins,
  never with `overflow-hidden`. The "ever cut" test in
  `tests/integration/brain-lab.spec.ts` checks six screens at six sizes.
- **One acts at a time.** In a group, `useTurns` hands out the turns and each
  character gets `rest="cue"`. Never let all four move together.
- **In onboarding the character lives inside the scan bar** (`ScanDock`), small,
  one at a time (`brainAtWork`). Nothing opens from the bar.
- The website has its own player (`src/marketing/components/BrainFilm.tsx`).

## Sections

- `home` — tabs `overview` (default), `today`, `notes`.
- `brand` — `t` is a Brand DNA tile: `logo`, `identity`, `typography`, `colors`,
  `voice`, `headline`, `audience`, `notes`, `products`, `goal`. `look` and
  `assets` moved to Inspo and redirect there.
- `audience` — `t=customers` shows the customer notes kept on Brand DNA.
- `competitors`, `market`, `strategy`.

To open one from anywhere: `emitAppEvent("open:brain", { section, tab })`. The
older events (`open:brand-dna`, `open:audience`, `open:competitors`,
`open:marketing-coach`) still work and land on the matching section.

## The strategy

1. **Create** — `generateStrategy` gathers what the brains hold
   (`gatherStrategySources`), asks the premium model, and grounds the answer.
   The result is saved as a draft.
2. **Review** — a person edits (free) and presses "Use this strategy".
3. **Follow** — from then on the confirmed strategy is part of the context for
   Studio, chat, the Coach briefing and Autopilot planning.
4. **Refresh** — when a brain changes, the page says so and offers a rebuild.

Rules that must hold:

- A strategy may only name competitors the workspace tracks and market sources
  Market Brain collected. `groundStrategy` enforces it for model answers and for
  edits.
- A draft never reaches a generator.
- Nothing rebuilds or spends without a person's click.
- The first strategy is included; later rebuilds are `strategy_rebuild`.

## The look

`dna.look` is a `BrandLookSpec` (`src/lib/brand-look/spec.ts`): `writing`,
`visual`, `video`. `resolveLook(dna)` merges it with Brand DNA's colours, fonts,
voice, logo and rules into the `BrandLook` every generator reads. A workspace
with no look behaves exactly like plain Brand DNA (`customized: false`, no style
block in prompts). It is edited in Inspo (`inspoPath(id, "post" | "video" |
"voice")`).

## Fonts (Round 10)

- **Detection** (`src/lib/crawl/fonts.ts` pure, `src/server/fonts/detect.server.ts`):
  the scan reads Google links, inline styles, up to six linked stylesheets
  (plus two `@import`s, 400 KB each, through `safeFetch`) for `@font-face`
  families, self-hosted file names and the faces set on h1/h2/body/button
  selectors and font custom properties, and Adobe Fonts kits
  (`use.typekit.net/<id>.css`). Every signal scores a family
  (`rankFonts`); the model only orders equal scores (`pickDetectedFonts`) and
  can't add a family. When Inspo's site capture lands, the fonts the browser
  really drew re-rank Brand DNA's fonts while they are still what the scan
  wrote (`adopt-measured.server.ts`). A paid face's closest free one is shown
  in the source note (`nearestCatalogFont`).
- **Catalogue** (`FONT_CATALOG`, add never remove): every face has `scripts`.
  `scriptForLanguage`, `scriptPairFor` and `needsScriptPair` give a second
  pair (Arabic, Hebrew, Devanagari, Bengali, Tamil, Thai, CJK) when the
  content language needs it; it is stored on `look.visual.typography`
  (`script`, `scriptHeading`, `scriptBody`).
- **Pickers:** `BrandFontFields` (`brain/brand/look/BrandFonts.tsx`) in Inspo →
  Post look, Brand DNA → Typography (the Latin pair stays `dna.fonts`) and
  onboarding's language step ("Your fonts", detected pair pre-picked).
- **Uploads** (`/api/brand-fonts`, `src/server/fonts/uploads.server.ts`, pure
  `src/lib/brand-look/font-uploads.ts`): WOFF2/WOFF/TTF/OTF read from the
  bytes, 2 MB, licence tick, stored under `workspace/<id>/assets/fonts/` (or
  R2), listed on `typography.uploads` and re-checked on every server read
  (`uploadsOf`). Code drawing can't read WOFF2: upload a TTF/OTF for that.
- **Drawing** (`src/server/fonts/font-data.server.ts`): `loadFontFaces` /
  `fontDataFor(family, weight, script)` serve the brand's upload (its own name
  or the catalogue face it was mapped to), then memory, `public/fonts/bundled/`
  (`scripts/fonts/bundle-fonts.mjs`), the disk cache (`FONT_CACHE_DIR`, OS temp
  by default) and Google once. `loadFonts` in `carousel-render.server.tsx` is
  this.
- **Prompts:** with the `type` pack on, image prompts describe type in words
  (`describeFont`, `describeType` on `buildImagePromptDetailed`) and the
  director gets a script line (`pickScriptVoice`, `scriptVoiceLine`, pairing
  rules `bilingualRule`). Off, prompts are byte-identical.

## Updates and the Coach pill

`getBrainOverview` returns each brain's health (0–100), one line of news, a
merged list of updates and what is still missing. It reads existing rows only.
"New" is decided in the browser from a last-seen time in `localStorage`; it only
controls which marks glow.

## Checks

```bash
npx vitest run src/lib/brain src/lib/strategy src/lib/brand-look
npx vitest run --config vitest.live.config.ts tests/live/brain.live.ts
PLAYWRIGHT_BASE_URL=http://localhost:8081 npx playwright test tests/integration/brain-lab.spec.ts --project=integration --workers=1
```

## Finishing the removal of Brand Styles

After this version is deployed:

```bash
supabase db push --db-url "$SUPABASE_DB_URL"        # applies 20261012090000_drop_brand_styles.sql
node scripts/purge-brand-kit-files.mjs              # counts the old uploads
node scripts/purge-brand-kit-files.mjs --confirm    # deletes them
```
