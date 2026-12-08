# Recipes

Copy these, then check the named file for the current version: the code wins if they differ.

## Contents
1. Page shell
2. Sky hero
3. Section heading and badge
4. Cards
5. Buttons
6. Blending and edges
7. Joined tab (heading or toggle on top of a card)
8. Motion
9. Ready-made pieces and pictures

## 1. Page shell
From `src/app/about/page.tsx`:

```tsx
<div className="px relative flex min-h-screen flex-col overflow-x-clip">
  <PricingReveal />
  <header className="relative z-50"><GlassFilter /><Navbar /></header>
  <main>{/* sections */}</main>
  <Footer />
</div>
```

Import `@/components/pricing/pricing.css` and `pricing-zen.css`. `PricingReveal` fades in `[data-reveal]` elements inside `.px` by adding `is-in`. Never change `className` from React state on a `data-reveal` element: it wipes `is-in` and the element vanishes.

## 2. Sky hero

```tsx
<section className="pz-sky" aria-labelledby="x-title">
  <div className="pz-clouds" aria-hidden="true" />
  <div className="pz-head">
    <p className="pz-pill">Section name</p>
    <h1 id="x-title">Short, big headline</h1>
    <p className="pz-lede">One plain sentence.</p>
  </div>
</section>
```

The sky ends in pure white, so the next section should be white. The hero, with its picture if any, should fit about one screen; a tall stretch of empty sky was rejected.

For a picture or video under the title (About does this): full width, no frame, radius or shadow; fade its top into the sky with a mask and its foot to white with an overlay that passes through a pale tint of the picture's own colour (see `.pz-about-video`). A mask straight from dark green to white turns grey. Stop the picture a few px short of the section's end, or a hairline shows at fractional pixel heights.

## 3. Section heading and badge

`ZenHead` (`src/components/pricing/ZenHead.tsx`) gives badge, title and lede:

```tsx
<ZenHead icon={<Target size={15} />} label="Mission" title="..." blurb="..." />
```

The badge skin lives at the end of `src/app/globals.css` as `:root:root:root :is(.wi-pill, ..., .pz-sec-pill, ...)`. Use `pz-sec-pill` or `pz-pill`. If a new class is truly needed, add it to **every** copy of that selector list (base, `::before`, `::after`, `svg`, reduced motion). Badge icons are small, thin-lined lucide icons in deep green.

## 4. Cards

```css
.xx-card {
  padding: clamp(24px, 2.4vw, 34px);
  border-radius: 32px;           /* 32 to 48; inner panels about 7px smaller */
  background: #fff;
  box-shadow: 0 0 0 1px rgb(13 17 20 / 0.05), 0 40px 70px -44px rgb(13 17 20 / 0.35);
}
```

No decorative gradients on plain cards and no white outlines around frames. Leave room below a card for its shadow (at least 60px, or no `overflow: hidden` on the parent), or the shadow ends in a visible line.

Icons: not bare generic icons. Use a glossy coloured dial or disc (see `.ab-knob` in `pricing-zen.css` and `StatsRow.tsx`), a brain logo, a real platform logo from `public/logos` or `public/llms`, or a drawn illustration. Show real tools as logos, not names in text.

## 5. Buttons

- Glossy green glass: the shared skin in `globals.css` (`:is(.hero-cta, .px-cta, ...)`). Reuse `px-cta`; `px-cta px-cta-lime` is the primary in older code.
- With the arrow circle that leaves one side and returns from the other: the narrower lists (`.ft-go, .ft-mail, .fq-cta, .tm-cta, .tr-cta`, plus `.fc-btn`). A new class must join those lists **and** `BUTTONS` in `ButtonMotion.tsx`.
- Secondary: white pill with a thin ring. Where several plans or choices sit side by side, only the recommended one is emphasised.

## 6. Blending and edges

- Colour change between sections: a gradient 300 to 450px tall inside the section, ending on exactly the neighbour's colour.
- Picture ending in white: `mask-image: linear-gradient(180deg, #000 52%, transparent 99%)`.
- Two copies of a picture meeting (mirrored hills): fade each inner end as well, with `mask-composite: intersect` (see `.pz-hill`).
- Picture rising into text above: tint the section's background towards the picture's sky colour long before the picture starts (see `#compare-plans::before`).
- Pinned header over a changing background: paint it with the colour behind it at each scroll position (see `pricing/SkyHeader.tsx`), opaque so rows hide under it, with a short fade below. Square corners, no blur, shadow or line.

## 7. Joined tab

A heading or toggle sitting on a card, joined by two inward curves (`.fc-tab` in `founders.css`, `.pz-tab` in `pricing-zen.css`):

- Tab and card are the same tone: no overlap if translucent, no separate `backdrop-filter`, no inner outline that stops where the curve starts.
- If the card has a 1px border, draw the curves as inline SVG so the line lands exactly on both edges.
- Below about 620px there is no room: stretch the tab to full width, hide the curves and square the card's top corners.

## 8. Motion

- **Reveal:** `data-reveal`, with `transitionDelay` steps of 80 to 90ms across siblings.
- **Counting numbers** (`StatsRow.tsx`): count up scrolling down, down scrolling up, follow the cursor on hover. A dial beside a number fills with it and is complete at the full value. Hover turns the number dark green; the cell's background does not change.
- **Pinned scroll story** (`FourBrains.tsx`): tall track, sticky 100svh child, one step per item. Picture and text move as one pair, hold briefly, leave through the top together. Glide towards the scroll position rather than snapping.
- **One-shot scroll moments** (`AudienceToggle.tsx`): a toggle flips once, tied to scroll, never on a timer loop.
- **Looping video** (`about/LoopVideo.tsx`): crossfade the end into the start over about 3.6s, eased. Never use the bare `loop` attribute for a visible clip.
- **Ambient:** clouds drift and cursors wander slowly. Slow enough not to be noticed as an effect.

Smooth scrolling is Lenis. In the browser pane, jump with `window.scrollTo({top, behavior: 'instant'})`, repeat it after a wait, and expect background tabs to run few animation frames.

## 9. Ready-made pieces and pictures

Components worth reusing: `Clients` (logo strip), `GlobalMap`, `Testimonials` (`meadow` prop for the path picture), `FaqSplit`, `FloatCursors` (pass `DULL` colours), `ProductScreens` and `BrainScreens` (app screens), `Founders`, `MissionVision`.

Pictures in `public/Home/`: `brains-hills.webp`, `agency-hills.webp`, `dandelions.webp` (transparent hill, 897x355), `footer-meadow.webp`, `testi-meadow.jpg`, `path-meadow.webp`, `about-meadow.mp4`. Image tools here are Node with `sharp`; there is no Python or ffmpeg. When the owner supplies a picture, use that one, cut its background if they ask, and keep it sharp.
