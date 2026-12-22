# City and region pages (`/locations`)

60 pages, one per city, state or area, plus the list at `/locations`. They sit beside the business-type pages
(`/solutions/<type>`) and the country pages (`/markets/<country>`), and are linked from the footer, not the main menu.

## The one rule

**Every page must be useful to someone in that place.** Google removes sets of pages that only swap the city name
("doorway pages" and "scaled content abuse" in its
[spam policies](https://developers.google.com/search/docs/essentials/spam-policies)), and it can take the rest of the
site down with them. So the areas, the local calendar, the ideas and the questions are written by hand for each place.

## Where things are

| What                                       | Where                                              |
| ------------------------------------------ | -------------------------------------------------- |
| The words for each place                   | `src/marketing/data/locations/<region>.ts`         |
| Shape of a place                           | `src/marketing/data/locations/types.ts`            |
| Shared lines (title, answer, FAQ, helpers) | `src/marketing/lib/locations.ts`                   |
| Pages and share images                     | `src/app/(marketing)/locations/`                   |
| Styles (`lo-*`)                            | `src/marketing/components/solutions/solutions.css` |
| The checks                                 | `tests/unit/marketing-locations.test.ts`           |

The sitemap, `llms.txt`, structured data, the country page's "Local guides" and the business page's "Local ideas"
pick up a new place by themselves.

## Adding a place

1. Add it to the right region file. Its country needs a page in `src/marketing/lib/markets.ts` first.
2. Write it from what you know or can source about that place. If you would write the same sentence for the next
   city, leave it out. If you can't fill it honestly, don't add the page.
3. A moving holiday (Ramadan, Lunar New Year, Easter) uses month `0`, never a fixed month.
4. A local advertising rule needs a link to its source.
5. Set `PLACES_UPDATED` to the day of the change.
6. Run `npx vitest run tests/unit/marketing-locations.test.ts`. After a CSS change, also run
   `node scripts/build-night-pages.mjs`.

## Never

- Say or suggest Mellox has an office in the place.
- Promise a ranking, reach or sales.
- Show the example searches (`asks`) as measured search data.
- Invent local customers, reviews or figures.

## After a deploy

Follow steps 1 to 5 in [seo-geo-checklist.md](seo-geo-checklist.md).
