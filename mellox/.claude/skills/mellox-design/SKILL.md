---
name: mellox-design
description: The Mellox site's design system and the owner's taste, learned over the home, pricing and About redesigns. Use this skill for ANY visual or UI work in this repo, whether redesigning or touching up a page (features, use cases, blog, contact, demo, docs, compare, security, changelog, integrations, FAQ, legal, 404), adding a section, card, badge, button, animation or image, or when the user sends a screenshot and says something like "fix this", "make it perfect", "blend this", "like the home page" or "in the Mellox way", even if they never mention design or this skill.
---

# Mellox design

The goal on every page: it should look like it was made by the same hand as the home page. Calm, bright, spacious, with real pictures of meadows and sky, soft white cards, and motion that follows the visitor's scroll. Nothing looks boxed in, cut off, dull or generic.

Home (`src/app/page.tsx`), pricing and About are the reference pages. Copy from them before inventing. Every other page uses the shared inner-page style (see "Inner pages").

Read alongside this file:
- `references/recipes.md`: copyable markup and CSS for the page shell, hero, headings, cards, badges, buttons, blends and motion.
- `references/owner-taste.md`: how to read the owner's requests, and every correction they have made. Read it before starting a redesign.

This is Next.js with breaking changes: follow `AGENTS.md` before writing Next-specific code.

## The ten rules

1. **Light site.** There is no dark mode and no theme toggle. The one dark stretch is the home page's scroll story (`night.css`), which turns light again by itself.
2. **Sections flow into each other.** No hard edge, no band of a slightly different colour, no clipped shadow, no hairline. Default to white. Where a picture or tint meets white, fade it over a generous distance.
3. **Nothing is cut off.** Flowers, hills, illustrations, app screens and shadows are fully visible at 1440 and 1900 px wide. A strip holding a picture must be at least as tall as the picture renders.
4. **Use wide screens.** Large empty gutters read as unfinished. Containers run 1180 to 1680 px and type grows with the viewport.
5. **Balanced.** Paired things (two founders, two columns, four stats) get the same width, the same type size, the same elements in the same order, with rows lined up.
6. **Words stay few and true.** Do not add content that was not asked for. Never invent stats, awards, quotes, features or links; ask. Mellox offers a **demo**, not a free plan: never write "Start for free", "free trial" or "No credit card needed".
7. **One badge, one button.** Every section badge is the same white glossy pill. Main buttons are the glossy green glass ones. Do not create a new variant.
8. **Colour is bright.** Washed-out or grey-looking sections get rejected. Ink is near-black, Mellox green leads, and accents are saturated.
9. **Motion follows the scroll and is gentle.** Things enter together and leave together, pause briefly, run back when scrolling up, and never loop with a visible jump.
10. **Cursors mean something.** The visitor's cursor is Mellox green. Every other cursor, including Mox's, is dull grey. No cursor inside an animation unless asked.

## Palette and type

| Use | Value |
| --- | --- |
| Ink | `#0d1114` |
| Muted text | `rgb(13 17 20 / 0.6)` to `0.66` |
| Page / section | `#fff`; soft grey `#eff1f3` only on the home page where it already blends |
| Deep Mellox green (text, hover, icons) | `#14532d` |
| Visitor green | `#16a34a` |
| Lime | `#cbe960` |
| Brain accents | violet `#b489d1`, blue `#0756e7`, orange `#fe7032`, green `#22c55e` |
| Other people's cursors | `#8a929b` |

Body and headings use Google Sans Flex (the default). Michroma (`--font-michroma`) is only for the "Mellox AI" wordmark, set level with the logo mark.

- Section title: `clamp(2rem, 4.4vw, 3.5rem)`, weight 600, line-height 1.06, letter-spacing -0.035em, `text-wrap: balance`.
- Lede: `clamp(15px, 1.4vw, 18px)`, line-height 1.55, muted, about 30rem wide.
- When unsure about size, go slightly bigger.

## Page rhythm

Navbar, sky or picture hero (badge, big title, one line), then alternating sections that each have one clear visual idea, then the shared `Footer`. The footer already ends with a "Ready to put your marketing on autopilot?" call to action, so a page needs no second banner above it.

Plain text lists feel "empty" to the owner. Give each section something to look at: a product screen on a landscape, a bento of illustrated cards, big counting numbers with dials, a photo card that alternates sides, a pinned scroll story. Match the visual to the content and do not repeat the same one twice on a page.

## Inner pages

All pages other than home, pricing and About share one style. Use it for any new page:

- Wrapper: `<div className="px mx ...">`. The `mx` class turns on the restyle; never add it to home, pricing or About.
- Top: `PageHero` (`src/components/page/PageHero.tsx`): navbar, sky, glossy badge, title, one line, optional buttons or chips, and a `scene` landscape from `public/Home` that fades into white. Legal pages pass no scene.
- Sections: `ZenHead`, or `<p className="mx-label"><span className="pz-sec-pill">Label</span></p>`. Cards, icon discs, inputs and the lifted product screen (`mx-lifted`) are styled in `src/components/page/page.css`, scoped `:root .mx`.
- Keep copy, links, metadata, JSON-LD and data in `src/lib/` when restyling. Leave legal wording exactly as it is.
- Do not add `CtaBand` where it only repeats the footer's call to action.
- Footer styles are `footer.ft`. Feature pages also use a `.ft` class, so never write a bare `.ft` rule for the footer.

## Before saying it is done

- `npx tsc --noEmit` passes.
- Look at it in the browser pane at 1440x900, then about 1900 wide, then phone width. Measure with JavaScript when a screenshot cannot settle it (equal widths, no horizontal overflow, nothing clipped).
- Scroll through every join between sections, hover everything that reacts, and click toggles.
- Zoom into curves, corners and edges. The owner circles 1px problems.
- Touch devices and reduced motion get a static, fully readable version (`STATIC_MOTION_QUERY` in `src/lib/motion.ts`).
- The preview runs slowly and screenshots can be stale, so say plainly when motion could not be judged by eye.
- Do not commit unless asked.
