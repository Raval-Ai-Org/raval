# Creative Director

Decision record: [ADR-0047](../adr/0047-creative-director.md). Flag
`FEATURE_FLAG_CREATIVE_DIRECTOR_ENABLED` (with `_WS_<id>`), on unless `false`.

## Where things are

| Part                            | File                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------- |
| Kinds of creative               | `src/lib/studio/creative/categories.ts`                                           |
| Light, camera, set, grade, move | `src/lib/studio/creative/recipes.ts`                                              |
| What the product is             | `src/lib/studio/creative/product.ts` (`understandProduct`)                        |
| The decision                    | `src/lib/studio/creative/director.ts` (`directCreative`)                          |
| Prompt sections by priority     | `src/lib/studio/creative/assemble.ts`                                             |
| Words drawn by code             | `creative/type-layouts.ts`, `src/server/studio/creative/type-compose.server.tsx`  |
| Review verdict                  | `src/lib/studio/creative/verdict.ts`                                              |
| Video families and grammar      | `src/lib/studio/video/families.ts`, `storyboard.ts`                               |
| Composer Direction tab          | `src/lib/studio/creative/composer.ts`, `src/components/studio/DirectionPanel.tsx` |
| Free eval                       | `src/lib/studio/creative/eval.ts`, `evals/creative/cases.json`                    |
| Paid eval (not run by CI)       | `tests/live/creative-eval.live.ts`                                                |

## How a piece is directed

1. The runner decides the surface (`creativeSurface`: post, ad, hero or
   video). Carousels, Stories with pictures, articles, own clips and photos
   kept as they are have no direction.
2. `directCreative` picks a category: the person's pick if it fits, else the
   deliverable, the brief's words, the ad objective, the brand's mood, then a
   rotated default that avoids the brand's last two.
3. It builds three directions from the category's recipes, at least three
   axes apart, the brand's mood first and its last two directions last. A
   person's direction (from the Direction tab) is used as given.
4. The prompts get `directionLines` (pictures) or `directionBrief` (writers
   and storyboards). The decision is saved as `output.creative` and
   `meta.creative`, with `LIBRARY_VERSION` and `PROMPT_VERSIONS`.
5. Text mode `code` means the picture is made without letters and
   `composeTypeLayout` draws the words; `art` means the model draws them and
   the review reads them back.

## Changing it

- Add a category or recipe; never rename an id (they are stored).
- A rule a category needs goes in its entry, not in one prompt.
- Bump `LIBRARY_VERSION` when recipes change enough that old and new pieces
  aren't comparable, and a builder's `PROMPT_VERSIONS` entry when its prompt
  changes.
- Run `node scripts/creative-eval-report.mjs` for the free old-against-new
  report; the paid comparison is opt-in:
  `CREATIVE_LIVE_AI=yes npx vitest run --config vitest.live.config.ts tests/live/creative-eval.live.ts`.

No model is trained or fine-tuned: this is code choosing from data.
