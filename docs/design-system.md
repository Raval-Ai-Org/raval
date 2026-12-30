# Mellox design system

**Mellox 2.0** ([ADR-0044](adr/0044-mellox-2-mox.md)) puts the app in a white
window on Mox's gradient, with Mox, the mascot, as the guide everywhere. Light
is the default theme. The section "Mellox 2.0: frame, Mox and motion" below
wins where it disagrees with an older rule.

One look for the whole app, in the Pinterest language: the content is the
interface, pictures sit at their true shape in rounded pins, every control is a
pill, and there is very little text. It keeps Mellox's own brand: **Ultra Moss lime is the only accent colour, in both themes**, and icons
come from the bespoke set in `@/components/icons`.

The public landing page (`src/app/page.tsx`) is not part of this system and
must not change when the app's styling does (see "Scope" below).

## Principles

1. **One question per screen.** A surface with several sections uses a rail;
   each page answers one thing and has one heading.
2. **Show, don't explain.** Numbers, rings, logos and status dots instead of
   paragraphs. Copy is plain and short (see `plain-user-facing-copy`).
3. **One primary action per screen.** Gradient pill. Everything else is a quiet
   outlined pill or an icon button.
4. **Soft, not boxed.** Tiles have a hairline and a faint fill; no heavy
   borders and no shadows at rest. A tile that opens something lifts 1px on
   hover; windows carry the only standing depth. Several short items are one
   panel with hairlines between the rows, not a grid of boxes.
5. **Pictures first.** Anything visual is a pin in a masonry wall, never a
   cropped thumbnail in a fixed grid.
6. **Alive, not busy.** Pages fade up once; windows ease open; Mox blinks.
   Nothing tilts, pulses, drifts or loops for decoration. Reduced motion
   turns all of it off.
7. **No generic cards.** Never a pastel icon square over a title and a line.
   See "Cards" below.

## Size and words (2026-12-28)

- **Sizes are one file.** `src/styles/type-scale.css` says how big each `text-[Npx]`
  role is drawn on a computer. Change it there, never screen by screen. Phones and
  the admin console keep their own sizes.
- **A picture, a title, a button.** No line under a title that only explains what the
  screen is, no hint that repeats its label. Keep what a person needs to decide or be
  safe: prices, states, errors, limits, consent and "nothing goes out until you approve".
- An explanation worth keeping for screen readers goes in `sr-only` or `srDescription`;
  a detail a person may want on hover goes in `title`.
- A choice is a picture card (`Gallery`, `CampaignArt size="cover"`, `UpcomingCards pins`).
  Nothing made yet: the words are the card, never a big grey box.

## Tokens (`src/styles.css`, "Mellox surface system")

| Token                                 | Use                                                   |
| ------------------------------------- | ----------------------------------------------------- |
| `--ds-radius-window` 22px             | popup windows                                         |
| `--ds-radius-tile` 16px               | tiles and cards                                       |
| `--ds-radius-well` 12px               | soft fills                                            |
| `--ds-tile-bg` / `--ds-tile-border`   | tile surface, per theme                               |
| `--ds-well-bg` / `--ds-well-bg-hover` | segmented controls, quiet rows, fields                |
| `--ds-window-shadow`                  | the only elevation in the system                      |
| `--ds-glow`                           | the lime halo                                         |
| `--ds-ease`                           | `cubic-bezier(0.22, 1, 0.36, 1)` for every transition |
| `--ds-dur-enter` / `-exit` / `-hover` | 240ms / 150ms / 200ms                                 |

## Utilities

| Class           | What it is                                   |
| --------------- | -------------------------------------------- |
| `ds-window`     | a popup window (radius, hairline, depth)     |
| `ds-glow`       | the Mellox lime halo behind a window or hero |
| `ds-tile`       | the basic content surface                    |
| `ds-tile-hover` | a tile that opens something                  |
| `ds-well`       | soft inset fill                              |
| `ds-page-title` | the one heading on a page (20px semibold)    |
| `ds-label`      | short sentence-case heading above a group    |
| `ds-enter`      | how a page arrives                           |
| `ds-rise`       | cards arriving in turn (set `--i`, max 8)    |
| `ds-card-hover` | a Holo card that opens something             |
| `ds-scrim`      | the backdrop behind a hand-made pop-up       |
| `ds-pop`        | a floating window; on an icon, a small tick  |
| `ds-sheet-r`    | a panel from the right edge                  |

## Cards

A card earns its box by showing something real. Pick one of these:

- **Poster:** a whole, upright picture with the name under it (Home's Create
  row, Library, Projects).
- **Picture card:** the picture runs to the card's edge, the words sit beside
  or under it (Create window, Autopilot goals). `FormatArt`
  (`src/components/studio/FormatArt.tsx`) draws every kind of post this way:
  a shipped sample plus one sign (play mark, slide dots, Story bars, button).
- **Panel of rows:** one tile, hairlines between rows, the state in plain
  words on each row (Autopilot's approval step, Home's brain panel).
- **The Brain wheel** (`BrainRing`): the one round chart, 344px at most, four
  quarters in the brains' own colours, a thin score line, Mox in the middle.
  Keep it (owner's call, 2026-12-22): soft settle on hover, no bounce.
- **Ruled sheet:** many small numbers in one box with hairlines (`KpiSheet` in
  Analytics), never a wall of separate boxes.
- **App row:** the real logo, the name, and Connected / Reconnect / Connect
  (Social accounts, Connectors).

Never: tilted, fanned or overlapping pictures; drawn stand-in art where a real
picture fits; a faint colour behind an icon; coloured borders to show state.
With no picture yet, show one plain icon and one line, not a mock-up. A preview
of a look shows a real example post, whole, plus the brand's own name, fonts and
colours (`PostLookPreview`), never shapes standing in for a post. It answers to
the pointer: a style being looked at shows at once, marked "Trying".

## Motion

- Enter 180–280ms, leave 120–180ms. Move only `transform` and `opacity`,
  4–12px, scale from 0.96–0.98. No `transition-all` on anything large.
- Dialogs, sheets, menus, selects, tooltips, tabs, `AppModalShell` and
  `SurfaceLayout` already animate. Add nothing on top.
- Never put a global `animation` on `[role="dialog"]` or `[data-state]`.
- Entrances use `animation-fill-mode: backwards`: a held transform breaks
  hover lift.
- A CSS variable in a Tailwind class is `duration-(--x)`, not `duration-[--x]`
  (the latter compiles to nothing).
- Reduced motion is handled globally, and for framer-motion by `MotionConfig`
  in `AppProviders`.

- **Making something** (`src/components/studio/making/`): the piece's own shape
  under a bent light crossing a field of tiny dots (30 fps, one shared WebGL
  context, off screen and background tabs draw nothing, reduced motion holds one
  frame, no WebGL falls back to `studio-develop`). Ready: the light sweeps the
  dots away over 1.1 s. `MakingMark` (three dots) sits beside one line of words.

## Pinterest language

| Pinterest trait                 | Mellox rule                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| The content is the interface    | Light theme is a white canvas with neutral greys (in-app only); dark stays black               |
| Pins at their true shape        | `Masonry` + `PinCard`, 16px radius, `object-contain`, 12px gutters, columns by container width |
| Hover reveals actions           | White round `PinButton`s on a bottom gradient; always visible on touch                         |
| Boards                          | `BoardCover` (one large + two small pictures), a 13px title and one 11px meta line             |
| Everything is a pill            | Buttons, fields, selects, tabs, chips and nav rows are round; menus are `rounded-2xl`          |
| Search and chips above the wall | `SearchPill`, `PillTabs`, `PILL_SELECT`, `Chip` / `ChipRow` (scrolls sideways)                 |
| Very little text                | One title per screen, labels of one to three words, no subtitles or description paragraphs     |

Type scale: 11px meta (the smallest text anywhere) · 12px controls · 13px card
titles · 15px window title · 20px page title.

### The pin kit (`src/components/app/pins/`)

- `Masonry` places items in the shortest column (`src/lib/library-grid.ts`).
- `PinCard` is the frame: a click target over the whole picture, `topLeft` /
  `topRight` badges (`PinBadge`), hover `actions` (`PinButton`), an
  `overlay`, and a `footer` (`PinFooter`: title + one meta line). Pass
  `content` to draw something other than a picture.
- `PillTabs`, `SearchPill`, `PILL_SELECT`, `PILL_TRACK`, `Chip`, `ChipRow`,
  `BoardCover` and `PinGridSkeleton` are the controls around a wall.
- The Library (`LibraryTile`) is the reference: hearts, download, share and a
  ••• menu on a `PinCard`.
- The Studio side panel (`StudioRail`) is the same wall in two columns: each piece whole
  at the shape its file really has (`onMeasured`), a title and one ink button. Never
  put its pictures or videos back in a fixed-ratio box.

## Components

- **Windows:** `AppModalShell` (`src/components/app/AppModalShell.tsx`). Sizes
  `sm`, `md`, `lg`, `xl`, and `2xl` for data-heavy surfaces. The header is
  a gradient icon tile and a bold 17px title; a `description` is read to
  screen readers only. It opens with a short ease-out over a light blur.
  The window focuses itself on open, so no button opens wearing a focus ring.
- **Rail layout:** `SurfaceLayout`, `SurfacePage`, `Tile`, `Stat`,
  `GroupLabel` (`src/components/app/surface/SurfaceLayout.tsx`). Used by AI
  Visibility, Analytics, Backlinks, Competitors and Settings.
- **Buttons:** `<Button>` from `@/components/ui/button`, or the class strings
  in `src/components/app/surface/buttons.ts` (`dsPrimaryBtn`, `dsGhostBtn`,
  `dsIconBtn`) where a plain element fits better. In the app every button is a
  pill.
- **Site and engine marks:** `SiteIcon` (a website's favicon with a monogram
  fallback) and `EngineMark` (ChatGPT, Claude and Gemini logos).
- **Primitives:** tabs are a soft segmented pill; inputs and select triggers
  are pills and textareas are tile-rounded, with a soft fill; menus and popovers are rounded with
  rounded items; tooltips are neutral (never lime); `EmptyState` /
  `ErrorState` show Mox's face (`mox` mood, the icon as a small badge) at
  full size and the icon alone at `sm`.

## Colour

- **Picked, ticked and counted things are ink** (`bg-foreground`
  `text-background`, or a `border-foreground` ring): cards, ticks, step pills,
  count badges. Green is for focus, switches and "connected".
- Mox's gradient (lime → green → cyan → blue) only on: the frame backdrop,
  the primary pill (`ds-grad-pill`, ink text), progress bars
  (`ds-grad-bar`) and Mox's visor. Nowhere else. Headlines are one ink colour
  (`ds-grad-text` now inherits it).
- Status colours (`success`, `warning`, `destructive`, `info`) only for state.
- Colour that carries meaning stays: brand marks of other companies, persona
  accents, status chips, charts.

## Scope

In-app overrides (every `Button`, `Input` and `SelectTrigger` as a pill, and
the white light-theme canvas) apply only when the page
contains an element with `data-mellox-app`: the workspace shell, projects,
agency, onboarding and every `AppModalShell` window set it. The landing page
does not, so it renders exactly as before.

## Mellox 2.0: frame, Mox and motion

- **Frame:** `AppFrame` (`src/components/app/shell/AppFrame.tsx`) wraps the
  workspace shell, Projects and sign-in: `ds-backdrop` gradient, a white
  `ds-frame` window (26px radius, 14px inset; full-bleed on phones) and a
  faint `ds-aurora`. Onboarding uses the same parts.
- **Sidebar as data:** `src/lib/shell/nav.ts` (groups Workspace, Brand,
  Create, Grow, Team), drawn by `SidebarNav`. Add an entry there, keeping its
  `data-tour` value, event and plan lock. The bottom is `MoxGauge` (credits),
  the workspace switcher and the account menu.
- **Credits gauge** (`MoxGauge`; words and mood are the pure `gaugeView`,
  `src/lib/billing/gauge.ts`): Mox in a ring that fills with the month's
  credits, acting out what is left (`MoxMood`: full, calm, wow, low, empty).
  The films are real 3D clips cut out by `scripts/mox-moods.py` from
  `docs/marketing/mox-moods/clips`; never hand-edit them. While something is
  being set up, the slice it takes turns amber and the line says what stays.
  `/home-lab?scene=credits` shows every state.
- **Mox:** `Mox` (3D renders in `public/brand/mox/`: visor, face, hero, wave)
  for heroes, and `MoxFace` (the same 3D renders; moods happy, thinking, wow, sad,
  sleep, excited, scanning; `visor`, `track`) for avatars, loaders, empty
  states, the tour and toasts. `MoxSpeech` is Mox with a speech bubble.
- **Home** is `HomeBento` (`src/components/app/home/`) above the docked
  message box: Start here, Swipe ideas, Autopilot and one Create row of
  posters (`FormatArt`). Every card opens an
  existing place through `useOpenCreate`; nothing paid starts from a card.
  `/home-lab` renders it (scenes `done`, `waiting`, `modal`, `language`,
  `states`, `faces`).
- **Projects** (`/projects`, parts in `src/components/projects/`, rules in
  `src/lib/workspace/brand-list.ts`, `/projects-lab?n=0|1|3|31`): Mox's scene is
  the background of the top, edge to edge, never a boxed picture. A brand's cover
  is its website, only when `site-shots.server.ts` measured a real page, else its
  logo on its own colour; no badges on covers. One brand is a wide card, a few are
  three across, more get search, filters and a list. The plan is in the top bar.
- **Type:** page headings 22–28px bold, card titles 16–18px bold, body
  12–13px. Fewer words.
- **Toasts** are white cards top-right (top-centre on phones).
- **Entry:** onboarding ends with `HoldToEnter`, which plays the teleport film
  inside the finish picture (`Teleport`: Mox puts the headset on, the camera
  flies through the visor and over a meadow into white), the app builds in from
  that white (`EntryBloom`), then `StartHereModal` on Home. Reduced motion is a
  plain fade.

## Checklist for a new surface

- [ ] Opens in `AppModalShell` (or a route that renders one)
- [ ] More than one section? Use `SurfaceLayout`
- [ ] One `ds-page-title` per page, no subtitles or explanatory paragraphs
- [ ] Pictures are pins (`PinCard` in `Masonry`), never cropped thumbnails
- [ ] One primary action (gradient pill)
- [ ] Cards are one of the four kinds under "Cards"
- [ ] Tiles are `Tile` / `ds-tile`; no ad-hoc borders or shadows
- [ ] Works at 390px wide and in light and dark
