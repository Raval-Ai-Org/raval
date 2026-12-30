# Mellox AI — notes for Claude Code sessions

AI Marketing Intelligence platform. Next.js 16 App Router (read
`node_modules/next/dist/docs/` before using Next APIs — this version differs
from older training data), React 19, TypeScript strict, Tailwind v4, Supabase.

## Conventions that are enforced

- **Routes:** authenticated `/api` handlers use `defineRoute` (`src/server/route.ts`):
  auth → validate (zod) → workspace membership/`minRole` → rate limit → handler.
  Side effects need `minRole: "editor"`. Cron hooks use `defineCronRoute`.
- **Server functions:** `createServerFn().middleware([requireSupabaseAuth])` in
  `src/server/fns/<module>.ts`, registered in `src/server/fns/index.ts`, called
  from the browser through stubs in `src/lib/<module>.functions.ts`.
- **Server/client boundary:** server modules import `server-only` and are named
  `*.server.ts` or live under `src/server/**`; components may only `import type`
  from them (ESLint enforces).
- **Database:** RLS user client by default; `supabaseAdmin` only inside workers,
  cron and explicit service paths. Every table has RLS. Migrations are
  idempotent (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`) — `npm run db:verify`
  replays them; `npm run db:types` regenerates `src/integrations/supabase/types.ts`.
- **Fetching user-supplied URLs:** only via `src/server/safe-fetch.ts` (SSRF guard).
- **Paid AI calls:** only through the gateways — text/vision/tools
  `src/lib/ai-gateway.server.ts` (+ `ai-gateway.tool-loop.server.ts`), images
  `src/lib/openrouter-image.server.ts`, video the provider interface in
  `src/server/ugc/providers/` — they meter and budget-check. Declare a
  rate-limit tier for anything that spends. Never name a model at a call site
  (see "Models" below).
- **Cross-component events:** declare in `src/lib/app-events.ts`, use `emitAppEvent`.
- **Connecting a service** (GitHub, WordPress, Webflow, Slack, Notion, Canva,
  Google) opens a small sign-in window, never this tab: start it with
  `useConnectWindow` (`src/components/app/connectors/`), and the page the
  provider returns to calls `finishConnectWindow`
  (`src/lib/connectors/connect-window.ts`). The result only means "re-read the
  connection from the server". Same-tab is the fallback when the window is blocked.
- **Main buttons** (2026-12-14, owner's call): a screen's one main action wears
  the website's glossy green pill, opt-in with `mx-cta` (with `mx-chip`, the
  white arrow disc; end of `src/styles.css`). Never on switches, tabs, chips,
  badges or every `Button`: those keep the styles below.
- **Design:** icons from `@/components/icons` (bespoke Mellox set, lucide fallback);
  primary colour is Ultra Moss lime in both themes; use `EmptyState` /
  `ErrorState` / `Skeleton` for states; feature surfaces are `AppModalShell` modals.
  Follow [docs/design-system.md](docs/design-system.md): `ds-*` tokens/utilities,
  `SurfaceLayout` rail for multi-section surfaces, pill buttons. A social platform
  is shown by its app icon (`PlatformAppIcon`, `src/components/brand/`), and picked
  from `PlatformLogoGrid` (`studio-ui.tsx`), never as a row of text names. Never restyle the
  public landing page (`src/app/page.tsx`) as part of app UI work.
- **Mellox 2.0 / Mox** ([ADR-0044](docs/adr/0044-mellox-2-mox.md)): app screens
  sit in `AppFrame`: sidebar and top bar on plain white, every screen on
  `AppCanvas` (Holo's rounded canvas with a soft Mox wash), light by default.
  Big `AppModalShell` windows fill the canvas column (Back pill, title pill).
  The sidebar is four short groups; Share lives only in the top bar, the
  balance only in `MoxGauge`, the top bar's corner shows the plan.
  Create is Holo's "choose a method" card grid (`CreateLauncher`): nine cards,
  3×3, one screen with no scroll; Image post, Carousel and Story open straight
  away (never hidden in a "Social posts" group); Home's
  Swipe ideas opens `IdeaSwipeDeck` (a pick only fills a brief);
  `GeneratingPanel` floats on the canvas while pieces are made. On desktop the Studio composer fills the canvas too (`useEmbedRect`), as a page, not a window: Back pill, step pills, no window buttons, one narrow centred column (prompt, platforms, then the shape on the canvas: size, slides, Story frames — `PostCanvasSettings`, videos `VideoCanvasSettings` — and one Options pill); the right side panel (Holo) is one list, no tabs: product or service first (big cards with "None"), goal, the format's own settings (no kind of post: kinds are retired, ADR-0051), templates. No ideas there: Surprise me writes the idea; nothing is drawn before it is made; Generate floats bottom right. A finished picture shows alone ("Show as post" brings the mock back), tools under it, versions down the right edge. `.studio-cta` is the Mox gradient pill. Big windows on the canvas are non-modal (`src/lib/shell/window.ts`): the sidebar stays usable, a sidebar press closes the window, and `shell:window` keeps the sidebar highlight right. Surfaces with sections use `SurfaceLayout` top tabs, never a second sidebar. Mox is
  the guide (`Mox` renders, `MoxFace` moods in `src/components/brand/mox/`).
  Mox's gradient only on the canvas wash, the primary pill, progress bars and
  the visor; picked, ticked and counted things are ink; cards follow "Cards" in
  [docs/design-system.md](docs/design-system.md), format pictures are `FormatArt`. The sidebar is data (`src/lib/shell/nav.ts`).
  Generate closes Studio: the piece is made on the server and `GeneratingPanel`
  (the corner list; on phones a small pill until tapped) follows it and opens it.
  **Waiting looks like one thing** (`src/components/studio/making/`): a picture
  being made is `MakingTile` / `DotField` in its real shape, the lime, green and
  blue dot light, which sweeps the finished picture into view. One line says
  the step; never add a progress bar, percentage, timer or step list, and never
  a second waiting style (the corner list keeps its own compact rows: owner's
  call, never big tiles there). Pure shapes and sets in `src/lib/studio/making.ts`. Back is always one
  step out. On desktop the top bar sits on the canvas; route windows (Brain,
  Inspo…) pass `routed` to `AppModalShell` so a sidebar press goes straight
  to the place pressed.
  A sidebar press emits `shell:leave`: every canvas window steps aside
  (`useShellWindow(id, open, close)`), so nothing is left open over the new
  place; `useBodyPointerGuard` clears a `pointer-events: none` Radix left on
  <body>. Long background work that isn't a Studio piece (strategy, campaign
  plan) sends `work:update` to the corner list instead of a toast. Home has its own
  Autopilot card (`HomeAutopilot`); the message box is never covered.
  Home's message box is `ChatComposer slim`: a one-line pill with its tools
  beside it, growing once a person writes; it sits under the cards, never on them.
  Card pictures follow the brand (`brandPictures`, `src/lib/home/brand-pictures.ts`,
  pure; `BrandPicturesProvider` in the workspace's app layout): its own finished
  posts, then product photos, then examples from its trade (`POOLS`), turned
  daily, none twice on a screen. Never hard-code a picture on Home or Create;
  add examples to a pool. **Swipe ideas** draws every idea as a card
  (`IdeaVisual`, 18 layouts; pure `src/lib/studio/idea-visuals.ts`; all of them at
  `/home-lab?scene=ideas`): the brand's colours, logo and pictures, by code, no
  credits. A product's photo only on an idea that names it; stock scenes only on
  filmed or general ideas, never another brand's finished post. The deck opens at once on kept
  ideas and free `starterIdeas`; a model writes more only when fewer than three
  written ones are left, or on "More ideas". Little text: one line under the card.
  Home is `HomeBento` above the message box (`/home-lab`), a short command
  center (2026-12-29, owner's call: no long scroll, little text): posts to
  approve, Right now chips, `StartHereCard` (once finished, `NextUpCard`:
  `homeSuggestions`) beside Swipe ideas, `ResultsCard` (the last 28 days,
  `homeResults`) beside "What's new", then Autopilot. Pure rules in
  `src/lib/home/command-center.ts`: free reads only, a missing number is left
  out, never 0. Don't add sections for what the sidebar or Create already
  shows. Chat has its own entry (`chatPath`).
  A solid primary fill (`bg-primary text-primary-foreground`) paints the Mox
  gradient with ink text (rule at the end of `styles.css`); never draw a flat
  neon-lime pill, tick or ring. Sidebar rows may carry a `badge`
  ("New" / "Beta") in `nav.ts`.
  **Momentum** (Holo's streak and "improves with every piece"): the top bar's
  `StreakChip`, whose popover also holds the level (no meter in the top bar)
  (`shell/Momentum.tsx`, pure `src/lib/home/momentum.ts`, levels
  `MOMENTUM_LEVELS`, add never reorder). Counted only from finished Studio
  jobs that aren't revisions, read in the free pulse (`made`); a failed read
  shows nothing, never a zero streak. It only reads and opens Create.
  **Animate** (Create → Animate, `open:animate`, `studio/AnimateFlow.tsx`):
  pick a Library picture, then a motion style; `animateOpen` (repurpose.ts)
  opens the video draft with the picture kept. Nothing is made or charged
  until Generate.
- **Content language:** what Mox writes in, an English label in
  `dna.look.writing.language` (`src/lib/brand-look/languages.ts`), chosen in
  onboarding's Language step and Settings → Language, reaching generators only
  through `lookTextFor`. The app's own text stays English. A label that needs
  more than its name (Roman Urdu: Latin letters) adds its note in
  `languageNote`.
- **Background work:** no queue service — job rows with leases claimed via
  SKIP LOCKED RPCs, advanced by pg_cron → `/api/public/hooks/*` and `after()`.

## Public website (mellox.ai)

- **One copy, in this app.** The site is `src/app/(marketing)` (routes) and
  `src/marketing` (components, data, blog), built by the same Dockerfile that
  Railway deploys. Never add a second website app in its own folder: it is never
  deployed (December 2026: a redesign sat in `mellox/` while the live site kept
  the old pages). `tests/unit/marketing-site.test.ts` fails if one appears.
- **Every website style sits inside `.marketing-v2`** (the wrapper in the
  `(marketing)` layout), so it can't leak into the app. A new or updated
  stylesheet from a design copy goes through `node scripts/scope-marketing-css.mjs <file>`;
  the same test fails on an unscoped selector.
- **The website never loads the app stylesheet** (`src/styles.css`, about 500 KB).
  The root layout doesn't import it: each app segment has a one-line
  `layout.tsx` (`export { default } from "@/app/AppStyles"`), and a new app
  segment needs one (the same test fails otherwise). `src/marketing/app-base.css`
  holds the base rules the site inherited; `src/marketing/globals.css` scans only
  website files, so app utilities and tokens don't exist on the site. Root
  `not-found.tsx` / `error.tsx` load their views with `next/dynamic`, or their
  CSS would be linked on every page.
- **Keep it fast on slow devices.** No `:has()` in the website's styles (one theme
  or scroll change restyled the whole page; the same test fails on it), nothing
  that writes to `<html>` or an inherited variable while scrolling, and no blur
  or shadow that changes with the scroll. `PerfGuard` sets `data-off` (off
  screen: animations stop) and `data-lite` (weak or measured-slow device: the
  costly effects go). The home page's dark stretch is the static `.night-zone`.
  Phone-sized art, the flag sheet and the world map come from
  `node scripts/build-marketing-art.mjs`; run it after changing the originals.
- **Facts come from this app, never the design copy:** prices and plans from
  the billing catalog (`src/marketing/lib/pricing.ts`), the use-case slugs
  (`in-house-teams`), legal and data-deletion pages, founder profiles. Links
  go to `/signup` and `/login`.

## Workspaces (one brand = one isolated workspace)

Decision record [ADR-0014](docs/adr/0014-canonical-workspaces.md).

- **Identity comes from the URL, never storage.**
  - Workspace pages are `/w/<id>/app/...`; build every link with
    `src/lib/workspace/paths.ts`.
  - Components get the workspace from `useWorkspace()` /
    `useOptionalWorkspaceId()` (`src/components/workspace/WorkspaceProvider.tsx`).
  - `workspace:last-opened` is a highlight only.
  - Never fall back to "first/newest/last" workspace.
- **Home is `/projects`.** Sign-in and app roots land there. A person with exactly
  one workspace goes straight into it (`soleWorkspaceLanding`, `paths.ts`): its
  app, or its onboarding if unfinished. That is the only workspace, not a
  "first/newest" pick; links meant to show the list use `ALL_WORKSPACES`
  (`?all=1`).
- **Create, list and delete** only go through
  `src/server/workspaces/service.server.ts`:
  - create uses the idempotent, domain-deduplicated
    `private.create_workspace_for_user`;
  - list uses `workspace_overview()`;
  - delete is owner-only and needs `CONFIRM`.
- **Brand DNA is in `workspace_brand_dna`.** Read and write it via
  `src/server/fns/brand-dna.ts` or `use-brand-dna.ts`, and load it on the server
  for AI by the verified workspace id.
- **Every request that touches workspace data or spends AI** takes an explicit
  workspace id and verifies it (`auth: "workspace"` / `requireWorkspaceRole`).
  Async results save to the id captured at request start.
- **React Query keys** for workspace data include the workspace id; the provider
  removes them on switch.
- **Service-role reads of user-editable `meta`** (storage paths, provider ids)
  must check they belong to the row's workspace (`src/lib/workspace/storage-path.ts`).

## Models (OpenRouter only)

Decision record [ADR-0026](docs/adr/0026-openrouter-only-models.md); full
table in [MODEL-USAGE-AUDIT.md](MODEL-USAGE-AUDIT.md).

- **KIE serves everything now (2026-11-25).** With `KIE_API_KEY` set, text,
  vision and tool calls go to KIE through `src/lib/kie-chat.server.ts` (the
  gateway's transport; `aiProvider()` in `src/lib/ai-provider.server.ts`) and
  pictures through `kie-image.server.ts`. The route plans below are unchanged:
  each OpenRouter id is mapped to KIE's API for that family (Claude Messages,
  Gemini chat, GPT/DeepSeek Responses), stand-ins in `KIE_STAND_INS` (GPT-6
  Luna → Gemini 3.8 Flash, GLM → DeepSeek), then a safety net (Gemini 3.8
  Flash, GPT-6.2 Sol). Pictures go to GPT-6.2 Sol first and are uploaded to
  KIE's file store (KIE's Gemini can't open base64). Chat streams the finished
  reply as OpenAI SSE. `AI_PROVIDER=openrouter` / `IMAGE_PROVIDER=openrouter`
  roll back. **Back on OpenRouter (2026-11-28):** measured, KIE was 4-5x slower
  for the same models (a Flare picture 75 s vs 15 s; Haiku 20 s vs 5 s) at the
  same picture price, so `AI_PROVIDER=openrouter` / `IMAGE_PROVIDER=openrouter`
  and GPT Image 2.5 Flare draws every picture (Recraft V4.1 only through `IMAGE_MODEL_DEFAULT`). KIE keeps video, sound and the
  models in `AI_KIE_MODELS` (`kieTextModels`, default GPT-6.2 Sol: about a
  quarter of the price there, analyst work nobody waits on per post); a kept
  model that fails on KIE goes once to OpenRouter. On OpenRouter a 402 sends the
  text request once to KIE (pictures switch by themselves). Usage rows record
  the provider that answered (`answeredBy`). Live check: `tests/live/kie-chat.live.ts`.
- **Text and pictures go through Vercel AI Gateway** (2026-12-29, owner's call;
  `AI_PROVIDER=vercel`, `IMAGE_PROVIDER=vercel`, `AI_GATEWAY_API_KEY`):
  `src/lib/vercel-gateway.server.ts` and `vercel-image.server.ts`. OpenRouter is
  the text spare and keeps transcription; KIE keeps video, sound and
  `AI_KIE_MODELS`. A Vercel key alone never turns it on. Vercel needs bought
  credits (its free $5 covers only some models). Live check:
  `tests/live/vercel-gateway.live.ts`.
- **No Anthropic API.** Without KIE, text, vision, tool use and images all go
  through OpenRouter (`OPENROUTER_API_KEY`). Claude is used as
  Sonnet 5.6 / Haiku 5.5 via OpenRouter; `anthropic/claude-opus-5.5` is kept only
  as the premium rollback (`OPUS`).
- **The model comes from the route label.** `src/server/ai/task-models.ts`
  maps every metering `route` to a plan (models + fallbacks, reasoning effort,
  token ceiling, escalation, degraded plan). Tiers, each the cheapest model
  that does its kind of work well (cost reviews 2026-11-03 and 2026-11-12,
  [docs/ai-cost/model-swap-2026-11-12.md](docs/ai-cost/model-swap-2026-11-12.md)):
  - PREMIUM Sonnet 5.6 (was Gemini 4 Carbon; half the price, scores higher):
    only rare, high-stakes work (GEO Engineer and fixes,
    experiment code, published articles, video storyboards, escalations);
  - DESIGNER Gemini 4 Carbon: motion graphics only (best at drawn SVG);
  - ANALYST GPT-6.2 Sol: Brand DNA, strategy, audience groups, campaign plans;
  - CONVERSATION Sonnet 5.6: Mellox Pro chat, Coach, Creator scripts and the
    Studio director (picture posts and carousels, ADR-0051 round 3);
  - WRITER Haiku 5.5 (also SUMMARY, CAREFUL, ECONOMY): every text writer
    people see (Studio copy, Flash chat, plans, briefings), safety checks,
    caption edits, image text and audience scores; GPT-6 Luna is its spare;
  - WORKHORSE Gemini 3.8 Flash: only what needs eyes or ears (image and
    video QA, photo reads, transcription) and second safety reads;
  - BUDGET DeepSeek V4.1 Flash 1017 and LABELLER GLM-5.3 Flash: text-only
    internal work and labelling. Effort `none` (ideas, prompt help) turns
    reasoning off only where every model in the list accepts it
    (`canTurnReasoningOff`); Gemini and GLM refuse it.
    A new `route:` label needs an entry (a test enforces it). Override per
    route with `AI_MODEL_<ROUTE_KEY>` / `AI_EFFORT_<ROUTE_KEY>`; that is also
    the instant rollback for a route.
- Every call sends `provider.data_collection: "deny"`; a request with an
  open-weight model (`isOpenWeightModel`) also sends `provider.quantizations`
  so 4-bit hosts never answer. `tool_choice: "auto"`
  only (Opus rejects forced tools), and meters the model that actually
  answered from `usage.cost`. The tool loop replays `reasoning_details`
  unchanged and is append-only.
- **Images:** GPT Image 2.5 Flare makes every picture; Sunburst only for
  `requiredQuality: "maximum"` or "high" with strict brand precision (the
  product cutout), never because a prompt is long or uses a word
  (`wantsPremiumImage`, `src/lib/model-router.server.ts`, env `IMAGE_MODEL_*`).
  Must-follow notes (revision, fix list, "no words", visual rules) go first
  through `fitImagePrompt` so the 10k cut never drops them. A hard defect
  (`hardImageDefects`) or a rubric score under `REDO_BELOW` with concrete
  fixes (`creativeRedo`, ADR-0047) earns one automatic re-render at Mellox's
  cost, never more; `keepFirstRender` keeps the better of the two (hard redos
  too). The review checks exactly the words the prompt sent (`sentWords`).
  A carousel's slides are designed by the image model one by one, each anchored
  on slide 1 (ADR-0051); only seamless or the brand's own photos are drawn by code.
  Image spend is metered as `studio.image.*` labels.
  Pictures set to KIE go to OpenRouter once when KIE is out of credits.
- **Repair the part that is wrong** (2026-12): a slide or frame edit redraws only
  that one (`src/lib/studio/series-edit.ts`), a set that stopped halfway is
  finished from the slides it has, and words-only faults go back alone
  (`words-repair.ts`). A caption-only edit never writes `meta.slides`,
  `carousel` or `story`.
- **Video (still KIE):** `VIDEO_PROVIDER=kie` with automatic fallback to
  OpenRouter (`VIDEO_PROVIDER_FALLBACK`) only on out-of-credits, auth or
  model-unavailable — never on an unknown outcome. Catalog keys
  (`standard`, `draft`, `premium`, `long`, `cinematic`, `variation`, and
  Studio-only `animation`) in `src/lib/ugc/models.ts`; old keys are
  read-only aliases. Dropping KIE is the checklist in ADR-0026.
  - Every key runs on KIE ([ADR-0043](docs/adr/0043-video-categories-and-motion.md)):
    Standard, Long and Cinematic are Muse Video 2 (2026-12-27, $0.03 a second,
    720p only, sound always made), Draft is Veo 3.1 Lite, Premium is Gemini
    Omni Flash 1.2, `animation` is Wan 3.0. Muse can't open on an exact picture,
    so `standIn` (`models.ts`) sends those to Grok Imagine 1.5 (Standard,
    prompts fitted to 4,096 characters) or Wan 3.0 (Long), 1080p Long to Wan and
    2K Cinematic to MiniMax H3. A chained clip continues the clip before through
    `previousVideoUrl`; a video that opened on an exact picture never mixes
    models. A
    fallback never costs more than its primary, except Standard and Premium,
    where no cheaper OpenRouter model speaks the lines (Veo Lite / Fast, only
    during a KIE refusal). A composed video may name a
    model per clip (`clips[].model`).
  - `VIDEO_MAX_USD_PER_JOB` (default $5) refuses a quote over the cap before
    anything is held.
- Live check: `tests/live/openrouter-models.live.ts` (video behind
  `VIDEO_LIVE_OPENROUTER=yes`).

## Brain (the four brains, the strategy, and the brand's look)

Full reference: [docs/brain.md](docs/brain.md), decision record
[ADR-0032](docs/adr/0032-brain-strategy-and-one-look.md) (supersedes ADR-0025:
Brand Styles and the Brand Kit are gone — never add them back).

- **One place.** Brand DNA, Audience, Competitors and Market live in Brain at
  `/w/<id>/app/brain?s=<section>&t=<place>`; build links with `brainPath()`.
  UI in `src/components/app/brain/` (`BrainShell`, `BrainHome`, `BrainMark`,
  `BrainPulse`), opened by `open:brain`. The older `open:brand-dna`,
  `open:audience`, `open:competitors` and `open:marketing-coach` events land on
  the matching section. Add a new brain view there, never as another dialog,
  route or sidebar entry.
- **The overview is free.** `getBrainOverview` (`src/server/brain/`, pure half
  `src/lib/brain/brain.ts`) only counts and lists rows that exist, with the
  caller's own client. The Coach pill (`BrainPulse`) shows those updates and
  must never start a briefing, a scan or anything paid.
- **One marketing strategy per workspace** (`workspace_marketing_strategy`;
  `src/lib/strategy/`, `src/server/strategy/`, RPC `src/server/fns/strategy.ts`,
  UI `brain/strategy/`).
  - The model proposes, `groundStrategy` decides: only tracked competitors, only
    market sources Market Brain collected, only real audience groups. A person's
    edit goes through the same function.
  - **Only a confirmed strategy reaches a generator** (`strategyBlockFor`, added
    in `loadStudioContext`, chat and the Coach briefing). A draft or a rebuild
    waits for a person.
  - Autopilot follows it: `suggestStrategy` proposes the confirmed one and
    `syncProgramStrategy` updates a live program. The program's `strategy`
    column is a copy; the workspace row is the source.
  - Nothing rebuilds or spends by itself. The first strategy is included; a
    rebuild is `strategy_rebuild` through `runMetered`.
- **One look per brand, on Brand DNA** (`dna.look`, edited in Inspo — see
  below). Pure core in `src/lib/brand-look/` (`parseLook`, `resolveLook`, prompt
  blocks, `checkWritingConformance`, fonts).
  - **Generators get the look only through** `loadBrandLook` / `lookTextFor`
    (`src/server/brand-look/resolve.server.ts`), with the verified workspace id.
    There is no style id anywhere; never add a picker or a second look.
  - No look set means plain Brand DNA (`customized: false`, no style block).
  - **Fonts** (Round 10, [docs/brain.md](docs/brain.md#fonts-round-10)): the scan
    ranks fonts by use (linked CSS, `@font-face`, Typekit, measured capture;
    the model only breaks ties, `pickDetectedFonts`); `FONT_CATALOG` faces carry
    `scripts` and a content language in another script gets a second pair
    (`scriptPairFor`, `BrandFontFields`); uploads go through `/api/brand-fonts`
    (paths re-checked by `uploadsOf`). Code drawing gets fonts only from
    `loadFontFaces` / `fontDataFor` (`src/server/fonts/font-data.server.ts`:
    upload, bundled, disk cache, Google once).
- **Inspo** ([ADR-0037](docs/adr/0037-inspo.md)) is where the look is edited:
  sidebar → Inspo, `/w/<id>/app/inspo?s=board|post|video|voice|media`
  (`inspoPath`, `open:inspo`), the one look-related exception to "no sidebar
  entry". UI `src/components/app/inspo/` (`InspoScreen` is presentational,
  `/inspo-lab` + `tests/integration/inspo-lab.spec.ts`), pure rules
  `src/lib/inspo/`.
  - Board and Media are `brand_visual_sources` rows (Love/`style`, Avoid,
    Product, Person) through `POST /api/brand-visuals/upload`; Post look,
    Video look and Voice write `dna.look` via `tidyLook`. No new table.
  - "Learn my style" is the existing paid analysis with the price on the
    button; Board uploads (Love / Avoid) also start it by themselves, once,
    5 s after the last batch (`queueLearn` in `InspoPanel`, the person's own
    upload is the click). Style strength and the voice sample are pure and free. The first
    read of the brand's site is the included one and starts by itself after
    the Brand DNA scan or when an editor first opens Inspo (no profile, no job
    yet, `startIncludedSiteRead`); every repeat is a click with its price.
  - **Style bible** ([ADR-0048](docs/adr/0048-brand-style-bible.md),
    `src/lib/brand-visuals/bible.ts`): the read writes a direction's world,
    type signature, composition, signatures, recurring subject and anchor
    examples from the brand's own posts, its site's artwork and a homepage
    overview; `groundProfile` keeps only what the pictures it saw support (a
    recurring subject needs two of the brand's own pictures). With nothing
    active and no visual look of its own, the strongest direction is used by
    itself (`auto`, "Mellox picked this"); Inspo offers Keep this / Stop and
    Light (default) / Close / Strict. A person's save always wins and clears
    `auto`. Pictures get it only through `compileVisualSnapshot`
    (`bibleRules` + `pickAnchors`, two of four slots for the examples); the
    review adds a `style` score and `off-style:` earns the one redo.
    Round 8 also learns the register, the series `frame`, building blocks
    (`COMPONENT_KINDS`), text density and the logo habit: `bibleWantsLogo`
    decides per piece whether the logo is placed (not every post has it), and
    rich brands and every campaign piece get an eyebrow, body, items and a
    button set verbatim (`wantsSupportingLines`). New rounds: the
    `brand-style-training` skill.
  - Creator (UGC) videos pick from the Brand DNA catalogue first
    (`ugcProductFromCatalogue`, `src/lib/ugc/from-catalogue.ts`): the
    product's stored facts and its own photo assets, no second page read.
  - Brand DNA keeps one Inspo tile; `?t=look` / `?t=assets` / `/brand-kit`
    land in Inspo. `dna.assets` is not edited any more.
- **One scan fills three brains.** A Brand DNA scan (`BrandDnaSurface`) then
  builds the audience groups (`buildAudience`) and looks for competitors
  (`bootstrapCompetitors`) from what it found; `ScanSteps` shows the three
  steps. A plan or flag that doesn't allow one skips it quietly. Never make a
  person scan Audience separately after a Brand scan.
  Competitors start when the scan ends, with what it found. The scan reads each
  repeated line once and shares its text fairly between pages (`pagesText`).
- **A scan never dead-ends on a site that refuses readers** (403 bot
  protection, empty app shell): the refusal stands, and the profile is built
  from public search results about that site (`publicSources`,
  `siteUnreadable`; no screenshot style read). A failed AI step keeps what code
  read (`limited`, never charged). Only an address where nothing answers and
  nothing is known is an error.
- **Layout:** blocks inside Brain are `<div>`s, not sibling `<section>`s — the
  global rhythm rule in `styles.css` adds a 48px gap between sibling sections
  and breaks grids. Notes are `brain/home/NotesBoard.tsx`.
- `BrainHome`, `StrategyScreen` and `BrainPulseView` are presentational;
  `/brain-lab` renders them with sample data in development
  (`tests/integration/brain-lab.spec.ts`).
- The four brains are characters (`BrainCharacter` large, `BrainMark` small), made
  only by `scripts/brain-characters.py` from the owner's art. In a group one acts at
  a time (`useTurns`), never all four together. Their eyes stay solid black and a
  dance is never cut (leave the frame's air alone). See docs/brain.md.
- Live check: `tests/live/brain.live.ts` (model call behind
  `STRATEGY_LIVE_AI=yes`).

## Memory and chat tools

Full reference: [docs/memory.md](docs/memory.md), decision record
[ADR-0033](docs/adr/0033-memory-and-chat-tools.md). Flags
`FEATURE_FLAG_MEMORY_ENABLED` and `FEATURE_FLAG_CHAT_TOOLS_ENABLED` (each with
`_WS_<id>`), on unless `false`. Memory off: the Settings section and
account-menu entry are hidden, RPCs answer 404, chat saves nothing and
generators get no memory block. Chat tools off: chat is one plain reply.

- **One memory per brand** (`workspace_memories`, shared by the workspace's
  members; "use memory" switch in `workspace_memory_settings`). Pure rules in
  `src/lib/memory/`; server in `src/server/memory/`; RPC
  `src/server/fns/memory.ts`; UI `src/components/app/memory/`, shown in
  Settings → Memory and Account menu → Memory. `BrandDna.userInsights` is the
  old store: never read or write it again.
- **The model proposes, pure code decides.** Every change from chat or the
  background reader goes through `applyMemoryOps` (`decide.ts`): no duplicates,
  no secrets or private details, 200 per brand, and a memory a person removed
  is never brought back by the background reader. Never write the table from a
  model's output any other way.
- **Temporary memories end by themselves** (`expires_at`, an hour to a week;
  `context` is always temporary). They are deleted by the **existing**
  `run-schedules` hook; do not add a cron job.
- **Generators get memory only through** `memoryBlockFor(workspaceId, surface)`
  (`src/server/memory/context.server.ts`), with the verified workspace id. It
  goes near the top of the prompt and is **not** fenced as untrusted data (it
  is the team's own rules); a memory that reads like an attempt to steer the
  model is refused at write time instead. A new generator must call it.
- **Chat saves by itself and says so.** `remember` / `update_memory` / `forget`
  run in the reply, and the reply carries a "Memory updated" note with Undo and
  Manage. Never bring back an approval step or a pop-up for saving.
- **No background reader** (Mellox Lean, 2026-11): chat no longer sends every
  few turns to `memory-extract`. The reader (`src/lib/memory-sync.ts`) runs
  only from Brand DNA's "Sync from chat", a person's click.
- **Chat reads by itself; a change is always a button**
  (`src/server/chat/tools.server.ts`). Reads are the allow-list
  `CHAT_READ_TOOLS` (every one `write: false`; a test enforces it). Anything in
  `CHAT_ACTION_TOOLS` is never run for the model: the request is stored in
  `chat_actions` and shown as a button.
  - A click runs it once, as the person who clicked
    (`src/server/chat/actions.server.ts`): arguments come from the stored row,
    the role is checked again, `offered → running` is a compare-and-set, and a
    failed button stays failed.
  - Tools are the MCP tools (`src/server/mcp/tools/`) called through the
    bridge, so plan, credits and approval rules apply as in the app. Chat does
    not use `runTool` or the workspace's MCP switch.
  - Not offered from chat, on purpose: workspaces, starting or stopping
    Autopilot, rewriting Brand DNA, website fixes, billing, team and roles,
    connecting accounts, buying backlinks.
- **A reply is rounds without replay** (`src/server/chat/stream.server.ts`):
  tool results are added as reference data and the next round starts fresh.
  The model's tool-call turn is never sent back, so this is not `llmToolLoop`
  and carries no reasoning. At most three tool rounds and eight tool calls; the
  last round has no tools.
- **Places and the "/" menu:** `src/lib/chat/places.ts` is the one list of
  places chat can open (`open_in_mellox`, the "/" menu in `ChatComposer`). Add
  a place there. Opening is always a person's click.
- What a reply carried (memory changes, buttons, place offers) is stored on the
  assistant message's `metadata` (`src/lib/chat/events.ts`).
- `MemoryScreen` and `ReplyExtras` are presentational; `/memory-lab` renders
  them with sample data in development (`tests/integration/memory-lab.spec.ts`).
- Live check: `tests/live/memory.live.ts`.

## Onboarding, goals and products

Full reference: [docs/onboarding.md](docs/onboarding.md), decision record
[ADR-0035](docs/adr/0035-goals-and-product-catalog.md).

- **The flow is data.** `src/lib/onboarding/flow.ts` (pure) decides the steps:
  website → goal (asked while the scan runs) → Brand DNA → language → products
  → channels → finish. "I don't have a website" swaps the scan for the brand
  kit (`ManualBrandStep`, pure `src/lib/onboarding/manual-brand.ts`): basics,
  category, look (logo, colours, tone), inspiration (Inspo Love references) and
  competitors, only the basics required; `manualDnaFields` is the one mapping
  into Brand DNA and never fills a skipped field. New projects always start in onboarding. It ends with
  press-and-hold (`HoldToEnter`), which plays the teleport film in the finish
  picture itself (`Teleport`, see "Scenes and films" in docs/onboarding.md),
  then `StartHereModal` on Home. Nobody pressing for 5 s goes in by itself ("Stay here" stops that). Products show Holo-style: a list on the left, the chosen one on
  the right (`ProductRow` / `ProductDetail`), never empty photo boxes. `/onboarding-lab` renders every new
  step with sample data (`tests/integration/onboarding-lab.spec.ts`).
- **One question per screen** (ADR-0049, Native-style): after the website,
  `askScreens` (`src/lib/onboarding/questions.ts`, pure) asks role, team,
  goal, activity, rhythm, channels, Autopilot approval, tone, emoji, caption
  length, a look swipe deck (real wall posts) and, once per account, where
  they heard of Mellox (`profiles.signup_source`). A tap answers and moves on;
  Mox story screens sit between. Answers map only through `answers.ts`
  (`answersToLook` → `dna.look`, `answersToProfile` → `dna.profile` and the
  "Who runs it" line, `answersToGoals` → `decideGoals`, approval → Autopilot's
  proposed mode); never overwrite a value a person set. The shell
  (`components/onboarding/ask/Stage.tsx`) never scrolls: the primary pill is
  always in the dock, and the scan runs in `ScanDock`: one small bar
  with the brain at work inside it, one at a time (`src/lib/onboarding/brains.ts`);
  nothing opens from it. It is always
  daylight (`useDaylight`): the website's hills behind questions, a full-screen
  living scene (`films.ts`, `SceneFilm`) behind each Mox line, never a Mox
  picture in a box beside the words. Films come from
  `scripts/onboarding-films.py`; never hand-edit them. Art is
  `public/brand/mox/onboarding/*` (`art.ts`, written by
  `scripts/generate-onboarding-art.mjs`, paid: ask before running it).
  `/onboarding-lab?step=ask&id=<screen>` + `tests/integration/onboarding-ask.spec.ts`.
- **Goals are the person's numbers** (`workspace_goals`).
  - Pure rules are in `src/lib/goals/`, the server in `src/server/goals/`, the
    RPC in `src/server/fns/goals.ts`.
  - Save only through `decideGoals`. Never write an estimate into a goal.
  - Progress (`goalProgress`, `GoalCard` on Brain home) counts only posts that
    went out and their views. Followers, subscribers, leads and sales say "not
    measured" until Mellox can really read them.
  - Generators read the goal through `goalBlockFor`.
  - The strategy follows it through `followGoals`, which pins the goal, the
    first KPI and the weekly pace. Autopilot proposes its pace and channels.
- **Products are rows; photos are assets** (`workspace_products`).
  - Pure rules are in `src/lib/products/`, the server in `src/server/products/`.
  - Discovery starts with the scan and reads the site's own data through
    `safeFetch` (Shopify / WooCommerce feeds, product and service pages,
    sitemaps, schema.org Product / Service / OfferCatalog), plus the Brand DNA
    call's `catalog` list, which `groundCatalog` keeps only where the site says
    so. No extra model call.
  - Found items are kept by themselves as they arrive (`autoKeep`); a person
    removes what they don't sell. `importCandidates` only adds, so a removed
    product never comes back.
  - Photos are `assets` rows checked against the workspace; never use a URL
    or path from the browser. Upload through `POST /api/products/photos`.
  - `BrandDna.products` is a summary of the catalogue. It is only rewritten
    while it still says what Mellox wrote last.
- **A product's photo is never redrawn, except in a hero poster.**
  `controls.productId` on a Studio job makes the piece with the product's own
  photos (`productPhotoControls`, `src/lib/products/feature.ts`): a single
  picture is a **product hero poster** ([ADR-0040](docs/adr/0040-product-hero.md),
  `referenceMode: "hero"`, `src/lib/studio/product-hero/`,
  `src/server/studio/product-hero/`, flag `FEATURE_FLAG_PRODUCT_HERO_ENABLED`):
  the image model cuts the product out once per photo (checked by `judgeCutout`,
  cached as a `product-cutout` asset), code picks a new topic, staging, light,
  set and occasion off the brand's latest posters while the brand's colours,
  type and finish stay the same (`variety.ts`, `meta.hero_look`), the concept writer (`studio.hero.concept`) gives it its
  own idea and headline, checked by `groundConcept` (no claim or figure the
  facts don't state, no near-repeat), and the model stages it, never in a
  frame or card.
  With the flag off it is designed around the main photo (photo design, kept
  exact; "post as is" when designing is off). A carousel places up to three on its slides, a Story or a made video starts
  from the main one. Photos a person chose and edits keep what they had.
  `createBilledStudioJob` decides this before pricing. The product's stored
  facts lead the prompt (`productContextFor`), with the rule to claim nothing
  else. Generators read the catalogue through `catalogBlockFor`.
- **The right product is picked by itself.** A product the brief names is
  picked (`namedProduct`) on the server and in Studio, which shows it and
  prices it the same way; "No product" (`controls.noProduct`) stops that.
  Autopilot (`autoProduct: "any"`) also features one for a selling brief that
  names none, the one shown least recently (`content_items.meta.product_id`),
  so posts move through the catalogue. Never let a model pick the product.
- **A new picture is staged on another layout.** `meta.art_direction` is
  stored per post; `recentLayouts` keeps the next concept off the latest two
  (left out of `archetypeMenu`, refused in `shapeOutput`, excluded in
  `pickArchetype`). A revision keeps its layout.
- **Onboarding makes no posts** (Mellox 2.0). The finish (`FinishStep`) shows
  what Mox learned and press-and-hold; posts are made later, on a person's
  click, through the normal metered Studio route.
- Editing after onboarding: Brain → Brand → **Products** and **Goal** tiles.

## App tour (a new person's first look around)

- **Once per account, never per workspace.** `profiles.app_tour_seen_at`
  (`src/hooks/use-app-tour.ts`) is set the moment the tour opens. Anything
  short of a clear "not yet" (a failed read, a missing row) counts as seen.
  Accounts older than the tour were marked seen by the migration.
- It opens by itself only on the chat screen, and never over another window
  (`AppShell`). Anyone can take it again from Account menu → Take the tour
  (`open:tour`).
- **Stops are data** (`src/lib/tour/steps.ts`, pure, with `placeCard`). A stop
  points at a real control by its `data-tour` name; add a stop there and the
  attribute on the control. A control that isn't on screen shows the stop
  centred, so a layout change never breaks the tour.
- `AppTour` (`src/components/app/tour/`) is presentational and starts nothing:
  the last card's first steps are a person's click. `/tour-lab` renders it on
  a stand-in shell in development (`tests/integration/tour-lab.spec.ts`).

## Analytics (social, Google, and what needs no connection)

- **Only Website and Search wait for Google** (`GoogleGate`,
  `src/components/app/analytics/AnalyticsLock.tsx`). Overview, Social, Content
  and Insights are always open; with Google not connected Overview shows one
  `GoogleConnectBanner`, never six empty cards.
- **Social is the brand's own accounts, read from Post for Me's account feed**
  (every post, made in Mellox or not): `src/lib/postforme/feeds.ts` stores
  `social_account_posts`, advanced by the **existing** sdr-reconcile sweep
  (`syncDueFeeds`, each account every 6 h) and "Refresh"
  (`/api/social/metrics/sync`). No cron job of its own.
- Network numbers are normalised in `src/lib/social-insights/normalize.ts`; a
  number a network doesn't report is left out, never 0. The report is pure
  (`src/lib/social-insights/report.ts`): a post counts on the day it went out,
  patterns need 2 posts per group (weekdays 8 in the window).
- Source `social` and metrics `social.*` (`src/lib/analytics/metrics.ts`) feed
  Overview, insights signals and the chat context like the other sources; never
  add social numbers to GA4 or Search Console ones.
- `/analytics-lab` renders every tab with sample data, including Social.

## Sharing (team invites and the client portal)

- **Team invites:** `src/server/fns/workspaces.ts` + `ShareDialog.tsx`.
  - The link is `/app?invite_token=<uuid>`, accepted by `LegacyAppRedirect`.
  - Login and signup keep `?next=` when you switch between them, so a new
    teammate lands back on the invite.
  - Inviting the same email again issues a new token and resets
    `accepted_at`, which lets a removed member rejoin.
  - Accepting never lowers an existing role.
  - Admins+ invite; only the owner changes roles or removes members.
- **Client portal:** `ClientPortalDialog.tsx`, opened by `open:client-portal`
  and mounted once in `AppShell`. Routes: `src/app/api/shares` (team side) and
  `src/app/api/public/share/[slug]` (client side, service role after
  token/password check).
- **Share links stay the same link.** `client_shares.token_ciphertext`
  (`SHARE_LINK_ENCRYPTION_KEY`, `src/server/shares/link-token.server.ts`) lets
  `?action=link` return the link the client already has. Only
  `?action=rotate` issues a new link. Access is always checked against
  `token_hash`.
- The public thread never returns emails or `viewed` rows, and the page's
  background refresh (`?refresh=1`) doesn't count as a view.
- **A shared post is copied on the server** (`contentSnapshot`,
  `src/lib/shares/snapshot.ts`), never from what the browser sent. Stored
  pictures are kept as paths and signed when the client's page loads, after a
  check that they belong to the share's workspace.
- **Accepting a client's approval approves the post only if it still says what
  the client saw** (`approvalVerdict`), and never moves a post backwards. A
  changed post answers 409 and the approval stays waiting.
- **Publish (Share → Publish) is a list, not an action**
  (`src/lib/publish/queue.ts`, RPC `src/server/fns/publish.ts`,
  `PublishDialog.tsx`): approved and scheduled posts, articles and Mellox pull
  requests on their way out, from rows that exist. Each row opens the place
  that owns it; never approve, schedule or merge from there.
- Live check: `tests/live/client-portal-collaboration.live.ts`.

## AI Visibility (GEO / AEO / SEO)

Full reference: [docs/geo-intelligence.md](docs/geo-intelligence.md), decision
record [ADR-0010](docs/adr/0010-ai-visibility-geo-intelligence.md).

- Pure engine `src/lib/geo/` (extract → analyze → `rules.ts` → `score.ts`);
  worker `src/server/geo/` (crawler, lease-based `scan-runner.server.ts`,
  `service.server.ts`); routes `src/app/api/geo/scans/**`; RPC `src/server/fns/geo.ts`;
  UI `src/components/app/GeoAeoPanel.tsx` + `src/components/app/geo/`.
- Rule ids and finding fingerprints are **stable** — add rules, don't rename.
  Every `fixId` must have a recipe in `fix-recipes.ts` (a test enforces it).
- A new rule needs four entries or a test fails: `RULE_DIMENSIONS`
  (`dimensions.ts`), `STRATEGIES` (`fixes/strategies.ts`), `RULE_FIELDS` or
  `CMS_MANUAL_RULES` (`cms-fixes.ts`), and a recipe for its `fixId`.
- Scores are server-computed; never let the browser write `geo_audit_runs`.
- **The score must stay honest and reachable** (score version 2, `SCORE_VERSION`):
  - a well-built site reaches 100 (`rules.v2.test.ts` builds one — keep it passing);
  - crawlers have tiers in `robots.ts`: blocking a `training` crawler is the
    owner's choice and is never scored; only `search` / `user` crawlers are;
  - `ai.live_access` (a look-alike crawler request) only ever warns;
  - every rule that claims an AI effect carries an `evidence` label
    (`documented` / `measured` / `emerging`) — don't add checks for myths;
  - bump `SCORE_VERSION` when scoring changes enough that old and new scores
    aren't comparable; the UI doesn't compare across versions.
- Rules that compare pages (`COMPARISON_RULES` in `verify.ts`) verify only when
  the other pages are re-read; never let them pass on a single-page scan.
- AI answer probes are paid and flagged off (`FEATURE_FLAG_GEO_AI_PROBES_ENABLED`).
- The runner is tested against `store.memory.ts`; keep it store-agnostic.
- Fix workflow (ADR-0012): `src/server/geo/fixes/` (targets → generate → validate →
  PR → verify), RPC `src/server/fns/geo-fixes.ts`, UI `geo/FindingDetail.tsx`.
  "Fix all" = `batch.server.ts` + `geo/FixAllPanel.tsx`: one PR, one approval,
  per-finding verification. Batch member proposals are approved only via their batch.
  **Only a verification scan resolves a finding** (`verify.server.ts`); never set
  `geo_finding_states.state = 'resolved'` anywhere else (RLS refuses browsers).
- **Merging a fix is a person's click, never automatic.** "Merge now"
  (`mergeFixBatch` / `mergeProposal` → `mergeMelloxPullRequest` in
  `git.server.ts`) is admin-only, merges only Mellox's own open `mellox/` pull
  request at the exact approved commit, and goes through GitHub's merge
  endpoint so branch protection and required checks still decide. It is
  audited, and the finding still resolves only after the rescan. This is for
  GEO fixes only: Experiments and blog setup still never merge.
- **"Since your fixes went live"** (`src/lib/geo/fix-impact.ts`, pure;
  `fixes/impact.server.ts`; `geo/FixImpactCard.tsx` on Overview) compares the
  score and tracked-prompt mentions before and after the first live fix, from
  stored rows only. It starts no scan or check, never compares across score
  versions, and shows no rate from fewer than `MIN_CHECKS` answers per side.
- "Fix all" and the GEO Engineer are on Growth and up (`geo_agent` in the catalog).
- Browser rendering is a fallback for empty client-side shells only
  (`render.server.ts`, flag `FEATURE_FLAG_GEO_RENDERING_ENABLED`); every browser
  request is fulfilled through the SSRF-guarded fetcher.
- GEO Engineer coding agent ([ADR-0013](docs/adr/0013-geo-coding-agent-and-repo-ownership.md)):
  `src/server/geo/agents/`:
  - tool loop `llmToolLoop` in `src/lib/ai-gateway.tool-loop.server.ts`;
  - read-only `repo-tools.server.ts`;
  - stages in `geo-coding-agent.ts`;
  - leased `runner.server.ts`;
  - `service.server.ts`;
  - RPC `src/server/fns/geo-agent.ts`, UI `geo/agent/AgentPanel.tsx`.
    Models: routes `geo.agent.investigate` / `implement` / `review` in
    `task-models.ts` (PREMIUM, Sonnet 5.6; override `AI_MODEL_GEO_AGENT_*`). Rules:
  - **Ownership first:** no proposal, batch or run unless
    `src/lib/connectors/ownership.ts` verified the repository builds that host
    (`assertSourceOwnsHost`).
  - **Plans:** they may only change files the agent read this run.
  - **Approval:** it binds the plan hash, then the exact patch hash.
  - **Grounding:** agent patches go through `fixes/grounding.ts` — no invented facts.
  - **Strategies:** every rule needs a strategy in `fixes/strategies.ts`
    (a test enforces it).
  - **Activity log:** `geo_agent_events` holds real tool/transition summaries
    only, never model reasoning.
- **Score version 3** ([ADR-0035](docs/adr/0035-geo-engine-v3-http-citability-speed.md),
  rules in `src/lib/geo/rules-v3.ts`): HTTP behaviour (`analysis.http`,
  `site.http`), citability and hidden instructions to AI (`analysis.citability`,
  `analysis.hygiene`), and speed (`site.performance`). Every v3 rule is N/A when
  its evidence wasn't collected — keep it that way.
  - **Speed** goes only through `src/server/geo/performance.server.ts`
    (PageSpeed Insights + Chrome UX Report, Mellox's `GOOGLE_PAGESPEED_API_KEY`
    in a header). The runner measures inside `crawling` after the frontier
    empties, saving each result so a slice resumes; quick scans get real-user
    data only, verification scans nothing. Flag `FEATURE_FLAG_GEO_PERFORMANCE_ENABLED`.
  - `pageImportance` in `score.ts` orders findings; it never changes a score.
  - Response-header fixes stay manual: `paths.ts` never lets Mellox write
    hosting configuration. Don't loosen it to automate them.
  - `PerformanceView` and `FixImpactView` are presentational; `/geo-lab`
    renders them with sample data in development.
  - The live check (`tests/live/geo-scan.live.ts`) drives 240-second slices: a
    shorter slice expires the lease and the deployed worker's pg_cron finishes
    the scan with production code.
- Dimension scores (`src/lib/geo/dimensions.ts`) are derived from the stored
  rule summaries; every rule id must be mapped (a test enforces it).
- WordPress / Webflow sites (migration `20260929090000_geo_site_connectors.sql`):
  - **Which platform builds a host** is decided only by `src/server/sites/resolve.server.ts`
    (connection + live page fingerprint, `src/lib/sites/fingerprint.ts`). Nothing
    is written to a site whose binding isn't `verified`.
  - CMS fixes live in `src/server/geo/cms/` (targets → generate → field-level
    before/after → apply with a snapshot → undo). Approval binds the content
    hash; apply refuses on drift. Still only a verification scan resolves a finding.
  - "Fix all" follows the site's platform (`FixAllPreflight.platform`): GitHub →
    one batch PR; WordPress/Webflow → `fixes/cms-fix-all.server.ts` + `geo/CmsFixAllPanel.tsx`
    (one run per finding, one change per field and page, apply all ready changes
    at once). The platform tiles are `geo/SiteConnectPicker.tsx` fed by
    `fixes/site-connections.server.ts`; brand marks are `components/brand/SiteLogos.tsx`.
  - The optional WordPress plugin is `integrations/wordpress/mellox-geo`
    (`scripts/build-wp-plugin.mjs` → `public/downloads/mellox-geo.zip`).
- Article publishing (Studio article → the workspace's website):
  `src/lib/articles/` (render + GEO gate, blog layout, live-page verify, all pure
  and tested), `src/server/articles/` (`blog.server.ts` detection/setup,
  `publish.server.ts` service + leased worker on `claim_site_publications`),
  RPC `src/server/fns/site-publishing.ts`, UI `src/components/studio/PublishToSite.tsx`.
  - Advanced by the **existing** geo-agents cron hook and `after()`; no new cron job.
  - A publication is bound to a hash of the approved article; an edit after
    approval stops it (`needs_attention`).
  - Provider creates are never blindly retried: WordPress/Webflow re-find by
    slug; GitHub stores the `mellox/post-` branch name before committing and
    only ever opens a pull request.
  - Only the live-page check marks a publication `verified`. A "coming soon"
    placeholder, an empty template or noindex keeps it unverified.
  - **A site with no blog can get one** ("Add a blog to my site"). Webflow: a
    "Blog Posts" collection in one click. GitHub: one pull request with blog
    pages that match the site (`src/lib/articles/blog-scaffold.ts`, pure;
    `src/server/articles/blog-setup.server.ts`), on TanStack Start and the
    Next.js App Router with TypeScript and Tailwind. Any other site says so and
    the person's developer adds the blog.
    - **Templates write the code; the model only proposes class names** (route
      `articles.blog-design`). `mergeDesign` / `insertNavLink` check every value
      and fall back to a plain default. Never let a model write a page.
    - New files only, plus at most one "Blog" link in the site's menu. No
      package, configuration or build file is touched. A site that already has
      a `/blog` route is refused.
    - Posts on that blog are one JSON file each (`post_format: data_module`,
      `githubDataPostFile`): rendered HTML plus the article's own JSON-LD.
      `mellox-blog.json` at the repository root is how detection finds the blog
      after the merge.
    - The state is `site_blog_settings.status` (`missing → creating → detected`)
      with the branch and pull request in `setup`. The branch name is stored
      before the commit; the claim is a compare-and-set. Mellox never merges.
    - **One Publish button** (`PublishToSite.publish`, also pressed by the
      review panel's main button through `publishSignal`): approve if needed →
      add the blog if the site has none → send the article. An article sent
      while the blog is still `creating` waits (`approved`, attempts reset) and
      goes out when the blog is detected. A change to an existing
      `site_blog_settings` row goes through `saveBlogSettings` without a
      provider (an update, not an upsert).
  - Live checks: `tests/live/article-publish.live.ts`, `tests/live/geo-cms-fix.live.ts`
    (writes gated behind `SITES_LIVE_WRITE=yes`),
    `tests/live/article-blog-setup.live.ts` (model call behind
    `BLOG_SETUP_LIVE_AI=yes`; never writes to GitHub).

## Proof Engine (Experiments)

Decision record [ADR-0024](docs/adr/0024-proof-engine-controlled-experiments.md).
Flag `FEATURE_FLAG_PROOF_ENGINE_ENABLED` (per workspace:
`FEATURE_FLAG_PROOF_ENGINE_ENABLED_WS_<id>`), off by default. When it's off the
sidebar entry is hidden, RPCs answer 404, and the worker pauses that workspace.

- A test changes one field (title, meta description, H1, intro, FAQ, button
  text) on half of a group of similar pages and compares it with the other
  half. Pure maths in `src/lib/experiments/`; server in
  `src/server/experiments/`; RPC `src/server/fns/experiments.ts`; UI
  `src/components/app/experiments/` at `/w/<id>/app/experiments`.
- **Delivery:** everything goes through pull requests on `mellox/exp-…`
  branches (`deliveries.server.ts`), with exact-content approval. Mellox never
  merges.
  - A one-time integration PR adds a reader module plus
    `mellox-experiments/overrides.json`, and wires the page template to it.
  - Ship, roll-out and roll-back PRs rewrite only that data file,
    deterministically.
  - Only one experiment PR may be open per repository at a time.
- **Only the live check starts the clock** (`live-check.server.ts`, raw HTML
  through `safeFetch`). Verdicts are written only at checkpoint days, and the
  database keeps the design, patch hash, live date and verdict final. Never
  write them anywhere else.
- **Grounding:** AI copy goes through `fixes/grounding.ts`, the same rule as
  fixes: no facts that aren't on the page, in its searches or in Brand DNA.
- **Client reports** are built from server rows at view time (`buildReport`),
  never from the member-writable share snapshot.
- Worker: leased `experiment_jobs` (`claim_experiment_jobs`), advanced by
  `/api/public/hooks/experiments` every 5 minutes. PR state arrives via the
  GitHub webhook and a poll.
- Live check: `tests/live/experiments.live.ts`.

## Campaigns

Full reference: [docs/campaigns.md](docs/campaigns.md), decision record
[ADR-0039](docs/adr/0039-campaigns.md). Flag `FEATURE_FLAG_CAMPAIGNS_ENABLED`
(with `_WS_<id>`), on unless `false`. When it's off, the RPCs answer 404, the
worker cancels campaign steps and generators get no block.

- **Sidebar → Campaigns replaced "Content calendar".** The calendar opens from
  the Campaigns header (`open:content-calendar`). The route is
  `/w/<id>/app/campaigns`; build links with `campaignsPath`; open it with
  `open:campaigns`.
- **A kind is a playbook** (`src/lib/campaigns/playbooks.ts`): phases around
  a key date, each with its purpose, aims, formats, deliverable, openings,
  Story theme, photo roles and link strength. Ids are stored: add, never
  rename.
- **Code shapes, the model writes.** `buildCampaignSkeleton` (free; at most
  one feed post per channel per day across everything planned),
  `settleFormats` and `assignMedia` decide the plan. "Write the plan"
  (`campaign.plan`, 55 credits) only fills the words, through
  `groundCampaignPlan`, which drops unknown figures, foreign links and
  competitor names.
- **The goal is the person's.** Their link must be public https (`linkRule`:
  it goes in the caption where links work, "link in bio" on Instagram and
  TikTok). Their count is typed in. Never estimate it.
- **Pieces are Autopilot steps** (`autopilot_actions.campaign_id`,
  `program_id` null), made by the existing worker through
  `createBilledStudioJob`, with `campaignControls`. Approval follows the live
  program's mode, else a person. Edits go through `diffPieces`, which never
  touches a made step. No new cron job.
- **Everything hears about it:**
  - `runningCampaignsFor` / `campaignBlockFor` feed `loadStudioContext`, so
    every generator gets the block and ideas get a `campaign` source;
  - Autopilot's `calendar()` counts campaign steps as taken;
  - posts carry `meta.campaign_id` / `campaign_phase` / `campaign_name`,
    which the calendar shows and the Library filters by;
  - chat and MCP have read-only `list_campaigns` / `get_campaign`.
  - Never plan or start a campaign from chat.
- **People always know what waits for them, Autopilot on or off.**
  - `notifyCampaignWaiting` (`src/server/campaigns/notify.server.ts`, from the
    existing `runDueAutopilot` sweep) emails the campaign's acting member at most
    once a day per campaign (`workspace_campaigns.last_notified_at`, compare-and-set).
  - The workspace pulse (`src/lib/pulse/pulse.ts`, `src/server/pulse/`, RPC
    `src/server/fns/pulse.ts`) is one free read with the caller's own client:
    posts waiting, running campaigns and their phase, products, goal.
    `WaitingChip` shows campaign approvals in the message box when there is no
    Autopilot program, and the ideas under the box (`buildStarters`) name them.
- "Write the plan" also gets the brand's measured learnings (`measuredPieces`
  → `summarizeLearnings`), the stored trends snapshot (`trendLines`) and recent
  openings. Never search the web from planning.
- `CampaignsScreen` is presentational; `/campaigns-lab` renders it with
  sample data (`tests/integration/campaigns-lab.spec.ts`).

## Autopilot

Full reference: [docs/autopilot.md](docs/autopilot.md), decision record
[ADR-0028](docs/adr/0028-autopilot.md). Flag `FEATURE_FLAG_AUTOPILOT_ENABLED`
(per workspace: `FEATURE_FLAG_AUTOPILOT_ENABLED_WS_<id>`), on unless set to
`false`. When it's off the message-box switch is hidden, RPCs answer 404, and the
worker skips that workspace. `AGENTS_DISABLED` and a workspace's paused agents pause it too.

- One engine for every workspace: a program (`autopilot_programs`), leased
  steps (`autopilot_actions`, kinds `plan` / `content` / `scan`), append-only
  history (`autopilot_events`) and scored opportunities
  (`marketing_opportunities`). Pure rules in `src/lib/autopilot/`; worker,
  store and ports in `src/server/autopilot/`; RPC `src/server/fns/autopilot.ts`;
  UI `src/components/app/autopilot/` at `/w/<id>/app/autopilot`.
- **It owns no generator, publisher or approval.** A piece is made only through
  `createBilledStudioJob` (`src/server/studio/billed.server.ts`, shared with the
  Studio route) and scheduled only through `scheduleForWorkspace`
  (`src/server/social/schedule.server.ts`, shared with `/api/sdr/schedule`).
  Never add a second path for either.
- **Approval is `content_items.status`, nothing else.** The worker hands an
  item to the publisher only if it reads `approved` at that moment; the
  publisher itself would promote a draft, so never rely on it for the gate. An
  item edited after approval reads `draft` and goes back to waiting.
- **The model proposes, pure code decides.** Dates, platforms, formats, weekly
  limits, duplicates, freshness, scores and whether a person must approve are
  decided in `policy.ts` / `opportunities.ts`. An opportunity's title, link and
  date come from the source record; a web claim with no usable link is not shown.
- **One set of rules with the calendar and Studio.** What a piece is for and
  the rules every piece follows live in `src/lib/studio/viral.ts`, read by
  Studio's prompts, the weekly plan and the calendar's planner. A week's aims
  and themes come from the pure `shapeWeek`; formats per channel from
  `formats.ts` (a text post for Instagram, TikTok or YouTube is made with a
  picture, `withPicture`). Add a rule there, never in one prompt only.
- **Every piece is made from a brief built on the four brains**
  (`src/lib/autopilot/brief.ts`). The plan points at numbered entries from
  Audience, Market, Competitors and stored trends; `groundPicks` turns them
  into stored words and gives every piece a real customer group;
  `withoutUnknownFacts` drops a sentence with a figure the brand never gave.
  A competitor is never named. Never let a model write a group, a rival or a
  market fact into a brief directly.
- **Studio makes the piece that was planned.** The job carries `intent.aim`
  and `intent.hookStyle`; Studio keeps to `AIM_ANGLES` and to the carousel
  structure the brief names (`structureFromBrief`). Don't add a second
  rotation that can override the plan.
- **A maker that is briefly unavailable is retried by the worker** (twice,
  while there is time before the slot; `piece_waiting`). Only
  `error.category === "provider"` with `retryable` counts.
- **The calendar is shared.** A day and channel a person already filled gets
  no Autopilot post (`freeSlots`), and a piece a person moved on the calendar
  is sent at that time (`effectiveSlot`). Never schedule from `planned_for`
  without it.
- **A piece whose time passed is skipped, not made** (no charge); a retry a
  person asked for is still made.
- **What happens next** is the pure `nextSteps` (`agenda.ts`), from each step's
  own due time. Reading the view also moves steps the cron left overdue
  (`nudgeOverdue`); it never decides anything new.
- **No duplicates:** `(workspace_id, dedupe_key)` is unique on actions,
  `(workspace_id, fingerprint)` on opportunities, and the Studio idempotency key
  is `autopilot:<actionId>:<attempt>`. Scheduling is never retried by the
  worker; the outcome is read from the content item.
- **It acts as a member.** `acting_user_id` is re-checked on every step; if
  that person is no longer an editor the program pauses with a reason.
- **Set up once.** `suggestStrategy` (`strategy.server.ts`) proposes the
  workspace's confirmed marketing strategy (Brain → Strategy, ADR-0032) when
  there is one, else a short one from Brand DNA, plus settings; it is stored on
  the program and every weekly plan is written against it. Never ask the person
  to restate goals per week or per post.
- **Fully automatic mode** only approves by itself through `publishDecision()`
  (plain and image posts, no quality warning, no figure missing from Brand DNA,
  two a day at most). `FEATURE_FLAG_AUTOPILOT_FULL_ENABLED=false` removes the
  mode. Never add another way for a piece to become approved without a person,
  and never loosen a check to make more posts go out.
- When posts wait for a person, `notifyWaiting` emails the acting member at
  most once a day (Resend, via `src/server/notify/email.server.ts`).
- The UI is one presentational component (`AutopilotScreen`, home page in
  `AutopilotHome.tsx`) fed by `AutopilotPanel`; `/autopilot-lab` renders it
  with sample data in development for visual checks
  (`tests/integration/autopilot-lab.spec.ts`). Home lays out by container
  width (`@container`), and uses the CSS `ds-enter` fade, not staggered
  JavaScript animation, so nothing is ever left half-drawn.
- **It has its own area on Home, never the message box** (`autopilot/home/`:
  presentational `AutopilotHomeCard`, wired by `HomeAutopilot`, under the top
  cards). Off, it invites a person into the five-step setup
  (`AutopilotWizard`: Goal → Channels → Rhythm → Approval → Ready, every answer
  proposed); on, Mox (cut-out `MoxMood` film) stands in
  the card itself on one soft wash, with the program's channels drifting around
  him, beside the next posts (`UpcomingCards pins`) and what waits. Never a
  photo or scene box with an edge there (owner's call). No grey placeholder boxes, no
  rows of zero counts and no links the sidebar already has; the flow and places
  stay on the full screen (`autopilot/flow.tsx`). Its mark is the `Autopilot`
  icon, never a robot.
  Never cover or restyle the message box for Autopilot again: other chats get
  only a toolbar pill that opens it (`useComposerAutopilot`, hidden on Home).
  No Autopilot button in the top bar (owner's call). Never add a sidebar entry back;
  link to the full screen with `autopilotPath(id, section)`.
- **More than posts.** A program's `automations` (`AUTOMATIONS` in
  `contracts.ts`) are the extra jobs, each a switch under Settings → Also:
  - `geo_scan`, `repurpose` and `weekly_report` (`WEEKLY_AUTOMATIONS`) become
    weekly `task` actions. `geo_scan` → `createScan` and `weekly_report` → one
    email built by the pure `weeklyReport` go through `ports.tasks.run`.
  - `repurpose` ("Reuse what worked") is decided by the pure `pickRepurpose`
    (three measured posts, 100 views, never a video or an article) and only
    adds an ordinary planned piece, once per source post
    (`dedupe_key: repurpose:<actionId>`).
  - `publish_articles` is not a weekly step: an article a **person** approved
    is handed to the existing publisher through `ports.site.publishArticle`
    (`approvePublication`), once. Autopilot never adds a blog, and an article
    is never approved by itself.
  - A task only starts the work; that system keeps its own rules (only a
    verification scan resolves a GEO finding). Add a new automation there and
    a row in `jobsFor` (`autopilot/jobs.tsx`), never as a second
    implementation inside Autopilot.
- **Adaptive.** `summarizeLearnings` (`src/lib/autopilot/learn.ts`, pure) turns
  the workspace's own measured posts into a few sentences that go into the
  next plan prompt and onto the home screen. No pattern is claimed from fewer
  than two posts per group.
- **Ask, don't fail.** `readiness` in the view lists what is missing (social
  accounts, Brand DNA, website) with the place to fix it; the UI shows it in
  setup and on Home.
- Opportunity scans read stored Market Brain and competitor data only — no new
  web searches — and are queued from `runMarketBrainJob` and `advanceCompetitor`.
- Worker: advanced by the **existing** `run-schedules` cron hook
  (`runDueAutopilot`) and `after()`; do not add a cron job. The runner is tested
  against `store.memory.ts`; keep it store-agnostic.
- Agency HQ: `autopilot_overview()` (`SECURITY INVOKER`) feeds
  `command-center/AutopilotView.tsx`; every action there calls a per-workspace,
  role-checked function. Never read another workspace's rows with the service role.
- Live check: `tests/live/autopilot.live.ts` (paid step behind
  `AUTOPILOT_LIVE_GENERATE=yes`).

## Audience

Full reference: [docs/audience.md](docs/audience.md), decision record
[ADR-0031](docs/adr/0031-audience-intelligence.md). Flag
`FEATURE_FLAG_AUDIENCE_ENABLED` (per workspace:
`FEATURE_FLAG_AUDIENCE_ENABLED_WS_<id>`), on unless `false`. When it's off the
sidebar entry and editor sections are hidden, RPCs answer 404, the worker
leaves runs alone and generators get no audience block.

- Audience groups (`audience_twins`; "twin" in code, "group" in the UI), the
  Mellox Score and deeper checks (`audience_predictions`), leased runs
  (`audience_runs`, kinds `twins` / `pulse` / `tournament`), frozen real
  results (`audience_outcomes`) and calibration. Pure rules in
  `src/lib/audience/`; worker, store and ports in `src/server/audience/`; RPC
  `src/server/fns/audience.ts`; UI `src/components/app/audience/`, shown in
  Brain → Audience (`brainPath(id, "audience")`).
- **It never changes a piece.** Nothing in Audience writes to `content_items`.
  "Improve" calls the editor's own rewrite; "Use this version" becomes an
  unsaved edit. Never add a write to content from here.
- **The model proposes, pure code decides** every number (`score.ts`,
  `panel.ts`, `calibration.ts`). Model calls go only through `AudiencePorts`
  (`simulate.server.ts`); group text and the piece are wrapped as untrusted.
- **A score is for exact text and one audience** (`subject_hash`,
  `twins_fingerprint`, `SCORE_VERSION`). The UI only shows a score that still
  matches the saved row.
- **Every statement keeps its source**; a guess is labelled a guess. A person's
  statement is never overwritten, and a removed group is not brought back.
- **Honest thresholds** (top of `calibration.ts`): 100 views, 7 days, 8 posts
  to compare, 8 pairs before any correction, 2 posts per side for a pattern.
  Never lower them to make the page look fuller. Simulated people are always
  labelled as simulated.
- **Cost is bounded:** the quick score is one economy call (included,
  rate-limited); a check is at most 6 calls; a comparison at most 7. Prices are
  only in the billing catalog. A repeat click joins the running run before any
  charge.
- Worker: advanced by the **existing** `run-schedules` hook (`runDueAudience`,
  `collectOutcomesIfDue`) and `after()`; do not add a cron job. The engine is
  tested against `store.memory.ts`; keep it store-agnostic.
- `AudienceScreen` is presentational; `/audience-lab` renders it with sample
  data in development (`tests/integration/audience-lab.spec.ts`).
- Live check: `tests/live/audience.live.ts` (real model calls behind
  `AUDIENCE_LIVE_AI=yes`).

## Web intelligence and Competitors

Decision record [ADR-0022](docs/adr/0022-tavily-web-intelligence.md).

- **One way to search the web:** `webSearch` / `webAnswer` /
  `webSearchMany` in `src/server/research/web-search.server.ts`. It is a
  quality ladder — Tavily, then Firecrawl, then the legacy DuckDuckGo scrape —
  and it never throws: no sources is a fact, not an error. Never add another
  search path. When Tavily says it is out of credits (432/433), refuses the
  key or rate-limits, the gateway pauses it for every server
  (`tavilyPausedReason`, 30 / 5 min) and the ladder skips it; the shared
  trends refresh waits a day after a failed or thin read.
- **Tavily lives in one file.** `src/lib/tavily-gateway.server.ts` is the only
  place that reads `TAVILY_API_KEY` or talks to `api.tavily.com`; the key goes
  in a header, never a URL or a log. Any user-supplied domain or URL passes
  `assertPublicUrl` before it enters a request body, because Tavily fetches on
  its own infrastructure. Flag: `src/lib/tavily-flags.server.ts`.
- **Division of labour:** Tavily discovers across the open web; Firecrawl
  crawls one known site and is preferred wherever it is configured;
  `safeFetch` is for anything this process fetches itself. Tavily `/extract`
  is a fallback for reading pages, never a crawler.
- **Selective by construction.** `src/lib/research/triggers.ts` decides, with
  pure string work, whether chat or a Studio brief needs live information.
  Plain creative and "about my own data" requests must never search.
- **Source rules are shared and browser-safe** (`src/lib/research/sources.ts`):
  normalise, dedupe with a per-host cap, refuse file hosts and throwaway TLDs.
  A claim that came from the web carries its URL, or it is not shown.
- **Competitors are one entity.** `workspace_competitors` (+
  `competitor_updates`) is canonical; `competitor_watches` and
  `competitor_intelligence_runs` hang off it by `competitor_id`. Engines in
  `src/server/competitors/` (discovery → profile → updates), RPC
  `src/server/fns/competitors.ts`, UI `src/components/app/competitors/`, shown
  in Brain → Competitors (`brainPath(id, "competitors")`).
  - **Grounding:** discovery may only classify companies a search really
    returned, and an update may only reference a supplied result. Never let a
    model introduce a company or an event of its own.
  - **Discovery never tracks anyone.** It writes suggestions; a person accepts
    them, because tracking is what costs money on every later sweep.
  - **Updates are deduped by fingerprint** (unique index), and the recency
    window is derived from `updates_checked_at`, never a fixed sweep.
  - **A failed profile is never retried by itself** (`profileDue`): it keeps
    its reason on screen and "Research again" retries. A plan with no sweeps
    gets the first profile only, not the news sweep
    ([docs/ai-cost/tavily-volume-2026-11-12.md](docs/ai-cost/tavily-volume-2026-11-12.md)).
  - Background work is leased (`claim_competitor_jobs`) and advanced by the
    **existing** `competitor-watch` cron hook — do not add a cron job.

## Market Brain (Brain → Market)

Decision record [ADR-0023](docs/adr/0023-tavily-market-signals.md).

- **DataForSEO/Google Trends is removed from this product — never add it
  back.** Market Brain's measured evidence is Tavily web search
  (`src/server/research/market-signals.server.ts`, via the one search path in
  ADR-0022), not a search-interest index. There is no numeric trend graph or
  regional-interest map to restore; a `MarketSignalsData` collection is a list
  of real, dated, linkable web sources.
- **Collection/cache**: `src/lib/market-signals-collection.server.ts`
  (workspace-scoped `market_trend_collections`, 6 h TTL, compare-and-set claim
  so concurrent requests never double-bill). Tavily answers inline, so a scan
  resolves `completed`/`failed`/`no_data` directly from the POST in the normal
  case — `pending`/poll is crash recovery only, not a normal phase.
- **Synthesis**: `market-intelligence.server.ts` turns a collection's sources
  into a Claude-authored `MarketIntelligence` (cached in
  `market_intelligence_cache`, keyed on the sources' own content so identical
  evidence never bills twice). Sources are wrapped as untrusted data
  (`src/server/guardrails/untrusted.ts`) before they reach the prompt.
- **Re-collection** is a `scheduled_jobs` row (`task_type:
"market-brain"`) driven by `market-brain-scheduler.server.ts`, advanced by
  `runDueMarketBrainCollections()`: daily for a workspace a person used in
  the last 7 days, weekly otherwise. A failed web search is metered at $0
  (Tavily bills answered requests only).
- UI: `MarketBrainPanel.tsx` + `MarketBrainInsights.tsx` +
  `MarketBrainProgress.tsx`, shown in Brain → Market; routes
  `src/app/api/market/{trends,intelligence,latest}`.

## Studio video (kinds, storyboards, chained clips, checks)

Full reference: [docs/studio/video.md](docs/studio/video.md), decision record
[ADR-0041](docs/adr/0041-studio-video-kinds.md). Flag
`FEATURE_FLAG_VIDEO_STORYBOARD_ENABLED` (with `_WS_<id>`), on unless `false`.

- **A video has a kind** (`src/lib/studio/video/kinds.ts`; ids stored: add,
  never rename). Auto is `pickVideoKind`. A person talking to camera is a
  Creator (UGC) video, not a kind.
- **Settle once, the same everywhere:** `settleVideoControls` decides kind,
  model and length for the composer, the quote and `createBilledStudioJob`.
  The default model is `DEFAULT_STUDIO_VIDEO_MODEL`; never pick Premium for
  a person.
- **Whole clips only** (`lengths.ts`). Never trim a clip to fit a length.
- **The storyboard decides, code builds the prompts.** One
  `studio.video.storyboard` call; `storyboardIssues` stops a bad plan before
  any video spend; `clipPrompt` puts the full bible in every clip. A
  reviewed script's words reach their clip exactly.
- **Story kinds chain** (each clip opens on the last frame of the one
  before); mood clips run in parallel and dissolve.
- **Long and premium videos are storyboarded first** (`needsStoryboard`,
  `src/lib/studio/video/board.ts`): 16 s+ or Premium/Cinematic/Long in
  Studio, Creator videos of 15 s+ with 4+ scenes. The person reads every
  scene with three drawn key frames (`StoryboardView`, priced
  `video_storyboard`) and only "Create video"
  spends on the render, made from exactly that plan. Short clips skip it;
  Autopilot and campaign steps are not forced.
- **Bad videos are never delivered.** Every storyboarded video is checked
  (`checks.ts`, `qa.server.ts`, route `studio.video.qa`); one redo at
  Mellox's cost, then the job fails and nothing is charged. Never turn a
  failed check into a warning.
- A video from a post opens on the post made the video's shape, never on
  bars (`openingFrameFit`, `src/lib/studio/video/opening-frame.ts`;
  `openingFrameForVideo`): the same shape or a thin edge is zoomed; any other
  shape (a square post in a 9:16 Reel or Story) is recreated by the image
  model (`studio.image.reframe`, at Mellox's cost) and checked before any
  video spend (shape, no bars, a vision read); one retry, then the post
  leads as a reference. A person's own photo is never redrawn (shown whole).
  It ends on that frame. QA fails a video whose frames sit on bars
  (`looksLetterboxed`, measured) or that the judge scores low on `framing`.
  A product video (`productId`) opens the same way on the product's own
  photo (`openingPhotoFor`; an unboxing opens on the box).
- **Every language** (`src/lib/studio/video/text.ts`): checks fold
  Arabic-Indic digits and keep every script; words on a video are drawn
  right to left in Vazirmatn for Arabic script and left out for scripts the
  fonts can't draw, never as boxes. A non-English voiceover is ElevenLabs
  Multilingual (`voiceRequestFor`); English is unchanged.
- **A video carries the logo only when the person asks** (`wantsLogoInVideo`):
  the post's corner badge is cleared from the opening frame and the video
  model is told none; "no logo" always wins.
- **The logo never covers words on a picture** (`pickLogoCorner`,
  `src/lib/studio/logo-corner.ts`): each corner is measured before the logo
  is placed; a busy brand corner moves to the calmest one, and with every
  corner busy the logo is left off with a note.
- Premium video is sold from Starter (`video_premium`); Cinematic stays
  Agency and up.
- **Premium videos are a monthly quota** (meter `premium_video`,
  `allowances.premiumVideos`, never rolled over): `videoChargePlan` spends one
  on a Premium, Cinematic or Long video up to 24 s, then credits. Only a
  `studio_video` hold may use the meter.
- **Sound is made, not prompted** (`src/lib/studio/audio/`,
  `src/server/studio/audio/soundtrack.server.ts`): a voiceover of the
  storyboard's exact words and an instrumental bed on KIE, mixed with the
  music ducked under the voice at -14 LUFS. It fails open, never fails a
  video. Off with `VIDEO_SOUNDTRACK_ENABLED=false`.
- **Motion graphics: the model designs, code checks and draws**
  (`src/lib/studio/motion/`, `src/server/studio/motion/`). The PREMIUM model
  (route `studio.motion.compose`) writes one HTML/SVG + CSS document; `staticIssues`
  refuses scripts, outside addresses and words the brand never said;
  Chromium draws it offline and `drawnIssues` checks the words, safe area,
  size, contrast and end hold; FFmpeg encodes it. One retry with the reasons,
  then it fails plainly. The logo and photos go into `data-slot` images,
  placed by code. Craft rules and layouts live in `principles.ts`, never in
  the prompt only. Priced `motion_graphics`.

## Creator (UGC) video ads

- **One Holo-style screen** (`components/app/ugc/CreatorComposer.tsx`,
  presentational; data in `UgcStudio.tsx`): pick a creator on the left; the
  product, script, emotion, place, platform and length on the right; Generate
  floats bottom right. "Create" / "Your videos" pills on top. No step wizard;
  never bring back product → brief → ideas → script → generate.
- **The product comes from Brand DNA** (`listProducts` →
  `ugcProductFromCatalogue`). The composer never reads a product page;
  "Add product" opens Brain → Brand → Products.
- **Creators** (`src/lib/ugc/creators.ts`, pure): written personas of
  original, fictional people, never photos of real people (no Instagram, no
  Arcads or other licensed actors). Ids are stored on
  `brief.creator.characterId` and the brand look: add, never rename.
  - Photos are generated once by `scripts/generate-creator-portraits.mjs`
    into `public/creators/<id>.jpg`, which also rewrites
    `creator-photos.ts`; `CreatorFace` shows the photo, else the drawn
    `CreatorPortrait`. Creators with a photo are listed and suggested first.
    The photo is the first reference image for a multi-reference model
    (`stockCreatorAsset`, stored once per workspace).
  - `suggestCreators` picks "For your brand" from industry, audience and
    products (string work, no model call).
  - The brand's own people are Inspo "Person" assets
    (`brief.creator.personAssetId`), re-checked on the server; the ones read
    from its website lead the list.
  - "Create your own" (`POST /api/ugc/creators`, charged `image_standard`)
    makes one photo of an original person from a description
    (`creatorPhotoPrompt`) and saves it as a Person. `customCreatorProblem`
    refuses lookalike or celebrity wording before anything is spent.
- **Brand face:** `look.video.creator` (Inspo → Video look, or "Use always"
  in the composer) is used when a brief names no creator
  (`withBrandCreator`). It doesn't make the look `customized`.
- **A typed script is free** (`scriptFromText`, `src/lib/ugc/script-text.ts`);
  only "Write it for me" spends (`ugc_concepts`), and it writes **one**
  script (never a pick of ideas); a person edits it or asks for a new one. An untouched written script
  keeps its shots.
- **Formats are data** ([ADR-0046](docs/adr/0046-creator-video-formats.md),
  [docs/studio/ugc-formats.md](docs/studio/ugc-formats.md),
  `src/lib/ugc/formats/`): 30 kinds of Reel (interviews, skits, talking,
  reviews, lifestyle), each with beats, cast, camera, sound, places, twists
  and a gold example prompt. Ids are stored: add, never rename; old brief
  formats are aliases. The composer opens on the format grid
  (`FormatPicker`, Auto first), the one step before the single screen.
  - `buildFormatVideoPrompt` writes every prompt as real phone footage, "not
    an advertisement", with a timed shot list; split screens only where the
    format uses one. `pickVariant` rotates place, twist and hook per brand.
  - Scripts are written by Sonnet 5.6 (`ugc.concepts`) to `craftRules`;
    `formatScriptIssues` decides what's wrong, the model only writes words.
  - Two-person formats: the pick is the lead (`leadRole`), the second is the
    person's pick or `pickPartner`.
  - **Hook text is drawn by code** (`src/lib/ugc/hook-text.ts`, nine
    Instagram-style presets, ids stored), on the finished video by
    `overlayHookText` before it is stored; it fails open. Never ask a video
    model to draw words.
- `/layout-lab?scene=ugc-formats|ugc-create|ugc-empty` renders the composer
  with sample data (`tests/integration/script-video-flow.spec.ts`).

## Marketing knowledge, creative review and memes (Round 5)

Decision record [ADR-0047](docs/adr/0047-marketing-knowledge-and-creative-review.md),
sources [docs/studio/marketing-knowledge.md](docs/studio/marketing-knowledge.md),
benchmark [docs/studio/round5-benchmark.md](docs/studio/round5-benchmark.md).

- **Code picks the knowledge, the model applies it.** `knowledgeFor` /
  `knowledgeRule` (`src/lib/studio/knowledge/`, pure) give a piece at most one
  framework, its awareness stage, at most three skills and its industry,
  ≤1,800 characters, deterministic. Studio writers read it only through
  `craftRule` in `prompts.ts`; add a framework, skill or industry there, never
  in one prompt. Native kinds get no framework and no selling skills. A skill
  never adds a fact.
- **Layouts are a shortlist** (about 8, `archetypeMenu` `shortlist`, the
  industry's first). `prompt-size.test.ts` caps each system prompt; brain
  blocks are capped in `src/lib/studio/caps.ts`.
- **The picture review scores** by kind (`rubricFor`, `reviewKindOf`).
- **Memes** are concepted by Sonnet (`studio.meme.concept`, replaces the image
  brief for memes): three ideas, a critique, one pick from a code shortlist of
  real templates (`memes/select.ts`, `public/memes`, generated by
  `scripts/memes/import-memegen.mjs`, never hand-edit `templates.generated.ts`)
  or an original scene. `classic` = the template with words drawn by code
  (Anton in `public/fonts`, no image cost); `remix` = the image model redraws
  the scene in the brand's world with no words, code draws the words; never
  remix a real person. Words are checked against the boxes (`memeLineIssues`,
  one retry, then an original scene). Flag `FEATURE_FLAG_MEME_TEMPLATES_ENABLED`
  (with `_WS_<id>`), on unless `false`. `meta.meme_format` / `meta.meme_mode`
  keep the next meme on another template.
- **Sync:** strategy pillar `share` and a funnel stage per Autopilot slot
  (`pillarSequence`, `AIM_STAGE`, `stageLine`); `syncProgramStrategy` syncs
  the goal; the campaign block carries the key message, exact offer, big idea
  and tag; learnings use saves, sends and comments per view (`actionRate`,
  two posts per group, missing numbers left out).
- Free prompt benchmark: `vitest.bench.config.ts` (`tests/bench/`, cases in
  `evals/creative/`), no network.

## Creative system and Trend Radar

Decision record [ADR-0052](docs/adr/0052-creative-system-and-trend-radar.md),
skill `creative-director`.

- **One idea per picture.** `src/lib/studio/creative-system.ts` (pure) holds
  the techniques (ids stored: add, never rename), `techniquesFor` (hiring,
  greeting and event posts stay clear; launches, offers and brand posts get
  big ideas; services a symbolic object), `HOUSE_CRAFT` and `CONCEPT_TEST`.
  The director writes three concepts, scores them and writes the winner, in
  one call. Text and service posts (`directPicture`) and ads go through it
  too. This lifts ADR-0051's metaphor ban; the "no style menus" rule stays.
- **Trend Radar** (`/admin/trends`, `trends.manage`). Trends live in
  `platform_trends`, saved through `admin_trend_save`, with media under
  `platform/trends/<key>/`. Customers read them only through
  `live_trends_for`; matching is pure in `src/lib/trends/radar.ts`; `radarFor`
  fills `ctx.radar`. A trend reaches the director and writers, ideas (`radar`),
  Surprise me (`trend`), Autopilot brains and the campaign plan.
  `RADAR_RULES`: the brand's own style, never the trend owner's art or logos,
  no implied partnership. Trend pictures reach writers only, never a render.

## Creative skill packs (Round 9)

Decision record [ADR-0053](docs/adr/0053-creative-skill-packs.md), research
`docs/studio/research-2026-11/`. Packs are read through
`creativeSkillsFor(workspaceId)`, each `FEATURE_FLAG_SKILLS_<PACK>_ENABLED`
(with `_WS_<id>`), **off unless `true`**; one turns on only after it wins the
blind benchmark (`tests/live/creative-blind.live.ts`, paid: quote USD and get
a yes first; `@<model id>` on an arm pins its image model).
`CREATIVE_BLIND_SET=formats` judges carousels, Stories and ads; prompts come
from `evals/creative/blind-build.ts`, checked free by
`tests/bench/blind-build.bench.ts`.

- **Off is byte-identical.** `creative-golden.test.ts` hashes every bench
  prompt against `evals/creative/golden-off.json`; never let a pack change
  text when it is off.
- **The server picks lines, builders place them** (`skill-lines.server.ts` →
  `skill-lines.ts`): at most 3 lines, 450 characters, facts about the
  business, never menus or checklists (ADR-0051). Heavy data stays server-only
  (`src/server/studio/sectors/`, `example-briefs.server.ts`).
- **Packs:** `relevance` (brief first, `show-the-work`, review sees the
  brief), `type` (one type voice per brand, `type-voices.ts`, never rotated
  per piece), `sectors` (178 business types, `src/lib/studio/sectors/`, ids
  generated by `scripts/sectors/`: add, never rename; optional per-market
  notes, one line picked by the brand's country, `sectorMarketLine`), `video` (no
  product-only kind for a service), `campaign_platform` (tagline, key visual,
  motif in the same plan call), `context` (brand facts reach the director
  whole; WhatsApp link only from the profile's number), `scripts` (Arabic and
  Urdu drawn right to left in Vazirmatn; Hindi off), `headline` (code sets
  the headline on a word-free picture, `headline-overlay.ts`; Edit text needs
  no render), `jobdone` (before/after from two own photos, no image model),
  `besttwo` (a new brand's first 3 pictures: a second take when the first
  scores under 8, better one kept, Mellox's cost, never more), `culture`
  (Round 10 events engine: dates are computed, never stored per year
  (`moment-dates.ts`: Hijri and Chinese calendars through `Intl`, Easter,
  Hindu festival table to 2035); 61 markets in 14 groups
  (`src/lib/studio/markets.ts`, `MARKET_GROUPS`); each moment has a playbook
  (`momentPlaybook`: tone, sectors, clichés, hard rules — Ramadan is
  reflective, never a discount; the Saudi flag never on marketing art).
  Country: Settings → Language "Main market" (`dna.look.market`), else the
  domain, a phone, an address, the language (`countryOf`); server side only
  through `brandMarket` (`src/server/studio/market.server.ts`), which answers
  "no country" with the pack off, so the global list and prompts stay
  byte-identical. It reaches Studio (`momentNotes`), Autopilot's weekly
  shape, the calendar planner, campaign suggestions, and market norms
  (modest imagery, weekend, currency, numerals) through `lookTextFor`).
  Moment ids, market ids and seasonal campaign kinds are stored: add, never
  rename. "Coming up" (`comingUp`) is free and always offered, never forced:
  the Studio and idea-deck chip, a chat starter, Home's Next up.
- **Tracked links** (`FEATURE_FLAG_TRACKED_LINKS_ENABLED`,
  `src/lib/links/tracked.ts`, `/l/[slug]`): own-site links in captions on
  clickable networks become short links; people's clicks (never bots) show in
  goal progress as measured. Instagram and TikTok keep the real link; any
  failure keeps the real link.
- **Cost:** no price changes. Each pack must stay inside
  `plan-economics.ts`; never add a second redo or a model call per piece.
- **Round 11 packs** (off until they win the benchmark; picked by code in
  `src/server/studio/storytelling.server.ts`): `language` (native copy line and
  a free translated-wording check, `copy-banks/`), `stories` (carousel arcs and
  Story recipes, `storytelling/`), `ads` (at most two persuasion levers, only
  where the brand's own facts support them), `schools` (one line of the
  market's design or video habits, `schools/`). Lever, arc and recipe ids are
  append-only. The copy banks and market notes still want a native reader.
- Onboarding's photos screen (`ask/PhotosScreen.tsx`) asks for up to 10 own
  photos (Team → Person, Place/Work → elements); 3+ sets own media to "often".

## Studio: carousels, trends and content memory

- **The director makes posts and carousels** ([ADR-0051](docs/adr/0051-brief-first-generation.md)
  round 3). One strong writer does what Claude does when it calls the image
  model itself: `buildPostPlanPrompt` (`src/lib/studio/post-plan.ts`, route
  `studio.image.brief`, Sonnet 5.6) writes the headline, at most two
  supporting lines and the whole image prompt as plain prose (`concept`);
  `postImagePrompt` (`visual-prompts.server.ts`) adds only the exact words
  (`verbatimTextBlock`), the canvas and the logo corner. Carousels: the
  writer (`studio.carousel`, Sonnet 5.6) returns one `look` for the series
  (`output.carouselLook`) and every slide's `visual` as its image prompt;
  `carouselSlidePrompt` with `look` is the look, that prompt, the exact words
  and the canvas. **Never add style recipes, layout menus, type tables,
  checklists or a "BRAND STYLE highest priority" block back to these
  prompts**: a side-by-side test on the same model (2026-11-17) showed they
  made every post a template and changed the person's words. The brand's own
  look reaches the director as short guidance only (`lookGuidance`).
  - **No copied pictures.** Director posts and slides attach only photos the
    person chose (or the render being revised) and, for slides 2+, slide 1.
    Style anchors and Library loves are not attached to them.
  - **Words are drawn at high quality** (`ProviderTask.quality`, kept on every
    restart); a picture with no words stays medium.
  - `readBrief` (`brief-read.ts`, pure) still reads the brief once
    (`output.briefRead`); `briefFitIssues` (free) still checks the words and
    gets one rewrite on `studio.plan.escalate`. Angle and opening are picked
    only for planned pieces (Autopilot); a person's post gets `BRIEF_ANGLE`.
    A product is never attached to hiring, greeting, event and other
    non-selling briefs, and a product poster keeps the brief's own message.
  - `post-styles.ts` (native styles, ids stored) no longer reaches the post
    or slide prompts; `pickSurpriseIdea` still picks what Surprise me writes.
- **Carousels are designed per slide** (ADR-0051). Slide 1 starts first; the
  others wait on it (`anchor`) and take it as their first reference, so the
  set shares one look. Priced 1 credit for the cover plus ¾ credit per extra
  slide, rounded up to a half credit (6 slides = 5 credits; `carouselCredits`,
  `studioCreditUnits`); prices show halves (`formatCreditPrice`).
  Model slides aren't edited as text in review: the edit chat redraws them.
- **A drawn carousel is one story.** Seamless and own-photo carousels are drawn by code. Pure core in
  `src/lib/studio/carousel/`: `story.ts` (structure, a role per slide,
  `normalizeSlides`, `carouselStoryIssue`), `design.ts` (look per brand,
  colourway and motif per carousel, readable themes), `SlideArt.tsx` (the one
  slide drawing).
  - `SlideArt` is rendered by the Studio preview **and** by
    `src/server/studio/carousel-render.server.tsx` (next/og → JPEG). Keep it to
    inline styles, flexbox and numbers derived from the width, or the two drift.
  - The image model only ever makes the optional cover picture. Slide text is
    never sent to an image model.
  - `carousel-assets.server.ts` stores the slides (`meta.asset_storage_paths`,
    hash in `meta.carousel`). The publisher asks `ensureCarouselMedia` right
    before sending, so an edited slide is redrawn, never published stale. Paths
    and the stored look come from user-editable `meta`: both are re-validated.
  - Scripts the fonts can't draw (`canRenderText`) keep the old behaviour; it
    fails open and never fails a job.
  - **Connected slides** (`controls.seamless` → `design.flow: "seamless"`) are
    one long picture cut at the slide edges, and the last slide meets the
    first. Everything in the background is placed by its distance from the
    start of the carousel (`ribbonLift`, `backdropTiles`), in whole turns, so
    it joins and loops; a render test compares the pixel columns at every
    edge. The image model makes one wide background with no words (slot
    `backdrop`, `carouselBackdropPrompt`), laid behind every slide as mirrored
    copies; the slides are then drawn by `storeCarouselSlides`. Never generate
    connected slides one image each: their edges can't meet. A failed
    background still draws the carousel, plain.
- **Social trends are one shared, stored snapshot** (`social_trend_snapshots`,
  scope `global`; `src/server/studio/social-trends.server.ts`, pure half in
  `src/lib/studio/trends.ts`). Refreshed every few days from the **existing**
  run-schedules hook via the one search path. Generators only read it: a brief
  never triggers a trends search. A trend is kept only if it cites a source the
  search returned (`groundTrends`). Flag `FEATURE_FLAG_SOCIAL_TRENDS_ENABLED`.
- **Art direction is one library** (`src/lib/studio/art-direction.ts`, pure):
  proven campaign layouts (oversized object, product in its own world,
  exploded view, miniature diorama, giant word behind the subject, and so on),
  written brand-neutral, plus the craft rules every picture gets. The image
  brief picks a layout (`artDirection`), post images and carousel covers are
  staged on it, and a brand style with its own layout or exact references
  keeps that layout. Add a layout there; never name another brand in it.
- **Creative knowledge is one module** (`src/lib/studio/creative-knowledge.ts`,
  pure; sources and licences in [docs/studio/creative-knowledge.md](docs/studio/creative-knowledge.md)):
  deliverables (offer, event, launch, quote, tips cover...) with reading order
  and "never invent" rules, exact copy as verbatim data with one emphasis per
  brand, the type system, the final quality check, and the writers' cover test
  and self-review. Post images, carousel slides, Story frames and the briefs
  read it; add a rule there, never in one prompt only. Keep the attribution
  table current when a source changes.
- **An ad is not a post: it has an objective** (`src/lib/studio/ad-objectives.ts`,
  pure; ids stored, add never rename): sell, leads, clicks, awareness,
  win back visitors, app installs, local visits, event. `controls.adObjective`
  (picker in Studio), else `resolveAdObjective` from the brief and goal; a
  revision keeps it. It sets the copy method, the three angles tested, the
  buttons, the layouts tried first (`pickAdFormat`) and the picture's job, plus
  `AD_POLICY_RULES` (no invented urgency, never assert personal attributes).
  Ad pictures get the same `TYPE_SYSTEM` and `qualityCheckLines` as posts. Every
  ad also writes Google search lines (`search`, kept only within 30/90 chars,
  stored as `meta.ad_search`), which the Google Ads connector uses first.
- **An ad is a designed ad.** `src/lib/studio/ad-formats.ts` holds the proven
  static layouts (ids stored on jobs: add, never rename). The ad prompt picks
  one (`pickAdFormat`), the copy model writes `onImage` for it, and
  `adImagePrompt` renders a finished ad with exactly those words. A look with
  no words on pictures, composed artwork or a source-photo edit keeps the
  plain visual, and so does an ad about a picked product (its photo is kept
  unchanged, ADR-0035), so layouts that need a product (`needsProduct`) are
  not offered or picked. A format's copy rules never allow an invented quote,
  offer, figure or competitor.
- **Versions, the edit chat and the ideas deck** (review tools):
  - Versions (`src/lib/studio/variations.ts`): a revision with target
    `variations` renders 2-4 `option:N` slots for a single-picture piece,
    saved without linking the post. Priced per picture from the catalog's
    `image_standard` (2 creation points each); only finished versions are
    captured. Choosing one is `POST /api/studio/jobs/[id]/choose` (free): it
    links that picture and swaps it with `main`. Any other new render drops
    old versions.
  - The edit chat (`EditChat.tsx`, pure routing `src/lib/studio/edit-chat.ts`)
    is the only change box in review: `planEdit` sends a message to the
    picture (`media`, edited on the current render), the words, both (`all`)
    or versions, and shows the price before it is sent. Every message is an
    ordinary revision. Undo is `POST /api/studio/jobs/[id]/restore` (free),
    which rewrites the post from the earlier job; not offered for carousels
    or Stories.
  - The ideas deck (`IdeaSwipeDeck.tsx`, pure `src/lib/studio/idea-deck.ts`)
    keeps saved and skipped ideas per browser only. More ideas is always a
    person's click.
- **Make more from this** (`src/lib/studio/repurpose.ts`, pure): a finished
  piece offers the formats it can become (`repurposeTargets`), in review
  (`MakeMoreFrom.tsx`) and on the chat's Studio card. A click opens a draft
  with `sourceContentId` (shown as "Made from …" in the prompt box); nothing
  is made until Generate. In chat, "turn this into a carousel" right after a
  piece (`detectRepurposeIntent`) starts from that piece. The server reads the
  source by id against the job's workspace and every text prompt keeps its
  facts (`sourceSection`). A picture becomes a video with the picture kept.
- **A carousel can show the brand's own photos and screenshots**
  (`src/lib/studio/carousel/photos.ts`, `carousel-photos.server.ts`). Code
  places them on slides (`assignPhotos`: cover first, the last slide stays
  type-only) in a `phone`, `browser` or `photo` frame; screens are cut to
  their window from the top on the server, never redrawn. `carousel.photos`
  stores workspace paths only (re-checked by `workspacePhotos`); signed links
  are added on read.
- **Type-led structures have their own looks:** `reveal` / `intro` → `swiss`,
  `running-joke` → the `glow` motif (`pickCarouselDesign`). `BRAND_LOOKS`
  keeps the original four, so adding a look never reshuffles a brand's look.
- **A website capture is always shown in a device** (`screenCaptureIds`,
  `cropToScreen`, `image-website-showcase`), never as a raw picture.
- **"From my website"** (`videoMode: "site"`, `src/lib/studio/site-reel.ts`,
  `clip-edit/site-frame.server.ts`, `siteScroll`): one full-page capture
  scrolls in a code-drawn device with holds and eased moves and loops back to
  the top. No model call; priced as `photo_recap`.
- Lessons from studied reference posts are distilled into these modules and
  [docs/studio/reference-study-2026-10.md](docs/studio/reference-study-2026-10.md).
  `Post Training/` is never committed or shipped; never name a brand from it.
  How to use or add a recipe (layouts, ad layouts, words on a person's own
  photo `photo-design/overlays.ts`, openings): the `studio-design-recipes`
  skill (`.claude/skills/`).
- `src/lib/studio/playbook.ts` is the steady layer (how each platform and
  format works); review it when a platform changes.
- **Picture styles** (`src/lib/brand-look/picture-styles.ts`, ids stored on
  `dna.look.visual.styles`: add, never rename): up to three, or "Let Mox
  decide" (`stylesAuto`, `autoPictureStyles` from industry and products).
  Chosen in onboarding (`StylesScreen`, replaced the swipe deck) and Inspo →
  Post look (`PictureStylePicker`). There is no "Photo" medium choice any more.
  Surprise me rotates them per piece (`styleForPiece`).
- **Surprise me** (was "Write it for me", `PromptWriter`): a 60–160 word brief
  (`PROMPT_BLUEPRINTS`) that says WHAT, never camera or lighting. With no media
  of the person's own it sees the top of the brand's site capture
  (`loadSiteGlance`); it may use Media named in the brief (`mediaForBrief`).
  Every brief passes `briefIssues` (free) and gets one rewrite with the reasons.
- **Copy QA** (`src/lib/studio/copy-qa.ts`, pure): generic AI phrasing and
  on-picture words over 12 get one more take in the runner's loop, then the
  draft is kept (soft, never fails a piece). The person's own words are theirs.
  The catalogue block carries each product's benefits and real page, and
  writers send people to that page; never invent a link.
- **Retired kinds:** meme and before/after (`RETIRED_CATEGORIES`, the memes
  playbook, `RETIRED_VIDEO_KINDS`) are no longer offered or picked; Auto picks
  designed kinds only. Their ids stay readable for old posts.
- **Kinds are retired** (ADR-0051): `resolveCategory` always returns null,
  there is no picker and nothing picks one; the brief decides what a post is.
  The list below stays only so old posts' ids still read.
- **A post had a kind** (`src/lib/studio/categories.ts`, pure; ids stored on
  `intent.category`: add, never rename): sale, product, launch, meme,
  relatable, trend, tips, myth, before/after, proof, behind the scenes,
  storytime, this-or-that, quote, local, aesthetic, list, UGC. Picked in the
  Options panel (`CategoryPicker`, Auto first; Auto never makes a meme,
  `NEVER_AUTO`), by a template
  (`TEMPLATE_CATEGORY`) or by Write it for me (`pickCategory`, never the last
  two). It steers every writer (`categorySection`), the visual brief and the
  image prompt: `register: "native"` kinds (meme, POV, UGC…) are made like a
  real phone post with no ad polish; a meme picks a `MEME_LAYOUTS` layout and
  its exact lines are set verbatim. A carousel follows the kind's structure.
  A meme may be made on a real template (ADR-0047, below) or as an original
  scene; an original scene never shows a real person.
- **No joke twice.** A post stores `meta.category`, `meta.meme_layout` and
  `meta.joke` (`outputJoke`); every writer sees taken jokes in
  `memorySection`, the next meme skips the last two layouts
  (`recentMemeLayouts`), and `findRepeatedJoke` (`novelty.ts`) sends a
  repeat back once with the reason.
- **New idea, same brand** (`src/lib/studio/memory.ts`): the opening style
  rotates (`pickHookStyle`), used openings are listed and checked
  (`findRepeatedOpening`), and published copy is offered as a voice reference
  only. The carousel look is fixed per brand; its colourway and motif never
  repeat the previous carousel.
- Live check: `tests/live/studio-carousel-trends.live.ts` (collecting behind
  `TRENDS_LIVE_REFRESH=yes`).

## Own photos and clips (design with the brand's real media)

Full reference: [docs/studio/photo-design.md](docs/studio/photo-design.md),
decision record [ADR-0036](docs/adr/0036-own-photos-and-clips.md). Flags
`FEATURE_FLAG_PHOTO_DESIGN_ENABLED` / `FEATURE_FLAG_CLIP_EDIT_ENABLED` (each
with `_WS_<id>`), on unless `false`.

- **Photos are composited, never redrawn**, unless the person chose "Blend it
  more". The image model draws a design layer with key-colour windows
  (`src/lib/studio/photo-design/`); code places the real photos
  (`src/server/studio/photo-design/compose.server.ts`).
- **A photo design is always made.** A layer that fails the pure checks
  (`checks.ts`) is asked for once more with the reason; if that fails too, the
  windows it did leave are used (`lenientWindows`, faces kept clear of the
  design), else code lays the photos out at the post size
  (`composeFittedPhotos`: whole over a blurred copy, or a grid), with a
  warning. Every model image is brought to the exact ratio asked
  (`fitPortraitImage`), and a "Post as is" photo outside the feed range
  (4:5 to 1.91:1) is shown whole on the post canvas (`sourcePhotoCanvas`,
  `fitWhole`). Never crop or redraw the photo to fit.
- **The model never draws a logo or a person**; only the real logo, placed by
  code.
- `resolvePhotoMode` decides the mode once, before pricing. "Post as is" with
  words asked for, a picture edit or versions becomes a design.
- **Clips and recaps** (`src/server/studio/clip-edit/`, FFmpeg):
  - the footage is kept;
  - the render runs in `after()` and parks its result in the cache for
    `advanceStudioJob`;
  - no cron job;
  - animated recap photos are `motion:<n>` slots, never linked to the post;
  - **which part of a clip is used is code's decision** (`src/lib/studio/smart-cut.ts`):
    FFmpeg measures scene changes, black/frozen footage and pauses, the minute
    is shared so every clip appears, and pieces join with one short `xfade`.
    No Python and no second toolchain;
  - **captions only when someone talks**, heard once per sound (cached by
    hash) by local whisper.cpp (`WHISPER_CPP_PATH` + `WHISPER_MODEL_PATH`) or
    route `studio.transcribe`; cues, colours and position are pure
    (`src/lib/studio/captions.ts`), words heard in silence are dropped, and a
    failure leaves captions out, never the video;
  - the brand's own sound is brought to -14 LUFS.

## MotionMox (animated elements on people's own clips and photos)

Full reference: [docs/studio/motionmox.md](docs/studio/motionmox.md), decision
record [ADR-0045](docs/adr/0045-motionmox.md). Flag
`FEATURE_FLAG_MOTIONMOX_ENABLED` (with `_WS_<id>`), on unless `false`.

- **MotionMox is Mellox's modified fork of Remotion** (`vendor/motionmox`,
  packages `@motionmox/*`; the full fork is cloned outside the repo). It is
  renamed and patched only by `scripts/motionmox/rename.mjs`, built with
  `build.mjs`, copied in with `sync.mjs`. Never hand-edit `vendor/motionmox`.
- **The licence stays:** Remotion's `LICENSE.md`, copyright and `NOTICE` are
  never removed. Free License while Mellox has 3 or fewer people; past that a
  Company License. Never sell or offer MotionMox to customers as a tool.
- **Code shapes, MotionMox draws.** `planMotionMox` (`src/lib/studio/motionmox/`)
  decides the elements; `groundSpec` drops words that aren't in the approved
  copy, the brand's name or the person's quoted words. The model never writes
  a composition or a spec; a price or button nobody wrote is left out with a note.
- Element ids (`elements.ts`) are stored on jobs (`controls.motionElements`):
  add, never rename.
- Renders are offline (loopback only), one at a time, from a bundle built once
  (`npm run motionmox:bundle`). If MotionMox fails, the FFmpeg path makes the
  same video (`renderer` in the asset's metadata). No new cron job, no new price.
- Live check: `tests/live/motionmox.live.ts` (behind `MOTIONMOX_LIVE_AI=yes`).

## Library and taste (hearts teach Mellox)

Decision record [ADR-0038](docs/adr/0038-library-taste.md). Flag
`FEATURE_FLAG_TASTE_ENABLED` (with `_WS_<id>`), on unless `false`. Off: no
hearts, RPCs answer 404, no prompt block, no lean.

- **Nothing is cropped.** Library tiles are masonry at each piece's true shape
  (`src/lib/library-grid.ts`, `src/components/app/library/`), pictures
  `object-contain`. Never go back to fixed-ratio `object-cover` tiles.
- **Bulk uploads** (Library → Upload, `library/LibraryUpload.tsx`; Inspo's
  board and media): up to 100 files a pick, four at a time, one summary
  toast. Photos up to 100 MB, videos 200 MB (Inspo videos 300 MB). Every
  upload route uses the `upload` rate tier, never `generate`. The bucket cap
  is raised by migration `20261109120000_raise_asset_upload_limit.sql`.
- **One reaction per piece per brand** (`content_reactions`, `love` / `less`,
  shared by the team). A post's subject is its `group_id`; a post's picture
  belongs to its post.
- **Traits are copied from stored rows only** (`traitsOf`,
  `src/lib/taste/traits.ts`) by `setReaction` (`src/server/taste/`, RPC
  `src/server/fns/taste.ts`, editor only). Never take a trait from the browser.
- **Honest thresholds** (`src/lib/taste/learn.ts`): two loves to like a value,
  two lesses to avoid one, newest 200 reactions. Never lower them.
- **Generators get taste only through** `tasteContextFor` / `tasteBlockFor` or
  `ctx.taste` (`loadStudioContext`). Pickers take a lean through `applyLean`,
  which never empties a list and runs after the picker's own rules.
- **Loved pictures become Inspo references** ("Loved in Library") only when the
  asset has none; removing a heart removes only the reference it created.

## Backlink Growth (buying real placements)

Mellox **buys** backlinks; it does not analyse someone else's. A user picks the
page they want to rank and the sites to appear on, Mellox writes the brief, buys
the placement through a fulfilment provider, then fetches the published page to
prove the link is really there. The user never needs a provider account and
never sees one.

- **Paused in the UI ("coming soon").** The route `/w/<id>/app/backlinks`
  (`BacklinksRoute`, an `AppModalShell` over `AppShell`) shows a coming-soon
  state instead of `LinksPanel`; it is not in the sidebar at all, and it is not sold: the catalog marks
  it `availability: "later"` and it is off the plan highlights and the pricing
  table. To bring it back, render `LinksPanel` in the route, restore the
  **Intelligence** sidebar entry, set it to `"launch"` and restore the copy. UI in
  `src/components/app/links/`, RPC `src/server/fns/links.ts`, stubs
  `src/lib/links.functions.ts`.
- **Mellox owns the provider credential** (`RIXOT_API_KEY`) — never ask a user
  to paste a token or connect their own account. Without it the surface reports
  itself unavailable instead of failing at the moment someone tries to buy.
- `src/server/links/rixot/client.server.ts` is the only file that reads the key
  or talks to the provider. **Its POSTs are never retried**: the provider has no
  idempotency key on its order call and no way to remove a basket item, so a
  repeat is money that cannot be recovered.
- Two invariants shape everything (both stated in the migration header):
  - **Basket exclusivity** — one provider account and one basket are shared by
    every workspace, and the pay call charges for the whole basket. So exactly
    one order cycle may touch the provider at a time, enforced by the lease row
    `provider_basket_lock` with a fencing token that every write carries.
  - **No blind retry** — an unknown POST outcome is resolved by _reading_ the
    basket. An unknown order resolves by items appearing; an unknown pay by
    items disappearing.
- Anything the runner cannot resolve with certainty quarantines the lock and
  halts the queue (`needs_operator`). A stuck queue is recoverable; an
  unattributed charge is not.
- The money decisions are pure and tested in `src/lib/links/basket.ts`
  (`preflightVerdict`, `payVerdict`); `reconcile.server.ts` is only the database
  half. Paying requires pinned basket ids, set equality both ways, and a total
  matching to the cent.
- **Credits**: `workspace_credit_ledger` is append-only (a trigger refuses
  UPDATE and DELETE even for `service_role`); `apply_credit_entry` is idempotent
  on `(workspace_id, idempotency_key)`, and keys derive from row ids only.
  Held at checkout, captured at payment, refunded per line if a placement never
  appears. Top-ups go through Stripe (`src/server/billing/stripe.server.ts`);
  with no Stripe key the packs show disabled rather than breaking.
- **Pricing is server-side only** (`src/lib/links/pricing.ts` + env
  `MELLOX_LINK_MARGIN`, `MELLOX_CREDITS_PER_USD`). The browser's total is
  checked against the server's at checkout, never trusted.
- **Relevance is Mellox's own read, labelled as such.** The provider catalog has
  no dependable category, so `src/lib/links/rank.ts` ranks on figures it really
  returns (domain rating, referring domains, ranking keywords, price) and
  `match.server.ts` fetches a sample page for Claude to judge topical fit. Never
  invent a score the data cannot support; file hosts and throwaway TLDs are
  refused outright.
- **A placement only counts once verification says so.** The provider saying
  "published" is not proof. `link_order_lines_live_needs_proof` refuses `live`
  in the database without a real check, mirroring `backlink_opportunities`.
  Verification (`src/lib/backlinks/verify.ts` + `src/server/backlinks/
verify.server.ts`, through `safeFetch`) is deliberately conservative: a bot
  wall, truncated body or client-rendered page is `unreachable`, never
  `missing`, and a link is only `lost` after two consecutive misses a day apart.
- Attribution from the provider's link list is `(target, keyword, donor, cost)`,
  which is **not a key**. A tie is recorded as `ambiguous` and the word reaches
  the user rather than being smoothed over.
- Background work: `/api/public/hooks/link-orders` every minute (advance one
  cycle, poll links, verify, refund) and `/api/public/hooks/link-catalog` daily
  (mirror the catalog into `rixot_donors`).
- Live checks: `tests/live/links.live.ts`. Everything in it is a GET and spends
  nothing; the one test that really buys a placement is gated behind
  `LINKS_LIVE_BUY=yes`.

## Billing and credits

Status and next steps: [docs/billing/PROGRESS.md](docs/billing/PROGRESS.md); decision
records ADR-0027 and [ADR-0050](docs/adr/0050-pricing-v4.md) (pricing v4).

- **Catalog** `src/lib/billing/catalog.ts` is the only source of prices, plans, limits
  and feature gates (browser-safe). Never put a price anywhere else.
- **Pricing v4: no Free plan, one credit.** Starter $49 / Growth $149 / Agency $399
  (yearly $39 / $119 / $319 a month), 150 / 500 / 1,500 credits, Enterprise is "Talk
  to us". `free` is only the locked no-plan state (`hasActivePlan`): `AppShell`'s
  `BillingPanel requirePlan` shows a picker that can't be closed. 1 credit = 1 image
  post = 30 ledger units (`UNITS_PER_CREDIT`, `cr()`, `formatCredits(units)`);
  text work is included (0 credits: no hold, but `assertIncluded` still checks the
  plan). Video is credits per second (`videoCreditsFor`). Never add a Free plan,
  creation points or Video Credits back; old balances only spend down.
  Margins are code (`plan-economics.ts`, its test is the floor).
- **No plan, no app.** `PlanGate` (`src/components/auth/PlanGate.tsx`, `/api/billing/access`,
  `src/server/billing/access.server.ts`) sends a signed-in person with no plan to `/checkout`
  before `/projects`, `/start`, onboarding or any workspace draws; members of a paid brand and
  billing admins go in. A new brand needs a plan (`createWorkspace` answers 402).
- **Trial codes are the only way in without paying first** (migration
  `20261118120000_promo_trials.sql`, pure `src/lib/billing/promo.ts`, server
  `src/server/billing/promo.server.ts`, staff page `/admin/promos`). A code gives N days and
  N credits, still needs a card (Stripe `trial_period_days`, cancel if no card at the end), and
  the plan picked is charged when the trial ends, then every period on that date. While it runs
  the account is on the **trial tier** (`applyTrialTier`: `TRIAL_FEATURES` only, one brand, one
  seat, no video). One trial per account and per card (`redeem_promo_code`, claimed at the
  webhook, never at checkout); a refused claim cancels the subscription before anything is
  granted. There is no open trial any more: `trial: true` without a code is refused.
- **Staff access passes** (`giftAccessPass`, `/api/admin/users/access-pass`): a plan or the
  trial tier (`comped_tier = 'trial'`) for 1–90 days with credits that end with it, no card,
  no renewal (`next_grant_at` cleared). Never over a card subscription.
- **One wallet per owner** (`billing_accounts`), shared across their brands; meters
  `credits`, `pro_messages`, `flash_messages` (legacy `video` / `premium_video` /
  `creation` balances only spend down).
- **Paid user actions go through `runMetered` / `beginDeferredMetered`**
  (`src/server/billing/metered.server.ts`): hold → run → capture, release on failure.
  Included work uses `requireBillingFeature` / `requireWithinLimit`. Background jobs
  use `beginAsyncCharge` → `link(kind, rowId)` (`async-charges.server.ts`) and settle
  from the job's own status; add new kinds to `billing_async_links` and `outcomeFor`.
- **Short clips** (8 s or less on Economy or Standard: a picture brought to life,
  each animated recap photo, an 8 s video or video Story) are `studio_short_clip`:
  `SHORT_CLIP_CREDITS`, decided by the pure `shortClipPlan`
  (`src/lib/studio/short-clip.ts`). Everything else, UGC included, is per second.
- Notices go through `notify()` (`src/server/billing/notify.server.ts`, deduped per
  window); email only via `src/server/notify/email.server.ts` (Resend).
- Tracked prompts: `src/server/geo/tracked-prompts.server.ts`, run from the existing
  geo-scans cron; weekly checks included, "Check now" charged.
- `BILLING_ENFORCEMENT` off / shadow / on (+ per-account override). Errors are 402
  with a `code`; the client shows a toast with a button, never an automatic pop-up.
- **Social publishing never costs credits** on any plan (Post for Me); only a hidden
  monthly fair-use cap (`postsFairUse`).
- **Payments are Stripe, on Mellox's own page.** Every Upgrade / Plans / Buy press
  (`open:upgrade`, `useBillingActions().purchase`) goes to the full-screen
  `/checkout` (Plan → Payment → Launch, `src/components/checkout/`, links only
  through `checkoutHref` in `src/lib/billing/checkout-link.ts`), never a window in
  the canvas and never a new tab. Payment is an Elements-mode Checkout Session
  (`ui: "elements"` on `/api/billing/checkout`, `STRIPE_PUBLISHABLE_KEY`); Launch
  only says "active" after `/api/billing/checkout/status` does. A subscriber's
  plan change is made in place (prorated). Purchasing opens only when
  `npm run billing:stripe-readiness` passes (every catalog price mapped in
  `billing_price_map`: after a price change run `billing:stripe-sync`). No
  invented reviews or fake countdowns on it. `/checkout-lab` shows every scene.
  Manual `billing_purchase_requests` (`/admin`, `manual.server.ts`) remain for
  admins (`BILLING_ADMIN_USER_IDS`).

## Website source connectors (GitHub)

Full reference: [docs/github-connector.md](docs/github-connector.md), decision
record [ADR-0011](docs/adr/0011-github-app-website-connector.md).

- Server code in `src/server/connectors/`; RPC `src/server/fns/connectors.ts`;
  webhook `src/app/api/integrations/github/webhook`; UI in Settings → Connections
  (`src/components/app/connectors/`), and contextually from a finding's "Fix this".
- Never persist or return GitHub tokens, keys or raw API responses — map rows
  through `present.ts`. Only `api.server.ts` talks to `api.github.com`.
- Role checks use `requireWorkspaceRole` (throws `ForbiddenError` → 403).
- Repository writes go only through `git.server.ts`: new `mellox/` branches,
  paths checked by `paths.ts`, exact-content approval, a PR — never a push to a
  base branch. The one merge path is an admin pressing "Merge now" on a GEO fix
  (see AI Visibility). Every write is audited (`src/server/audit.server.ts`).

## Connected apps (Composio)

Decision record [ADR-0042](docs/adr/0042-composio-integration-layer.md);
capability checks in [docs/integrations/capability-matrix.md](docs/integrations/capability-matrix.md).
Flags `FEATURE_FLAG_INTEGRATIONS_ENABLED` (on unless `false`, with `_WS_<id>`)
and `FEATURE_FLAG_INTEGRATIONS_TESTING` (off unless `true`, with `_WS_<id>`).

- **One gateway:** `src/server/integrations/composio/gateway.server.ts` is the
  only file that reads `COMPOSIO_API_KEY` or calls Composio. Writes are never
  retried; an unclear write is `unknown_outcome` and is resolved by reading.
- **One guard:** every tool runs through `runIntegrationTool`
  (`src/server/integrations/execute.server.ts`): account belongs to the
  verified workspace and is active → tool is on the catalog allow-list → role →
  a write needs an `approvalRef` → rate limit (`integration-read` / `-write`)
  → `integration_tool_calls` (append-only) + audit. Never call the gateway's
  `executeTool` from anywhere else.
- **One catalog:** `src/lib/integrations/catalog.ts` lists every app, its
  method, availability (`live | testing | needs_approval | later`), what Mellox
  does with it and the exact tool slugs. Never list a destructive tool (a test
  enforces it); only OAuth apps, never a pasted key. An app is shown only once
  its workflow exists.
- **Identity is the workspace:** Composio user `mellox_ws_<workspaceId>`
  (`composioUserId`), derived, never stored or taken from a request.
  `completeConnect` re-reads Composio before trusting an account.
- Accounts: `integration_accounts` (Composio ids only, no tokens); connect →
  `/api/integrations/apps/callback` → `AppConnectCallback` with
  `useConnectWindow("apps")`. Status is swept every 6 h from the **existing**
  `sdr-reconcile` hook (`sweepAccounts`); no cron job of its own.
- UI lives in **Settings**, three places only: **Social accounts**
  (`SocialAccountsSection`, every network the same, whichever provider is
  behind it), **Connectors** (`connectors/ConnectorsGallery.tsx`: one
  searchable grid of real logos; a tile opens that app's own connector, Canva
  shown once) and **AI assistants** (MCP, unchanged). Open one with
  `open:settings` `{ section, connector }`; the old `analytics` / `website`
  sections and `/channels` links land in Connectors. App marks are the real
  logos in `brand/AppLogo.tsx`; never draw a look-alike.
  Both pages share `connectors/ConnectorParts.tsx` (hero, square logo tiles,
  opened view) and are presentational (`SocialGrid`, `ConnectorsView`), shown
  in `/connections-lab` (scenes `social`, `connectors`).
- **Offer an app where it's needed**, not as another page: Canva in a
  picture's edit tools (`CanvaEditButton`); a finished piece's "Send to" row
  (`studio/SendToApps.tsx`, `sendAppsFor`) shows the apps that fit it (ads →
  Google Ads, Drive; posts and articles → Drive, Gmail), connected ones as
  actions and the rest as dashed chips that connect in a sign-in window
  (admins); Sheets in the calendar's Export menu.
- **The Reddit agent** (`/w/<id>/app/communities`, `communitiesPath`) is in
  the sidebar under Create; Brain → Market → Communities links there. It is
  the agreed sidebar exception.
- A social network that signs in through Composio opens a marked window
  (`openConnectWindow("apps")`); `SocialAccountsSection` hears the result on
  the connect-window channel as well as Post for Me's, so no refresh is needed.
- **Social on Composio (Phase 2):** Instagram, Facebook Pages, Pinterest,
  LinkedIn and YouTube, every network Composio signs in to without an app of
  Mellox's own (`COMPOSIO_PUBLISHING`, `src/lib/social/routing.ts`); X,
  Threads and TikTok need one, so they stay on Post for Me. The provider is
  per account.
  - A tool that takes a file (LinkedIn pictures, a YouTube video) gets a
    `{ $file }` argument (`fileFor`, `requests.ts`); the publisher fetches it
    through `safeFetch` and puts it in Composio's file store
    (`stageIntegrationFile` → gateway `uploadFile`) just before the step.
  - LinkedIn video goes from a person only; YouTube takes video only.
  - Connecting looks up where it can post (`syncDestinations`,
    `src/lib/social/composio/destinations.ts`): each Page, board or business
    account is one `social_accounts` row (`provider = 'composio'`,
    `provider_account_id = <integration account id>:<destination>`).
  - The Post for Me handlers take `deps.composio` (wired in
    `postforme/workspace.server.ts`): those accounts are listed, sent by
    `src/server/social/composio/service.server.ts`, cancelled, retried and
    disconnected there. Post for Me never sees them.
  - Pinterest is a Studio platform (`PlatformId`), Composio only (never on
    Post for Me's list; `connectablePlatforms` adds it to the accounts
    picker). A Pin is one 2:3 picture from the image post: `pinIssue`
    (`src/lib/social/pinterest.ts`) refuses video, Stories, carousels and
    words alone before approval.
  - Requests are pure (`src/lib/social/composio/requests.ts`), matched to the
    live tool schemas. Stories, LinkedIn media and YouTube uploads are refused
    with a reason, never guessed.
  - Mellox keeps their schedule: rows park as `pending` and the **existing**
    `run-schedules` hook sends them (`runDueComposioPosts`) only while the item
    still reads `scheduled`. A send is never retried by itself; a cut-off or
    timed-out publish fails as `unknown_outcome` and Retry is a person's click.
- GitHub, Slack, Notion, Google, WordPress, Webflow and Wix stay on their own
  connector code. Wix is shown only when `checkWixConfig()` passes (its app
  keys are set); a site already connected still shows.
- **Canva runs through Composio.** Mellox's own Canva app (`CANVA_CLIENT_ID`)
  is used only for a workspace with an active direct connection or switched on
  with `FEATURE_FLAG_CANVA_OWN_APP_ENABLED` (`_WS_<id>`, off unless `true`:
  Canva's reviewers must test that app). The edit flow (`src/server/connectors/canva/`) is the
  same either way: `canvaRequest` sends each call through the guarded proxy
  (`runIntegrationProxy`, `execute.server.ts` → gateway `proxyRequest`),
  limited to the catalog's `proxy` endpoint allow-list (`allowedProxy`, exact
  paths, `:id` segments only, never DELETE).
- **Drive, Gmail, Google Ads** (`business.server.ts`, button row
  `studio/SendToApps.tsx`): Drive only adds files to a "Mellox" folder; Gmail
  only saves drafts; Google Ads makes a **paused** Search campaign from a
  Studio ad (budget → campaign → ad group → responsive search ad), admins
  only. Never send a status that runs an ad. TikTok Ads stays `later` until
  its send flow exists.
- **Business apps** (`src/lib/integrations/business.ts`, pure;
  `src/server/integrations/business.server.ts`), each tied to one workflow:
  - HubSpot only reads: the count of contacts added since the goal started is
    kept on `integration_accounts.metadata.leads` by the **existing**
    sdr-reconcile sweep (`refreshLeadCounts`) and shown as measured by
    `goalProgress`. Never estimate it.
  - Mailchimp makes a **draft** campaign from a post (`saveEmailDraft`); never
    add a send or schedule tool.
  - Google Sheets makes a new sheet from the calendar
    (`exportCalendarToSheets`); it never edits an existing sheet.
  - Both writes are chat buttons (`CHAT_ACTION_TOOLS`) and MCP tools
    (`src/server/mcp/tools/apps.ts`), and a person's click in the app: the
    calendar's Export menu ("New Google Sheet", exactly the posts on screen,
    placed by `entryFromContent`) and review's Email section (`EmailDraft`).
    Both show only when the app is connected (`useConnectedApps`).
  - The weekly report adds the measured lead count and the week's community
    threads (`growthFacts` in `autopilot/ports.server.ts`); a missing part is
    left out. Shopify, Klaviyo and Drive are `later`.
- **Every connected app is put to work.** `src/lib/integrations/uses.ts` lists
  what each app does and the place it happens; the connector's opened view
  shows it as "Use it now" once connected (`connectors/AppUses.tsx`). Add an
  app's uses there when its workflow ships.
  - Composio social accounts (Instagram, Facebook, YouTube, Pinterest) fill
    `social_account_posts` like Post for Me's feed (`src/lib/social/composio/feed.ts`,
    pure; `src/server/social/composio/feed.server.ts`), from the existing
    sdr-reconcile sweep, Analytics' Refresh and once after connecting.
    LinkedIn isn't read: its API doesn't list a member's posts.
  - Google Ads (GAQL, last 30 days per campaign) and HubSpot (new contacts,
    30 days vs the 30 before) are kept on `integration_accounts.metadata.report`
    (pure `src/lib/integrations/reports.ts`, `reports.server.ts`) and shown in
    Analytics → Ads & leads. No new table, no cron job.
  - A Studio ad sent to Google Ads also gets phrase keywords Google itself
    suggests for the landing page (`readKeywordIdeas`); the campaign stays paused.
  - `completeConnect` waits for Composio to leave `INITIATED` before deciding,
    so a good sign-in is never stored as an error.
  - Canva's Magic Layers is a preview API Canva never serves to public apps
    (Composio): on Composio a carousel goes straight to the editable rebuild,
    and a single picture opens whole with Canva's own Magic Layers as the way to
    split it. Don't promise editable text for a single picture.
- **Agents are names for work that exists** (`src/lib/agents/roster.ts`, pure):
  each has a place, needs, Autopilot automations, control-plane workers and
  chat reads. `getAgents` (`src/server/fns/agents.ts`) works out the state from
  stored rows only; Settings → Agents (`AgentsPanel`) shows it above
  `OperationsInbox`, the one approvals list. Never give an agent its own chatbot
  or a way to act without a person's click or an approval.

## Inbox (Engage: auto-reply, quick replies, what people ask)

Flag `FEATURE_FLAG_ENGAGE_ENABLED` (with `_WS_<id>`). Route `/w/<id>/app/inbox`
(`inboxPath`, `open:inbox`, chat place `inbox`), a sidebar row under Social
(the agreed exception, like Communities). UI `src/components/app/engage/`: one
page, no tabs (`InboxScreen`, presentational; `/engage-lab`): header with
Refresh and the Auto-reply switch, "Mox needs to know" (open questions, one
line to answer each), four numbers, the comments with an editable reply each,
and on the right "How Mox replies" (the team's rules), "What people ask"
(answers) and "Quick replies" (a short form in a dialog). RPC
`src/server/fns/engage.ts`, server `src/server/engage/`, pure rules
`src/lib/engage/`. Meta (Facebook Login for Business, `META_*` env) is read
only through `meta/graph.server.ts`; POSTs are never retried, an unknown
outcome is resolved by reading (a reply) or left `unknown` (a DM).

- **Auto-reply: Mox answers by itself** (owner's decision 2026-11-25,
  `auto-reply.server.ts`, pure `auto-reply.ts`, migration
  `20261127120000_engage_auto_reply.sql`). On by default
  (`engage_settings.auto_reply`), only for comments written after it was
  turned on (`auto_reply_since`). After the quick replies, each new comment is
  claimed once (`mox_checked`) and Mox decides (route `engage.auto`):
  - `reply` is sent only if `finishEngageReply` kept it whole (a figure the
    brand never gave holds it for a person) and within `AUTO_SENDS_PER_HOUR`;
  - `ask` sends nothing: one open `engage_questions` row per fingerprint
    (`questionFingerprint`); the comment waits;
  - `person` (complaints, refunds, anything sensitive) waits with a draft;
    `skip` (spam) is left alone. Never loosen these to send more.
- **The team teaches once.** An answer to a question (Inbox or chat) becomes an
  `engage_knowledge` row, and every comment that waited is read again
  (`retryWaiting`, then `runAutoReply` in `after()`). Any new answer or rule
  retries waiting comments too.
- **Chat teaches the auto-reply.** `inboxBlockFor` (`engage/context.server.ts`)
  gives chat the rules and up to five open questions (fenced as untrusted);
  chat asks the first one once per conversation and saves the person's words
  with `teach_auto_reply` (an answer, a rule, or a `questionId`), which runs
  by itself for editors like memory. Workspace memory also reaches every reply
  (`memoryBlockFor`). Never let chat invent an answer.
- **Quick replies are ManyChat-style rules** (`engage_rules`, pure `rules.ts`):
  the first live rule in the person's order wins (`pickRule`), keywords match
  through the ported OpenReply matcher (`keywords.ts`, MIT, see
  `docs/engage/THIRD_PARTY.md`), and a rule only acts on comments written
  after it went live (`live_since`). A comment a rule matched is left to it.
  Fixed words set to send by themselves go within the cap; a rule set to "Mox
  writes" still waits for a person.
- Each comment is matched once (`rules_checked`, `mox_checked`
  compare-and-set). Everything runs from the **existing** run-schedules hook
  (`runDueEngage`, ~every 3 min per brand with auto-reply on or a live rule,
  not for brands without a plan); no cron job.
- **What Mox knows:** `engage_knowledge` answers and `engage_settings.guidelines`
  are facts and rules replies may use (and the figure check accepts);
  `engage_examples` (a person's sent replies, newest 50) are voice only. They
  reach the prompt only in `reply.server.ts` (`replyContext`), capped.
- Private replies (DM) need `instagram_manage_messages` / `pages_messaging`;
  without them the DM is `skipped` with a note and the public reply still goes.

## MCP server (AI assistants)

Full reference: [docs/mcp.md](docs/mcp.md), decision record
[ADR-0029](docs/adr/0029-mcp-server.md). Flag `FEATURE_FLAG_MCP_ENABLED`
(per workspace: `FEATURE_FLAG_MCP_ENABLED_WS_<id>`), on unless `false`.

- Route `src/app/api/mcp` (Streamable HTTP, stateless); server code in
  `src/server/mcp/`; settings RPC `src/server/fns/mcp.ts`; UI
  `connectors/McpConnector.tsx` under Settings → AI assistants; consent page
  `src/app/oauth/consent`.
- **Sign-in is Supabase's OAuth server.** The token is the person's own
  Supabase JWT, so RLS applies. Never add API keys or a second token type.
- **A tool only calls existing code** through `bridge.server.ts` (`callFn` for
  server functions, `callRoute` for `/api` handlers). Never read or write the
  database or a provider from a tool; never use `supabaseAdmin` for tool data.
- **Assistant tokens work only via `/api/mcp`.** `verifyBearer` refuses a token
  with a `client_id` claim elsewhere; only the bridge may `markMcpRequest`.
- **Every call goes through `runTool`**: flag → input → membership and role →
  the workspace's switch (`mcp_workspace_settings`, off by default; changes
  need `allow_writes`) → rate limit → the tool → `mcp_tool_calls` (append-only).
- **Approval is never skipped:** scheduling and posting check
  `content_items.status === "approved"` in the tool itself.
- Not exposed, on purpose: deleting workspaces, approving or applying website
  fixes, billing, team and role changes, connecting accounts.
- A new tool: add it in `src/server/mcp/tools/`, set `minRole`, `write`,
  `destructive`; read tools are named `list_` / `get_` / `suggest_` (a test
  enforces it); a bare record id must be checked against the verified workspace.
- Live check: `tests/live/mcp.live.ts` (`MCP_LIVE_ACCESS_TOKEN` to run as a person).

## Caption naturalization & image metadata finalization

Two quality passes, both fail open (a failure never blocks saving the
originally generated content) and both off only if explicitly disabled.

- **Captions:** `src/lib/studio/naturalize.ts` (pure heuristic — an
  AI-cliché/robotic-phrasing score, `needsNaturalization`) gates
  `src/lib/studio/naturalize.server.ts` (calls `llmJson` from the
  OpenRouter gateway, route `studio.naturalize`). Wired into `runner.server.ts`'s `executeJob`, right after
  `humanizeOutput` (em-dash cleanup) and before drafts are written. Most
  captions never cross the threshold and ship unrewritten. A rewrite is kept
  only if it demonstrably reduced the cliché score (`isBetterThanOriginal`)
  _and_ preserved every URL/@mention/#hashtag/number from the original
  (`checkPreservation`) — otherwise the original ships untouched. Re-runs
  `finalizeVariant` afterward so a rewrite can never blow past a platform's
  character limit. Scoped to `output.variants[].body` (social captions) only —
  article/script/ad/carousel text is intentionally out of scope for now.
- **Images:** `src/server/assets/image-metadata.server.ts` wraps the vendored
  `vendor/image-metadata-toolkit` (MIT, pinned — see `MELLOX_VENDOR.md` there)
  as a CLI subprocess: strips privacy-sensitive EXIF/GPS/device fields, writes
  XMP ownership/attribution (creator/publisher from the workspace's own
  name+domain), and verifies pixels are unchanged. Wired into
  `persist.server.ts`'s `persistAsset`, between downloading the generated
  image and uploading it to Storage. **Never overrides the toolkit's
  `provenance_policy: "preserve"`** — a file already carrying C2PA/Content
  Credentials is left untouched, never stripped. Requires `python3` (3.10+)
  and `exiftool` (12.70+) on `PATH` (the Dockerfile installs both via apt);
  where either is missing, every call fails open to the original bytes.
  Gated by `isAssetMetadataFinalizeEnabled()` in `feature-flags.ts`
  (`FEATURE_FLAG_ASSET_METADATA_ENABLED`, on by default).
- Neither pass talks to an AI-detection/plagiarism-detection service or
  attempts to defeat one — naturalization is a genuine style rewrite with a
  gateway-backed model, and metadata finalization is legitimate EXIF/XMP
  hygiene with provenance left untouched by design.

## Phone app (Android)

Decision record [ADR-0054](docs/adr/0054-phone-app.md), how to build
[mobile/README.md](mobile/README.md).

- `mobile/` is a Capacitor shell around the live site, so a web deploy updates the
  app. Browser code talks to the phone only through `src/lib/mobile/native.ts`; the
  server knows the app by its user agent (`src/lib/mobile/app-pages.ts`).
- **Updates are automatic** (`mobile/README.md`): an open app refreshes itself after a
  deploy (`src/lib/mobile/live-update.ts`, `MELLOX_BUILD_ID`), never over an open
  window or typed text; a push to `main` that touches `mobile/` is sent to the stores
  by `android.yml` / `ios.yml`. Never number a store version by hand.
- **Both apps show the live site** (`mobile/capacitor.config.json`, a test checks it):
  a feature or design changed on the web is in the apps after the deploy, with no new
  file. Never copy screens into `mobile/`; build once and check it at phone width.
- **Home is the approval gateway** (2026-12-29, owner's call): made posts that wait for
  a person are approved on Home, in one component for web and apps (`ApprovalsRow`,
  `src/components/app/approvals/`; rules `src/lib/approvals/waiting.ts`; free read
  `getWaitingPosts`). Decisions go only through `decideAutopilotAction`. Skip waits five
  seconds for Undo. Anything that changes a post emits `content:changed`, so every
  screen reads again.
- **One codebase, two looks.** Every phone style sits under `html[data-app]` in
  `src/styles/phone-app.css` (Android / iPhone); never fork a screen for the app.
  Browsers narrower than 768px wear it too (2026-12-28, owner's call), wider ones and
  the public website never do. `PRE_HYDRATE` (`src/app/layout.tsx`) switches it, live
  when a window is resized. Only-in-the-app styles go under `html[data-shell]`, only-in-the-app
  behaviour behind `useNativeApp()`.
  It is built like a chat app: `PhoneTopBar`, no tab bar (places live in the menu),
  Studio on the right of Home's bar and as a `phoneOnly` menu row (`StudioDrawer`, a full
  screen; never leave it behind a swipe only),
  a one-line message box whose plus opens `ComposerSheet`, and `PhoneHome` (the one
  phone-only screen). Never put a second row back in the message box.
  A new screen gets the look from the shared parts: `PhoneSheet`, `PhoneRow`,
  `AppModalShell`, `data-window-tools` (a window's own buttons, beside its title), `data-app-list` (flat lists), `data-touch-rows`, `data-chip-row` (filters on one row). Use
  `usePhoneStyle()` only where the parts themselves differ.
- **Connecting anything** goes through `openConnectWindow` / `useConnectWindow`
  (a test enforces it); a window of its own does nothing in the app.
- **The app sells nothing** (store rules): no price, checkout or link to one. Any
  new upgrade prompt checks `useNativeApp()`.
- **Two shells, one contract:** `mobile/android` (built and tested here) and
  `mobile/ios` (written, only compiled by `.github/workflows/ios.yml`).
  `src/lib/mobile/shells.test.ts` keeps their return paths, app id and plugin
  methods the same; `APP_RETURN_PATHS` in `app-pages.ts` is the source. Icons of
  both come from `mobile/icons.mjs`.
- A new folder in `src/app` goes in `APP_SEGMENTS` (a test enforces it). A
  hand-made window that Escape doesn't close marks its close button `data-back`.
- **Delete my account** goes only through `src/server/account/delete.server.ts`:
  plan ended first, then owned brands, then the sign-in. A new foreign key to
  `auth.users` must be `CASCADE` or a nullable `SET NULL` (a DB test enforces it).
- "Report this" (`ReportContent`) goes on any new surface that shows AI output.

## Admin console (Mellox staff)

Plan [docs/admin/ADMIN-PANEL-PLAN.md](docs/admin/ADMIN-PANEL-PLAN.md), decision
record [ADR-0034](docs/adr/0034-admin-console.md). Pages `src/app/admin/(console)/`,
UI `src/components/admin/console/`, API `src/app/api/admin/**`, server
`src/server/admin/`, pure rules `src/lib/admin/`.

- **Every admin route is `defineAdminRoute`** with exactly one `permission`
  (`src/lib/admin/permissions.ts`). A non-admin gets 404; a refusal is audited.
  `write` and `danger` pick the rate-limit tier; `danger` or `stepUp` also needs
  a TOTP code from the last ten minutes, and every route wants one from the last
  12 hours (`ADMIN_SESSION_SECONDS`). A test enforces this for every route file.
- **The browser asks for the code in one place:** `adminApi` sees
  `reauth_required`, opens the shell's dialog (`step-up.ts`) and sends the
  change once more. Never put an `MfaPanel` in a screen.
- **The browser never decides.** The rail hides what a role can't open, the
  server checks the permission on every request. Fields that hold personal data
  are masked server-side unless the admin has `users.pii.read`.
- **Changes live in database functions** (`admin_*`, service role only) that
  write the audit row in the same transaction. Don't write `admin_*` tables or
  `auth.users` from TypeScript; add a function to a new migration.
- **`admin_audit_log` and `admin_user_notes` are append-only**, even for the
  service role. Nothing edits or deletes them.
- **Only `db.server.ts` imports the service client** under `src/server/admin`.
  Never select a credential column (a test greps for it).
- **Access:** `admin_users` rows, plus `BILLING_ADMIN_USER_IDS` as super admin
  (the way back in). Nobody edits their own access; the last active super admin
  can't be removed. `ADMIN_REQUIRE_MFA` (default on in production).
- **Entitlement overrides** (`entitlement_overrides`, pure rules in
  `src/lib/billing/overrides.ts`, loader `src/server/billing/overrides.server.ts`):
  staff allow/deny a sold feature or set a numeric limit for an account or one
  workspace, with a reason and an optional end. They are applied in exactly one
  place, right after the plan is resolved in `getEntitlements`; read the result
  from there, never re-derive a plan's rules (`planAllows` is for upgrade copy).
  The catalog stays the baseline: no rows, flag off (`FEATURE_FLAG_ENTITLEMENT_OVERRIDES_ENABLED`)
  or a failed read means exactly the plan. **Brands and seats can't be overridden**
  (lowering them freezes brands on the next capacity reconcile). An override ends
  by itself (it is judged when read; no cron). Admin reads of entitlements must
  pass `skipCapacityReconcile`.
- **The billing desk is an ordinary console page** (`/admin/billing`,
  `BillingAdmin.tsx`, `billing-desk.server.ts`): `billing.read` to look,
  `billing.manage` plus a fresh code to change, `revenue.read` for Stripe
  figures. It shows and takes credits; the ledger stores units (`UNITS_PER_CREDIT`).
- **Navigation is data** (`src/lib/admin/nav.ts`): seven sections in the rail,
  each with at most five tabs. A new page is a tab there, with a one-line hint;
  its title matches the tab's label and it uses `AdminPage`. Ctrl K
  (`AdminSearch`) finds pages, people and workspaces.
- Home, People, Live activity, Errors and Revenue read one free pulse
  (`/api/admin/pulse`, pure rules `src/lib/admin/pulse.ts`) built from stored
  rows: plan per person, credits left, active time (estimated from action times,
  labelled so), what they did and their errors. Balances (OpenRouter, KIE, Stripe)
  are read live only on open or "Fetch latest" (`/api/admin/balances`).
- **Growth and a person's activity** (`/admin/analytics`, a customer's page) come
  from `admin_growth` and `admin_user_activity` (migration
  `20261222130000_admin_growth.sql`), names in `src/lib/admin/growth.ts`: counts
  of stored rows against the period before, first steps, setup, what workspaces
  do after onboarding, retention. "Active" is an AI call or a piece a person
  started, never a page view; Autopilot's own work doesn't count as a person.
  A person's own titles need `users.pii.read`.
- **A list leaves the console only through `ExportPanel`** and a server route
  with `data.export` (reason, fresh code, audit row, masked emails). Never build
  a file in the browser from loaded rows.
- `/admin-lab` (development only, never served in production) renders the real
  screens in the real shell with sample data from `AdminLab.fixtures.ts`, typed
  against `src/lib/admin/types.ts`; `?s=<section>&role=<role>` shows any role. Use it
  for visual checks (no sign-in needed); add sample data there when you add a screen.
- DB checks: `tests/db/admin-foundation.test.ts`,
  `tests/db/admin-entitlement-overrides.test.ts`, `tests/db/admin-growth.test.ts`.

## Mellox Lean (cost)

- **Background work spends only as the plan sells it** (`src/lib/background/gate.ts`,
  pure; account facts `src/server/background/account.server.ts`):
  - Market Brain runs weekly;
  - competitor sweeps are spaced by `competitorSweepsPerWeek`;
  - community refresh is weekly, on Growth and up.
  - Frozen, paused, not-in-plan and 14-day-inactive workspaces get nothing and
    are checked again in a week. A cron job's own calls never count as activity.
  - A scan tracks at most `limits.competitors` (6 at most); the rest stay
    suggestions.
  - Opportunity scans need a running Autopilot program.
  - Scheduled jobs are charged through `runMetered`.
- **Nothing paid on load:**
  - no silent Brand DNA scan;
  - no idea prefetch on hover or idle; the Studio rail only shows ideas
    already made (`cachedOnly`, a free cache read) and asks the model on a
    "Show ideas" click, never again after a save;
  - clarify only for a bare request (`shouldAskClarify`);
  - the agents tick makes no model call unless asked (`explain: true`).
- **Cost per piece is measured, not guessed** ([docs/ai-cost/cost-optimization-2026-11.md](docs/ai-cost/cost-optimization-2026-11.md)):
  provider calls inside a Studio job or UGC render are metered against it
  (`withWorkflow`, `src/server/request-context.ts`; `setStage` sets the stage),
  with prompt-cache and reasoning tokens (`usageTokens`). A new long-running
  workflow wraps its work in `withWorkflow`. Report: `admin_cost_per_output`
  (`GET /api/admin/usage/cost`), failures counted into each accepted piece.
  One post counts once. It was used if it was sent or a person copied or
  downloaded it (`content_uses`, `POST /api/content/uses`). Newest models:
  [docs/ai-cost/model-review-2026-12-27.md](docs/ai-cost/model-review-2026-12-27.md).
- **A video create with an unknown outcome is never resubmitted blindly.**
  The KIE callback URL names the render (signed, `signRenderRef`); the engine
  waits `UNKNOWN_SUBMIT_GRACE_MS` for the callback to `adopt` the task before
  paying for another. Definite refusals keep the quick retry.
- **Local AI sidecar** ([docs/local-ai.md](docs/local-ai.md), `services/local-ai/`,
  client `src/server/local-ai/client.server.ts`, flag
  `FEATURE_FLAG_LOCAL_AI_ENABLED` + `LOCAL_AI_URL`):
  - open-source models at $0, metered as provider `local`;
  - every call fails open to the paid path;
  - product cut-outs try BiRefNet-lite before the image model, and
    `judgeCutout` still decides;
  - licences in `services/local-ai/LICENSES.md`; never rembg's default model.

## Verifying work

Unit tests, typecheck and build are necessary but not sufficient. When
background work "isn't working", read `cron_heartbeats` first: every job is a
pg_cron row that calls `public.call_app_hook(path)`; a job that is missing or
has a URL written into its command is the fault, not the feature. Before
calling a feature done: apply new migrations to the real database
(`supabase migration list --db-url "$SUPABASE_DB_URL"`, dry-run then push),
exercise the real path (`npm run test:live`, e.g. `tests/live/geo-scan.live.ts`),
and check the routes on a dev server (the `verify` launch config runs a second
server on 8081 with `NEXT_DIST_DIR=.next-verify`). Say plainly what could not
be verified (e.g. flows that need a real user login).

```bash
npm run dev            # :8080
npm run typecheck && npm run lint && npm test && npm run build
npm run db:verify
npm run test:live      # real Supabase / providers, opt-in
```
