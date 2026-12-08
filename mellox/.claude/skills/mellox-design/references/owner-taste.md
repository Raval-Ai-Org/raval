# The owner's taste

Gathered from about 135 requests across the home, pricing and About redesigns. Later decisions replace earlier ones; this is the current state.

## Reading a request

- Messages are short, fast and full of typos. Read for intent: "perfect" means aligned, balanced and unclipped; "blend" means no visible edge; "cooler" means a real visual idea, brighter and more illustrated; "like this" means match the attached screenshot closely, in Mellox colours and fonts.
- Screenshots carry the detail. Look for circled spots, then find the same defect elsewhere (a broken corner on one joined tab usually exists on the others).
- "Remove this section" means the whole section, heading and all. "Remove this" on a part means only that part; keep the rest.
- "undo" means restore the previous state exactly.
- If they like something ("that blend is perfect, but..."), keep it and change only the named quality.
- Build it, then show it. Ask only when the answer is theirs alone: real content, links, awards, which of two readings of "remove".

## Corrections already made (do not repeat)

**Layout**
- Big empty sides on wide screens; narrow cards.
- Cards or buttons not aligned; a section that "feels imbalanced"; uneven space above and below.
- Too much empty space in a rectangle, header or footer. The footer should be wide and short.
- A hero sky that is too tall.
- Content that feels empty. Fill with a better visual or tidier layout, not with padding text. An earlier attempt to add lots of content was undone.
- One person's text much longer than the other's.

**Edges and colour**
- Gradients that shift suddenly; shaded lines between sections.
- White outlines around frames; extra decorative gradients on cards.
- Dull colours.
- Cut-off flowers; rounded corners on a table header; broken curves where a tab meets a card.
- Grey section backgrounds on About: it is all white. The cosmos flower strip was removed; the dandelion hills on pricing and in the founders card stay.

**Motion**
- Arrow animation that jumps instead of flowing out and back in, in both directions.
- Anything too fast. Prefer slow, linear, gentle.
- Loops where a single scroll-tied action was wanted.
- Pieces of one idea arriving or leaving at different times.
- A video snapping back to its start.
- Extra cursors, especially a Mox cursor, inside an animation.

**Words and marks**
- "Free" offers. It is a demo.
- Repeated social icons or repeated elements.
- "Mellox AI" not sitting level with the logo, or not in Michroma.
- Strategy "writing..." loading states and tab bars inside illustrations: show the finished screen only.
- Fake-looking art (a plane that looked pasted on, smoke from the wrong place). Illustrations must be physically believable.
- Generic icons and plain circles or dotted backgrounds where something richer was expected.

## Facts to keep right

- Features live on one page, `/features`, called "Features". It opens with Mox, who does the work; no "NEW" labels and no separate Mox or 2.0 page. The Product menu and footer list only Features and Integrations.
- The third use case is called "Businesses", not "In-house teams".

- Product: Mellox AI, "the AI marketing team". Mox is its character; keep Mox only where the owner has placed it.
- Navbar has "Log in" beside "Get started", separate from the other links.
- Contact: connect@mellox.ai.
- Founders: Zain Mudassar Iqbal (Founder and CEO) and Muhammad Umar Riaz (Co-Founder and CTO). Their text and links live in `src/lib/about.ts`.

- Feature sections with long bullet lists beside a mascot were rejected as "too much content and unusual design". Combine areas, and give each one picture and a few short cards (see `components/features/FeatureGroups.tsx`).

- Integrations has no card grids (the owner rejected them as "too many cards"): orbit, logo dock, step line, MCP bridge, hairline list and flow (`components/integrations/`). Compare is built from pricing page pieces: glass frame of four tools, tabbed side by side table closing on the dandelion hills, then open lists.
