# ADR-0054: The phone app is a shell around the live website

Status: accepted. Android first; iPhone later. Date: 2026-12-27.

## Context

Mellox is server-rendered, and every screen already works at phone width.
Rebuilding it as a native app would mean two products to keep in step.

## Decision

- **Capacitor shell, live site.** `mobile/` opens `https://mellox.ai/projects`.
  The web app knows it by `MelloxApp/` in the user agent, on the server
  (`src/proxy.ts`), and by the `Mellox` plugin in the browser
  (`src/lib/mobile/native.ts`). No phone package is added to the web app.
- **Sign-in never happens inside the app's web view.** Google and Meta refuse it.
  Google uses the phone's own account picker, with the same hashed-nonce check as
  the web. Connecting a service opens the phone's browser; the return address is a
  verified App Link that comes back into the app's own session. iPhones don't hand a
  redirect to an app, so there Apple's sign-in window starts on `/api/mobile/connect`
  (a cookie marks that browser) and the return page is passed back on the app's own
  scheme, its one-time code unused. If the link isn't
  verified on a phone, the return page offers "Open Mellox" instead of failing.
- **One set of screens, dressed per phone.** `html[data-app="android" | "ios"]` is
  set before the first paint, and `src/styles/phone-app.css` holds every style
  under it. Android gets Material's shapes, iPhone its own font, a round Back, grouped lists and Apple's switch.
- **Small browser windows wear it too (2026-12-28, owner's call).** Under 768px the
  web sets the same `data-app`, and clears it when the window grows, so a phone's
  browser and the app look alike while tablets and computers keep the full layout.
  What only suits a real app window (no text selection, no pull to refresh, no
  sign-in film) sits under `html[data-shell]`. The web still sells plans, and the
  public website is untouched.
- **Built like a chat app (2026-12-28, owner's call: like Google's Gemini app).**
  A flat 56px top bar (menu, brand name, one action), no tab bar, and a message
  box of one line. Everything the box used to carry (files, formats, Autopilot,
  the model) is in the sheet its plus opens (`ComposerSheet`); every place, past
  chats and Share are in the menu. Home (`PhoneHome`) and an empty chat are the
  same screen: Mox, a greeting, at most two lines that need the person, and a row
  of chips. It is the one screen drawn only for phones; it reads the same data
  and opens the same places as the web Home.
- **Home approves posts (2026-12-29, owner's call: the app is mainly where people say
  yes).** While made posts wait, Home shows them as cards with Approve, Skip and Edit;
  the greeting shrinks and the chips step aside. The web Home shows the same component
  above its cards. A planned post that isn't made yet stays one line.
- **Small choices, not big cards.** A question's answers are short rows with a
  tick (`PhoneAnswer` in `AutopilotWizard`), Create is a list, steps are one thin
  line (`StepPills`). Filters stay on one row that scrolls (`data-chip-row`,
  `data-section-tabs`), never two or three.
- **The app is one window.** `window.open` becomes the phone's browser
  (`installNativeApp`), because a new window would replace the screen.
- **The app sells nothing.** Google Play requires its own billing for digital
  goods. The app is for people who already have a plan: no prices, no checkout and
  no link to either. The website's own pages don't open in it.
- **Updates need nobody (2026-12-28).** A web deploy is the update: an open app
  compares build names (`live-update.ts`) and refreshes when that can't lose work,
  else offers it. A change to a shell is built, tested and sent to the stores by
  `android.yml` / `ios.yml` on a push to `main`. Downloading code into the shell
  (over-the-air bundles) was not chosen: the live site already does that job.
- **Delete my account** (`src/server/account/`) is in the app and on the web. The
  plan is ended first; if Stripe can't confirm that, nothing is deleted. Then every
  brand they own, then the sign-in. The billing ledger stays (ids and amounts), as
  the law asks. Two append-only histories now let go of a deleted person's id
  (migration `20261227090000`), and of nothing else.
- **Report this** on Studio pieces and chat replies emails Mellox's support and
  leaves an audit row, with no new table.

## Consequences

- The app needs a connection; offline it shows one page with "Try again".
- Website changes reach the app at once, good and bad: check phone width.
- Apple reviews wrapped websites harder than Google. iPhone needs push
  notifications or another native feature first, and Sign in with Apple.
