# ADR-0047: The Creative Director, a recipe library, words drawn by code, honest checks

Status: accepted (2026-11-12). Builds on ADR-0035 (products), ADR-0036 (own
photos), ADR-0040 (product hero), ADR-0041 (video kinds), ADR-0045 (MotionMox).

## Context

Studio already had the parts of a good ad studio: art-direction layouts, ad
formats, product hero posters, photo design, video kinds with a storyboard,
and a video check. An audit showed the quality ceiling came from wiring gaps
and missing structure, not missing features:

- the ad layouts that need a product could never be picked;
- the layout a post was staged on never reached `meta.art_direction`, so
  repeats weren't stopped;
- prompts were cut at the provider's 10,000 characters from the end, which is
  where the revision and repair notes were;
- there was no single creative decision: generic palette, composition and
  mood seeds drove the picture;
- exact words on a single picture were drawn by the image model;
- the picture reviewer passed when unsure and never read the words back;
- every video model got the same clip prose, a shot was free text, and a
  failed video check after the redo was delivered with a warning.

## Decision

- **One master flag**, `FEATURE_FLAG_CREATIVE_DIRECTOR_ENABLED` (with
  `_WS_<id>`), on unless `false`. Off is exactly the old path; the free eval
  compares the two. `FEATURE_FLAG_CODE_TYPOGRAPHY_ENABLED` turns off only the
  words drawn by code.
- **Categories and recipes are data** (`src/lib/studio/creative/`):
  `categories.ts` (premium product, luxury, shop image, cinematic campaign,
  launch, offer, scroll-stopper, editorial lifestyle, in hand, comparison,
  minimalist, typographic, seasonal) and `recipes.ts` (light, camera, set,
  grade, video move). Ids are stored: add, never rename. `LIBRARY_VERSION`
  and `PROMPT_VERSIONS` (`versions.ts`) are written with every piece.
- **The director decides, in code** (`director.ts`, `directCreative`). From
  the brief, the deliverable, the ad objective, the product
  (`understandProduct`), brand mood words and the brand's recent pieces it
  picks a category and three directions that differ on at least three axes,
  never the brand's last two. A person's category or direction always wins
  if it fits; the server checks it again (`parseDirection`). No model call.
  The prompts get a short direction block instead of the generic seeds, and
  `output.creative` keeps the decision for edits and versions.
- **Prompts are assembled by priority** (`assemble.ts`): must-keep sections
  (task, exact words, product identity, repair and revision notes) lead, and
  only low-priority brand text is trimmed to fit 9,500 characters.
- **Words drawn by code on single pictures** (`type-layouts.ts`,
  `src/server/studio/creative/type-compose.server.tsx`). When the plan's text
  mode is `code` (offers, prices, buttons, comparisons), the image model is
  asked for no lettering and the negative space a layout names, and code draws
  the headline, support, button and badge with next/og at 4.5:1 contrast inside
  the safe area. No layout that fits means the model draws them, as before.
  Editing the words redraws without a model call.
- **A real picture review** (`verdict.ts`): a rubric per axis and the words the
  reviewer reads back. A missing or misspelt required word, or a low score,
  asks for one repair; then the piece is delivered with plain notes. A product
  cut-out is compared with its photo once; a mismatch uses the original photo.
- **Video:** shots carry optional size, lens, one move, speed and light, and a
  clip a transition (old storyboards still parse); clip prompts are fitted to
  the verified input cut of each model family (`families.ts`) with room for
  the redo note; new kinds `product-reveal`, `turntable` and `launch-teaser`;
  the check reads one contact sheet of eight frames per clip. **A video that
  fails its check after the one redo fails and is not charged** (CLAUDE.md's
  rule; the old "deliver with a warning" path is gone).
- **Studio:** a Direction tab in the composer's side panel (Auto or a kind of
  creative, three directions, free), "Product shoot" and "Product commercial"
  under Create → Ads, and the direction used in the review's checks.
- **Eval:** 24 synthetic cases (`evals/creative/cases.json`). The free checks
  run in `npm test`; `scripts/creative-eval-report.mjs` writes a report. The
  paid render-and-score comparison is `tests/live/creative-eval.live.ts`
  behind `CREATIVE_LIVE_AI=yes` with a $15 cap.

## Not done (on purpose or not yet)

- No model was trained or fine-tuned. The director is code choosing from data.
- The MotionMox brand finish on AI videos (logo, supers, captions, end card)
  was not built: it could not be checked without paid renders, and a broken
  finish would lose a paid video. Its flag was removed.
- `packshot-composite` (empty set by the model, real product placed by code),
  the `in-hand` hero staging and category-based image model routing are not
  built.
- The palette colour-distance signal in the review is not built.
- Product photos as references for chained clips 2+ is decided by the
  existing KIE input builder, which this work did not change.
- Nothing here was run against paid models; see the live eval.

## Consequences

- A new kind of creative is a category entry and recipe ids, never a prompt
  edit in one builder.
- With the flag off nothing new runs, so any regression can be rolled back per
  workspace.
- The review and the video check cost the same calls as before (one repair at
  most, one judge call per clip).
